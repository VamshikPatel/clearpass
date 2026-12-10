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
app.use(express.static(path.join(__dirname)));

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

// Normalize DB documents for consistent frontend shape
function serializeRequest(doc) {
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  return {
    ...plain,
    id: plain.requestId || plain.id,
    requestId: plain.requestId || plain.id,
    dept: plain.department || plain.dept || 'CSE (AIML)',
    sem: plain.semester || plain.sem || '05'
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
    mongoUriConfigured: Boolean(process.env.MONGODB_URI),
    mongoError: isMongoReady() ? null : lastMongoError,
    smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
    sseClients: sseClients.size,
    pki: {
      keyId: pki.keyId,
      algorithm: pki.algorithm
    },
    timestamp: new Date().toISOString()
  });
});

// Real-time Server-Sent Events stream for cross-device sync
app.get('/api/events', (req, res) => {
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

// SMTP diagnostic verification endpoint
app.get('/api/email/verify', async (req, res) => {
  const result = await verifySmtpConnection();
  res.status(result.ok ? 200 : 500).json(result);
});

// GET all clearance requests (auto-evaluates SLA elapsed time)
app.get('/api/requests', async (req, res) => {
  try {
    await ensureDatabase();
    await runSlaSweep();
    if (isMongoReady()) {
      const requests = await ClearanceRequest.find().sort({ createdAt: -1 });
      return res.json(requests.map(serializeRequest));
    }
    const store = loadFallbackStore();
    return res.json(store.requests.map(serializeRequest));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new clearance request
app.post('/api/requests', async (req, res) => {
  try {
    await ensureDatabase();
    const { usn, studentName, type, purpose, department, semester, requestId } = req.body || {};
    const now = new Date();
    const reqId = requestId || `CP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const steps = DEFAULT_DESKS.map(d => ({
      ...d,
      status: d.order === 1 ? 'active' : 'pending',
      remarks: null,
      timestamp: null,
      enteredAt: d.order === 1 ? now : null,
      slaWarningSent: false,
      slaBreachEscalated: false
    }));

    const reqPayload = {
      requestId: reqId,
      usn: (usn || '4VV24CI175').toUpperCase(),
      studentName: studentName || 'Vamshik Patela ES',
      department: department || 'CSE (AIML)',
      semester: semester || '05',
      type: type || 'Semester No-Dues Clearance',
      purpose: purpose || 'End-Term Examination Hall Ticket Eligibility',
      status: 'in_progress',
      activeDesk: 'library',
      deskEnteredAt: now,
      elapsedWait: 'JUST NOW',
      steps,
      auditTrail: [{
        action: 'INITIATED',
        actor: studentName || 'Vamshik Patela ES',
        desk: 'STUDENT_PORTAL',
        details: `Initiated ${type || 'Clearance Request'}`
      }]
    };

    const notifs = await createTransitionNotifications({
      eventType: 'REQUEST_INITIATED',
      request: reqPayload,
      deskId: 'library'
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

// POST officer triage action: approve, correction, reject
app.post('/api/requests/:id/action', async (req, res) => {
  try {
    await ensureDatabase();
    const { id } = req.params;
    const { deskId, actorDeskId, action, remarks, officerName } = req.body || {};
    if (actorDeskId && actorDeskId !== deskId) {
      return res.status(403).json({ error: `RBAC Violation: ${actorDeskId.toUpperCase()} officer cannot sign ${deskId.toUpperCase()} step.` });
    }
    const now = new Date();
    const timeStr = formatIstTimestamp(now);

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

    const step = reqDoc.steps[stepIndex];
    let eventType = null;
    let nextDeskId = null;

    if (action === 'approve') {
      step.status = 'completed';
      step.remarks = remarks || 'Clearance verified. Zero outstanding dues.';
      step.timestamp = timeStr;
      step.completedAt = now;
      if (officerName) step.officerName = officerName;

      if (stepIndex < reqDoc.steps.length - 1) {
        const nextStep = reqDoc.steps[stepIndex + 1];
        nextStep.status = 'active';
        nextStep.enteredAt = now;
        nextStep.slaWarningSent = false;
        nextStep.slaBreachEscalated = false;
        reqDoc.status = 'in_progress';
        reqDoc.activeDesk = nextStep.deskId;
        reqDoc.deskEnteredAt = now;
        reqDoc.elapsedWait = '1M';
        eventType = 'DESK_APPROVED';
        nextDeskId = nextStep.deskId;
      } else {
        // Final HOD sanction: sign with Institutional ECDSA P-256 Private Key
        reqDoc.status = 'approved';
        reqDoc.activeDesk = null;
        reqDoc.elapsedWait = 'FULLY CLEARED';
        const pkiProof = signCertificate(reqDoc, now.toISOString());
        reqDoc.certificateHash = pkiProof.certificateHash;
        reqDoc.pkiSignature = pkiProof.pkiSignature;
        reqDoc.pkiAlgorithm = pkiProof.pkiAlgorithm;
        reqDoc.pkiKeyId = pkiProof.pkiKeyId;
        reqDoc.signedPayload = pkiProof.signedPayload;
        reqDoc.qrVerificationUrl = `/?verify=${reqDoc.requestId || reqDoc.id}`;
        eventType = 'CERTIFICATE_ISSUED';
      }
    } else if (action === 'correction') {
      step.status = 'correction';
      step.remarks = remarks || 'Action required: Student must resolve pending dues.';
      reqDoc.status = 'action_required';
      eventType = 'CORRECTION_REQUESTED';
    } else if (action === 'reject') {
      step.status = 'rejected';
      step.remarks = remarks || 'Clearance rejected by desk authority.';
      reqDoc.status = 'rejected';
      reqDoc.activeDesk = null;
      eventType = 'REQUEST_REJECTED';
    } else {
      return res.status(400).json({ error: 'Invalid triage action' });
    }

    reqDoc.auditTrail = reqDoc.auditTrail || [];
    reqDoc.auditTrail.push({
      action: action.toUpperCase(),
      actor: officerName || step.officerName,
      desk: deskId.toUpperCase(),
      details: step.remarks || ''
    });

    const notifs = eventType
      ? await createTransitionNotifications({ eventType, request: reqDoc, deskId, remarks: step.remarks, nextDeskId })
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

// GET notification & webhook dispatch log
app.get('/api/notifications', async (req, res) => {
  try {
    await ensureDatabase();
    if (isMongoReady()) {
      const logs = await NotificationLog.find().sort({ createdAt: -1 }).limit(60);
      return res.json(logs);
    }
    const store = loadFallbackStore();
    return res.json((store.notifications || []).slice(0, 60));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST mark notifications read
app.post('/api/notifications/mark-read', async (req, res) => {
  try {
    await ensureDatabase();
    if (isMongoReady()) {
      await NotificationLog.updateMany({ read: false }, { $set: { read: true } });
    } else {
      const store = loadFallbackStore();
      (store.notifications || []).forEach(n => { n.read = true; });
      saveFallbackStore();
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST trigger on-demand SLA sweep
app.post('/api/sla/evaluate', async (req, res) => {
  try {
    const notifications = await runSlaSweep(new Date());
    res.json({ success: true, triggeredCount: notifications.length, notifications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST simulate elapsed hours on an active request (for Review-3 SLA escalation demonstration)
app.post('/api/sla/simulate', async (req, res) => {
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
      const step = target.steps.find(s => s.deskId === target.activeDesk && s.status === 'active');
      if (step) {
        step.enteredAt = backdated;
        step.slaWarningSent = false;
        step.slaBreachEscalated = false;
      }
      target.elapsedWait = formatElapsedWait(now.getTime() - backdated.getTime());
      await target.save();
    } else {
      const store = loadFallbackStore();
      target = requestId
        ? store.requests.find(r => r.requestId === requestId || r.id === requestId)
        : store.requests.find(r => r.status === 'in_progress');
      if (!target) return res.status(404).json({ error: 'No active in-progress request to test SLA' });
      target.deskEnteredAt = backdated.toISOString();
      const step = target.steps.find(s => s.deskId === target.activeDesk && s.status === 'active');
      if (step) {
        step.enteredAt = backdated.toISOString();
        step.slaWarningSent = false;
        step.slaBreachEscalated = false;
      }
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

// Serve frontend for all standard routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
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
