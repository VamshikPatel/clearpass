/**
 * ClearPass — Node.js + Express + MongoDB Atlas Backend Engine
 * Digital No-Dues and Certificate Clearance System with PKI & Real-Time Cloud Sync
 * Vidyavardhaka College of Engineering (VVCE), Mysuru
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const Student = require('./models/Student');
const ClearanceRequest = require('./models/ClearanceRequest');
const NotificationLog = require('./models/NotificationLog');
const { signCertificate, verifyCertificate, getPublicKeyBundle } = require('./lib/pki_node');
const { createTransitionNotifications, evaluateRequestSla, formatElapsedWait, verifySmtpConnection } = require('./lib/sla_engine');
const {
  attachSession,
  requireAuth,
  requireRole,
  setSessionCookie,
  clearSessionCookie,
  authenticateCredentials,
  checkLoginRateLimit,
  recordFailedLogin,
  clearLoginRateLimit
} = require('./lib/auth');

function formatIstTimestamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);
  const get = (t) => (parts.find(p => p.type === t) || {}).value || '';
  return `${get('month').toUpperCase()} ${get('day')} · ${get('hour').padStart(2, '0')}:${get('minute').padStart(2, '0')} IST`;
}
const { buildSeedRequests, buildSeedNotifications, seedDatabaseIfEmpty } = require('./seed_mongo');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/clearpass_vvce';
const FALLBACK_FILE = path.join(__dirname, 'clearpass_store.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Security headers & prevent caching of API responses
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  }
  next();
});

app.use(attachSession);

// Allowlisted public frontend assets ONLY (never serve server_node.js, lib/auth.js, clearpass_store.json, .env, .keys, etc.)
const PUBLIC_FILES = new Set([
  '/index.html',
  '/styles.css',
  '/app.js',
  '/crypto-pki.js',
  '/qrcode-generator.js',
  '/qr-scanner-webrtc.js',
  '/lib/jsQR.js'
]);

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (PUBLIC_FILES.has(req.path)) {
    return res.sendFile(path.join(__dirname, req.path.replace(/^\/+/, '')));
  }
  if (req.path.startsWith('/assets/')) {
    const safeRel = path.normalize(req.path).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    if (safeRel.startsWith('assets' + path.sep) || safeRel.startsWith('assets/')) {
      const target = path.join(__dirname, safeRel);
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        return res.sendFile(target);
      }
    }
    return res.status(404).end();
  }
  return next();
});

const DEFAULT_DESKS = [
  { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', slaHours: 24 },
  { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', slaHours: 48 },
  { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', slaHours: 24 },
  { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', slaHours: 24 },
  { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', slaHours: 24 }
];

// SSE Clients for real-time cross-device updates
const sseClients = new Set();

function broadcastSync(event, payload = {}) {
  const frame = `event: ${event}\ndata: ${JSON.stringify({ ...payload, timestamp: new Date().toISOString() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch (e) {
      sseClients.delete(res);
    }
  }
}

// Resilient storage state (MongoDB Atlas primary, local JSON fallback if offline)
let dbMode = 'connecting';
let fallbackStore = null;
let lastMongoError = null;
let lastMongoAttempt = 0;
let connectInFlight = null;
let seededThisProcess = false;

function loadFallbackStore() {
  if (fallbackStore) return fallbackStore;
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      fallbackStore = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
      return fallbackStore;
    }
  } catch (e) {
    console.warn('! Fallback store read error:', e.message);
  }
  fallbackStore = {
    requests: buildSeedRequests().map(r => ({ ...r, createdAt: r.createdAt || new Date().toISOString(), updatedAt: r.updatedAt || new Date().toISOString() })),
    notifications: buildSeedNotifications().map(n => ({ ...n, createdAt: new Date().toISOString() }))
  };
  saveFallbackStore();
  return fallbackStore;
}

function saveFallbackStore() {
  if (!fallbackStore) return;
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(fallbackStore, null, 2));
  } catch (e) {
    // Ignore read-only filesystem errors (e.g., serverless)
  }
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

async function ensureDatabase() {
  if (isMongoReady()) {
    dbMode = MONGODB_URI.includes('mongodb+srv') ? 'atlas_connected' : 'mongodb_connected';
    lastMongoError = null;
    return true;
  }

  // Throttle retries to once every 10s if Atlas recently failed
  const nowMs = Date.now();
  if (connectInFlight) return connectInFlight;
  if (lastMongoAttempt && (nowMs - lastMongoAttempt) < 10000) {
    loadFallbackStore();
    return false;
  }

  lastMongoAttempt = nowMs;
  connectInFlight = (async () => {
    try {
      await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000
      });
      dbMode = MONGODB_URI.includes('mongodb+srv') ? 'atlas_connected' : 'mongodb_connected';
      lastMongoError = null;
      if (!seededThisProcess) {
        await seedDatabaseIfEmpty();
        seededThisProcess = true;
      }
      console.log(`✓ MongoDB Connected (${dbMode}): ClearPass VVCE`);
      return true;
    } catch (err) {
      dbMode = 'json_fallback';
      lastMongoError = err.message;
      loadFallbackStore();
      console.warn(`! MongoDB unreachable (${err.message}). Using local JSON persistence fallback.`);
      return false;
    } finally {
      connectInFlight = null;
    }
  })();

  return connectInFlight;
}

ensureDatabase();

const PARALLEL_DESK_IDS = ['library', 'hostel', 'accounts', 'lab'];

// Normalize DB documents for consistent frontend shape
function serializeRequest(doc) {
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  const steps = Array.isArray(plain.steps) ? plain.steps : [];
  const derivedActive = steps.filter(s => s.status === 'active').map(s => s.deskId);
  const activeDesks = derivedActive.length > 0
    ? derivedActive
    : (Array.isArray(plain.activeDesks) ? plain.activeDesks : (plain.activeDesk ? [plain.activeDesk] : []));
  return {
    ...plain,
    id: plain.requestId || plain.id,
    requestId: plain.requestId || plain.id,
    dept: plain.department || plain.dept || 'CSE (AIML)',
    sem: plain.semester || plain.sem || '05',
    activeDesks,
    activeDesk: activeDesks[0] || null
  };
}

// Background SLA Watchdog (evaluates 24h/48h limits every 60s when running as persistent server)
async function runSlaSweep(now = new Date()) {
  await ensureDatabase();
  const generatedNotifications = [];

  if (isMongoReady()) {
    const activeReqs = await ClearanceRequest.find({ status: 'in_progress' });
    for (const reqDoc of activeReqs) {
      const { updated, notifications } = await evaluateRequestSla(reqDoc, now);
      if (updated) await reqDoc.save();
      if (notifications.length > 0) {
        await NotificationLog.insertMany(notifications);
        generatedNotifications.push(...notifications);
      }
    }
  } else {
    const store = loadFallbackStore();
    for (const reqObj of store.requests) {
      const { updated, notifications } = await evaluateRequestSla(reqObj, now);
      if (updated) reqObj.updatedAt = now.toISOString();
      if (notifications.length > 0) {
        const stamped = notifications.map(n => ({ ...n, createdAt: now.toISOString() }));
        store.notifications.unshift(...stamped);
        generatedNotifications.push(...stamped);
      }
    }
    saveFallbackStore();
  }

  if (generatedNotifications.length > 0) {
    broadcastSync('sla_alert', { count: generatedNotifications.length, notifications: generatedNotifications });
  }
  return generatedNotifications;
}

if (require.main === module) {
  setInterval(() => {
    runSlaSweep().catch(err => console.warn('SLA Sweep error:', err.message));
  }, 60 * 1000);
}

// ============================================================================
// ROUTES
// ============================================================================

app.get('/api/health', async (req, res) => {
  await ensureDatabase();
  const pki = getPublicKeyBundle();
  res.json({
    status: 'online',
    system: 'ClearPass Node.js + MongoDB Atlas Sync Engine',
    institution: 'Vidyavardhaka College of Engineering (VVCE), Mysuru',
    database: isMongoReady() ? dbMode : 'json_fallback',
    mongoConnected: isMongoReady(),
    pki: {
      keyId: pki.keyId,
      algorithm: pki.algorithm
    },
    timestamp: new Date().toISOString()
  });
});

// Server-side authentication endpoints (zero client-side secret validation)
app.post('/api/auth/login', async (req, res) => {
  try {
    const clientIp = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    if (!checkLoginRateLimit(clientIp)) {
      return res.status(429).json({ ok: false, error: 'Too many failed sign-in attempts. Wait 5 minutes and try again.' });
    }

    await ensureDatabase();
    const { role, usn, deskId, adminId, secret } = req.body || {};
    const result = await authenticateCredentials(
      { role, usn, deskId, adminId, secret },
      Student,
      isMongoReady()
    );

    if (!result.ok) {
      recordFailedLogin(clientIp);
      return res.status(result.status || 401).json({ ok: false, error: result.error });
    }

    clearLoginRateLimit(clientIp);
    setSessionCookie(req, res, { role: result.role, user: result.user });
    return res.json({ ok: true, authenticated: true, role: result.role, user: result.user });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Authentication service error.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true, authenticated: false });
});

app.get('/api/auth/session', (req, res) => {
  if (!req.auth) {
    return res.json({ authenticated: false, role: 'guest', user: null });
  }
  return res.json({ authenticated: true, role: req.auth.role, user: req.auth.user });
});

// Real-time Server-Sent Events stream for authenticated sessions
app.get('/api/events', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ status: 'subscribed', database: isMongoReady() ? dbMode : 'json_fallback' })}\n\n`);
  sseClients.add(res);

  const keepAlive = setInterval(() => {
    try { res.write(': keepalive\n\n'); } catch (e) { clearInterval(keepAlive); }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

// Public Key endpoint for independent browser/external PKI verification
app.get('/api/crypto/public-key', (req, res) => {
  res.json(getPublicKeyBundle());
});

// SMTP diagnostic verification endpoint (Admin only)
app.get('/api/email/verify', requireRole('admin'), async (req, res) => {
  const result = await verifySmtpConnection();
  res.status(result.ok ? 200 : 500).json(result);
});

// GET clearance requests (Authenticated & Role-Scoped)
app.get('/api/requests', requireAuth, async (req, res) => {
  try {
    await ensureDatabase();
    await runSlaSweep();
    const isStudent = req.auth.role === 'student';
    const studentUsn = isStudent ? String(req.auth.user?.usn || '').toUpperCase() : null;

    if (isMongoReady()) {
      const query = isStudent ? { usn: studentUsn } : {};
      const requests = await ClearanceRequest.find(query).sort({ createdAt: -1 });
      return res.json(requests.map(serializeRequest));
    }
    const store = loadFallbackStore();
    const list = isStudent
      ? store.requests.filter(r => String(r.usn || '').toUpperCase() === studentUsn)
      : store.requests;
    return res.json(list.map(serializeRequest));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new clearance request (Authenticated Student only; USN bound to session)
app.post('/api/requests', requireRole('student'), async (req, res) => {
  try {
    await ensureDatabase();
    const { type, purpose, requestId } = req.body || {};
    const authUser = req.auth.user || {};
    const now = new Date();
    const reqId = requestId || `CP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // Parallel Multi-Desk Fan-Out: Desks 1-4 active simultaneously; HOD waits for 4/4 completion
    const steps = DEFAULT_DESKS.map(d => {
      const isParallel = PARALLEL_DESK_IDS.includes(d.deskId);
      return {
        ...d,
        status: isParallel ? 'active' : 'pending',
        remarks: null,
        timestamp: null,
        enteredAt: isParallel ? now : null,
        slaWarningSent: false,
        slaBreachEscalated: false
      };
    });

    const reqPayload = {
      requestId: reqId,
      usn: String(authUser.usn || '').toUpperCase(),
      studentName: authUser.name || 'VVCE Student',
      department: authUser.dept || 'CSE (AIML)',
      semester: authUser.sem || '05',
      type: type || 'Semester No-Dues Clearance',
      purpose: purpose || 'End-Term Examination Hall Ticket Eligibility',
      status: 'in_progress',
      activeDesk: PARALLEL_DESK_IDS[0],
      activeDesks: [...PARALLEL_DESK_IDS],
      deskEnteredAt: now,
      elapsedWait: 'JUST NOW',
      steps,
      auditTrail: [{
        action: 'INITIATED_PARALLEL',
        actor: authUser.name || 'VVCE Student',
        desk: 'STUDENT_PORTAL',
        details: `Dispatched ${type || 'Clearance Request'} simultaneously to Library, Hostel, Accounts, and Lab`
      }]
    };

    const notifs = await createTransitionNotifications({
      eventType: 'REQUEST_INITIATED',
      request: reqPayload,
      deskId: 'parallel'
    });

    let savedReq;
    if (isMongoReady()) {
      const doc = new ClearanceRequest(reqPayload);
      await doc.save();
      if (notifs.length) await NotificationLog.insertMany(notifs);
      savedReq = serializeRequest(doc);
    } else {
      const store = loadFallbackStore();
      const entry = { ...reqPayload, createdAt: now.toISOString(), updatedAt: now.toISOString() };
      store.requests.unshift(entry);
      const stamped = notifs.map(n => ({ ...n, createdAt: now.toISOString() }));
      store.notifications.unshift(...stamped);
      saveFallbackStore();
      savedReq = serializeRequest(entry);
    }

    broadcastSync('request_created', { request: savedReq, notifications: notifs });
    res.status(201).json({ success: true, request: savedReq, notifications: notifs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST officer triage action: approve, correction, reject (Authenticated Officer bound to own desk)
app.post('/api/requests/:id/action', requireRole('officer'), async (req, res) => {
  try {
    await ensureDatabase();
    const { id } = req.params;
    const { deskId, action, remarks } = req.body || {};
    const sessionDeskId = req.auth.user?.deskId;
    const sessionOfficerName = req.auth.user?.name;
    if (!sessionDeskId || sessionDeskId !== deskId) {
      return res.status(403).json({ error: `RBAC Violation: ${String(sessionDeskId || 'UNKNOWN').toUpperCase()} officer cannot sign ${String(deskId || '').toUpperCase()} step.` });
    }
    const officerName = sessionOfficerName;
    const now = new Date();
    const timeStr = formatIstTimestamp(now);

    if (!['approve', 'correction', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid triage action' });
    }

    let reqDoc;
    if (isMongoReady()) {
      reqDoc = await ClearanceRequest.findOne({ requestId: id });
    } else {
      const store = loadFallbackStore();
      reqDoc = store.requests.find(r => r.requestId === id || r.id === id);
    }

    if (!reqDoc) return res.status(404).json({ error: 'Request not found' });

    const stepIndex = reqDoc.steps.findIndex(s => s.deskId === deskId);
    if (stepIndex === -1) return res.status(400).json({ error: 'Desk not in chain' });

    const existingStep = reqDoc.steps[stepIndex];
    if (deskId === 'hod') {
      const prereqIncomplete = PARALLEL_DESK_IDS.some(pid => {
        const s = reqDoc.steps.find(st => st.deskId === pid);
        return !s || s.status !== 'completed';
      });
      if (prereqIncomplete) {
        return res.status(400).json({ error: 'All 4 parallel desks (Library, Hostel, Accounts, Lab) must be completed before HOD sign-off.' });
      }
    }
    if (existingStep.status === 'pending' && deskId !== 'hod') {
      return res.status(400).json({ error: 'Desk step is not currently active.' });
    }

    const stepRemark = action === 'approve'
      ? (remarks || 'Clearance verified. Zero outstanding dues.')
      : (action === 'correction'
        ? (remarks || 'Action required: Student must resolve pending dues.')
        : (remarks || 'Clearance rejected by desk authority.'));

    const nextStepStatus = action === 'approve' ? 'completed' : action;
    const auditEntry = {
      action: action.toUpperCase(),
      actor: officerName || existingStep.officerName,
      desk: deskId.toUpperCase(),
      details: stepRemark
    };

    // Atomic positional update on the targeted desk step so parallel officers never overwrite each other
    if (isMongoReady()) {
      const setFields = {
        'steps.$.status': nextStepStatus,
        'steps.$.remarks': stepRemark
      };
      if (officerName) setFields['steps.$.officerName'] = officerName;
      if (action === 'approve') {
        setFields['steps.$.timestamp'] = timeStr;
        setFields['steps.$.completedAt'] = now;
      }
      reqDoc = await ClearanceRequest.findOneAndUpdate(
        { requestId: id, 'steps.deskId': deskId },
        { $set: setFields, $push: { auditTrail: auditEntry } },
        { new: true }
      );
    } else {
      const step = reqDoc.steps[stepIndex];
      step.status = nextStepStatus;
      step.remarks = stepRemark;
      if (officerName) step.officerName = officerName;
      if (action === 'approve') {
        step.timestamp = timeStr;
        step.completedAt = now.toISOString();
      }
      reqDoc.auditTrail = reqDoc.auditTrail || [];
      reqDoc.auditTrail.push(auditEntry);
    }

    let eventType = null;
    let nextDeskId = null;

    if (action === 'approve') {
      if (deskId === 'hod') {
        reqDoc.status = 'approved';
        reqDoc.activeDesk = null;
        reqDoc.activeDesks = [];
        reqDoc.elapsedWait = 'FULLY CLEARED';
        const pkiProof = signCertificate(reqDoc, now.toISOString());
        reqDoc.certificateHash = pkiProof.certificateHash;
        reqDoc.pkiSignature = pkiProof.pkiSignature;
        reqDoc.pkiAlgorithm = pkiProof.pkiAlgorithm;
        reqDoc.pkiKeyId = pkiProof.pkiKeyId;
        reqDoc.signedPayload = pkiProof.signedPayload;
        reqDoc.qrVerificationUrl = `/?verify=${reqDoc.requestId || reqDoc.id}`;
        eventType = 'CERTIFICATE_ISSUED';
      } else {
        const allParallelDone = PARALLEL_DESK_IDS.every(pid => {
          const s = reqDoc.steps.find(st => st.deskId === pid);
          return s && s.status === 'completed';
        });
        const hodStep = reqDoc.steps.find(s => s.deskId === 'hod');
        if (allParallelDone && hodStep && hodStep.status === 'pending') {
          hodStep.status = 'active';
          hodStep.enteredAt = isMongoReady() ? now : now.toISOString();
          hodStep.slaWarningSent = false;
          hodStep.slaBreachEscalated = false;
          nextDeskId = 'hod';
        }
        const remainingActive = reqDoc.steps.filter(s => s.status === 'active').map(s => s.deskId);
        const hasCorrection = reqDoc.steps.some(s => s.status === 'correction');
        reqDoc.status = hasCorrection ? 'action_required' : 'in_progress';
        reqDoc.activeDesks = remainingActive;
        reqDoc.activeDesk = remainingActive[0] || null;
        reqDoc.deskEnteredAt = now;
        eventType = 'DESK_APPROVED';
      }
    } else if (action === 'correction') {
      const remainingActive = reqDoc.steps.filter(s => s.status === 'active').map(s => s.deskId);
      reqDoc.status = 'action_required';
      reqDoc.activeDesks = remainingActive;
      reqDoc.activeDesk = remainingActive[0] || null;
      eventType = 'CORRECTION_REQUESTED';
    } else if (action === 'reject') {
      reqDoc.status = 'rejected';
      reqDoc.activeDesks = [];
      reqDoc.activeDesk = null;
      eventType = 'REQUEST_REJECTED';
    }

    const notifs = eventType
      ? await createTransitionNotifications({ eventType, request: reqDoc, deskId, remarks: stepRemark, nextDeskId })
      : [];

    if (isMongoReady()) {
      await reqDoc.save();
      if (notifs.length) await NotificationLog.insertMany(notifs);
    } else {
      reqDoc.updatedAt = now.toISOString();
      const store = loadFallbackStore();
      const stamped = notifs.map(n => ({ ...n, createdAt: now.toISOString() }));
      store.notifications.unshift(...stamped);
      saveFallbackStore();
    }

    const serialized = serializeRequest(reqDoc);
    broadcastSync('request_updated', { request: serialized, notifications: notifs });
    res.json({ success: true, request: serialized, notifications: notifs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET cryptographic verification (Protocol ID or SHA-256 Hash) with real ECDSA P-256 verification
app.get('/api/verify/:identifier', async (req, res) => {
  try {
    await ensureDatabase();
    const lookup = String(req.params.identifier || '').trim();
    const upper = lookup.toUpperCase();
    const lower = lookup.toLowerCase();

    let match = null;
    if (isMongoReady()) {
      match = await ClearanceRequest.findOne({
        status: 'approved',
        $or: [
          { requestId: upper },
          { certificateHash: lower },
          { certificateHash: lookup }
        ]
      });
    } else {
      const store = loadFallbackStore();
      match = store.requests.find(r =>
        r.status === 'approved' && (
          String(r.requestId || r.id).toUpperCase() === upper ||
          (r.certificateHash && r.certificateHash.toLowerCase() === lower)
        )
      );
    }

    if (!match) {
      return res.status(404).json({ valid: false, message: 'Protocol ID or Cryptographic Hash not recognized in VVCE Clearance Registry' });
    }

    const serialized = serializeRequest(match);
    const pkiVerification = verifyCertificate(serialized);

    res.json({
      valid: pkiVerification.valid,
      institution: 'Vidyavardhaka College of Engineering (VVCE), Mysuru',
      accreditation: 'Autonomous, Affiliated to VTU | NBA & NAAC Grade A',
      request: serialized,
      pkiVerification,
      tamperStatus: pkiVerification.valid ? 'AUTHENTIC_PKI_VERIFIED' : 'TAMPER_DETECTED',
      verifiedAt: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST tamper-test verification (verifies arbitrary modified payload against stored ECDSA signature)
app.post('/api/verify/tamper-check', async (req, res) => {
  try {
    await ensureDatabase();
    const { identifier, payloadOverride } = req.body || {};
    const upper = String(identifier || '').trim().toUpperCase();
    let match = null;

    if (isMongoReady()) {
      match = await ClearanceRequest.findOne({ status: 'approved', requestId: upper });
    } else {
      const store = loadFallbackStore();
      match = store.requests.find(r => r.status === 'approved' && String(r.requestId || r.id).toUpperCase() === upper);
    }

    if (!match) return res.status(404).json({ valid: false, error: 'Approved certificate not found' });
    const pkiVerification = verifyCertificate(serializeRequest(match), payloadOverride || null);
    res.json({ valid: pkiVerification.valid, pkiVerification });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET notification & webhook dispatch log (Authenticated & Scoped)
app.get('/api/notifications', requireAuth, async (req, res) => {
  try {
    await ensureDatabase();
    const isStudent = req.auth.role === 'student';
    const studentUsn = isStudent ? String(req.auth.user?.usn || '').toUpperCase() : null;

    if (isMongoReady()) {
      const query = isStudent ? { usn: studentUsn } : {};
      const logs = await NotificationLog.find(query).sort({ createdAt: -1 }).limit(60);
      return res.json(logs);
    }
    const store = loadFallbackStore();
    const logs = isStudent
      ? (store.notifications || []).filter(n => String(n.usn || '').toUpperCase() === studentUsn)
      : (store.notifications || []);
    return res.json(logs.slice(0, 60));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark notifications read (Authenticated)
app.post('/api/notifications/mark-read', requireAuth, async (req, res) => {
  try {
    await ensureDatabase();
    const isStudent = req.auth.role === 'student';
    const studentUsn = isStudent ? String(req.auth.user?.usn || '').toUpperCase() : null;

    if (isMongoReady()) {
      const filter = isStudent ? { read: false, usn: studentUsn } : { read: false };
      await NotificationLog.updateMany(filter, { $set: { read: true } });
    } else {
      const store = loadFallbackStore();
      (store.notifications || []).forEach(n => {
        if (!isStudent || String(n.usn || '').toUpperCase() === studentUsn) {
          n.read = true;
        }
      });
      saveFallbackStore();
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST trigger on-demand SLA sweep (Admin only)
app.post('/api/sla/evaluate', requireRole('admin'), async (req, res) => {
  try {
    const notifications = await runSlaSweep(new Date());
    res.json({ success: true, triggeredCount: notifications.length, notifications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST simulate elapsed hours on an active request (Admin only)
app.post('/api/sla/simulate', requireRole('admin'), async (req, res) => {
  try {
    await ensureDatabase();
    const { requestId, hoursElapsed = 26 } = req.body || {};
    const now = new Date();
    const backdated = new Date(now.getTime() - Number(hoursElapsed) * 60 * 60 * 1000);

    let target = null;
    if (isMongoReady()) {
      target = requestId
        ? await ClearanceRequest.findOne({ requestId })
        : await ClearanceRequest.findOne({ status: 'in_progress' });
      if (!target) return res.status(404).json({ error: 'No active in-progress request to test SLA' });
      target.deskEnteredAt = backdated;
      target.steps.filter(s => s.status === 'active').forEach(step => {
        step.enteredAt = backdated;
        step.slaWarningSent = false;
        step.slaBreachEscalated = false;
      });
      target.elapsedWait = formatElapsedWait(now.getTime() - backdated.getTime());
      await target.save();
    } else {
      const store = loadFallbackStore();
      target = requestId
        ? store.requests.find(r => r.requestId === requestId || r.id === requestId)
        : store.requests.find(r => r.status === 'in_progress');
      if (!target) return res.status(404).json({ error: 'No active in-progress request to test SLA' });
      target.deskEnteredAt = backdated.toISOString();
      target.steps.filter(s => s.status === 'active').forEach(step => {
        step.enteredAt = backdated.toISOString();
        step.slaWarningSent = false;
        step.slaBreachEscalated = false;
      });
      target.elapsedWait = formatElapsedWait(now.getTime() - backdated.getTime());
      saveFallbackStore();
    }

    const alerts = await runSlaSweep(now);
    broadcastSync('sla_simulated', { requestId: target.requestId || target.id, alerts });
    res.json({ success: true, requestId: target.requestId || target.id, alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Block direct exposure of non-public files & serve SPA root/verify paths
app.get(['/', '/verify', '/verify/*'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`===================================================================`);
    console.log(` ClearPass VVCE Node.js + MongoDB Atlas Sync Server`);
    console.log(` Running on: http://localhost:${PORT}`);
    console.log(`===================================================================`);
  });
}

module.exports = app;
