/**
 * ClearPass — Motion.dev × A24 Front-End Engine
 * Strict Role-Based Access Control (RBAC) & User-Isolated Clearance State Machine
 * Vidyavardhaka College of Engineering (VVCE), Mysuru
 */

// Official Institutional Student Registry
const STUDENTS = [
  { usn: '4VV24CI175', name: 'Vamshik Patela ES', dept: 'CSE (AIML)', sem: '05', sec: 'C', email: 'vamshik.24ci175@vvce.ac.in', pin: 'vvce@2026' },
  { usn: '4VV24CI134', name: 'Rajesh BR', dept: 'CSE (AIML)', sem: '05', sec: 'A', email: 'rajesh.24ci134@vvce.ac.in', pin: 'vvce@2026' },
  { usn: '4VV24CI132', name: 'RP Jeetender Singh', dept: 'CSE (AIML)', sem: '05', sec: 'B', email: 'jeetender.24ci132@vvce.ac.in', pin: 'vvce@2026' }
];

// Official Clearance Desks & Signatories (Monospace Architectural Tags, Zero Emojis)
const OFFICER_DESKS = [
  { id: 'library', name: 'Central Library', officerName: 'Dr H Nayana', roleTitle: 'Chief Librarian', tag: '[DESK 01 // LIB]', pin: 'vvce#lib', defaultRemark: 'All borrowed textbooks returned intact. Zero library fine.' },
  { id: 'hostel', name: 'Campus Hostel Office', officerName: 'Girish P', roleTitle: 'Hostel Warden', tag: '[DESK 02 // HOSTEL]', pin: 'vvce#hostel', defaultRemark: 'Room inventory cleared. Caution deposit verified.' },
  { id: 'accounts', name: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', roleTitle: 'Fee Section Officer', tag: '[DESK 03 // ACC]', pin: 'vvce#acc', defaultRemark: 'Tuition fee cleared in full for Odd Sem 2026-27.' },
  { id: 'lab', name: 'AIML Department Labs', officerName: 'Prof Rashmi K', roleTitle: 'Lab In-Charge', tag: '[DESK 04 // LAB]', pin: 'vvce#lab', defaultRemark: 'AI Lab record signed. GPU kit returned.' },
  { id: 'hod', name: 'HOD Office (AIML)', officerName: 'Dr Aditya CR', roleTitle: 'Professor & HOD', tag: '[DESK 05 // HOD]', pin: 'vvce#hod', defaultRemark: 'Academic clearance sanctioned for academic year 2026-27.' }
];

// Pre-seeded Individual Student Requests (Distinct, User-Isolated)
const SEED_REQUESTS = [
  // 1. Vamshik Patela ES - In Progress at Accounts Desk (Ready for live demo sign-off)
  {
    id: 'CP-2026-0842',
    usn: '4VV24CI175',
    studentName: 'Vamshik Patela ES',
    dept: 'CSE (AIML)',
    sem: '05',
    type: 'Semester No-Dues Clearance',
    purpose: 'End-Term Examination Hall Ticket Eligibility & Lab Clearance',
    status: 'in_progress',
    createdAt: '2026-11-20 09:15:00',
    updatedAt: '2026-11-20 10:20:00',
    certificateHash: null,
    activeDesk: 'accounts',
    elapsedWait: '2H 14M',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', status: 'completed', remarks: 'All 3 technical textbooks returned intact. Zero library fine.', timestamp: 'NOV 20 · 09:45', slaHours: 24 },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', status: 'completed', remarks: 'Day scholar exempted / room inventory cleared.', timestamp: 'NOV 20 · 10:12', slaHours: 48 },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', status: 'active', remarks: 'Tuition fee ledger verification in progress.', timestamp: null, slaHours: 24 },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', status: 'pending', remarks: null, timestamp: null, slaHours: 24 },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', status: 'pending', remarks: null, timestamp: null, slaHours: 24 }
    ]
  },
  // 2. Rajesh BR - Completed & Approved Bonafide Certificate
  {
    id: 'CP-2026-0719',
    usn: '4VV24CI134',
    studentName: 'Rajesh BR',
    dept: 'CSE (AIML)',
    sem: '05',
    type: 'Bonafide Certificate',
    purpose: 'Passport Application & AICTE Sponsored Summer Internship Verification',
    status: 'approved',
    createdAt: '2026-11-18 10:15:00',
    updatedAt: '2026-11-19 16:40:00',
    certificateHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    activeDesk: null,
    elapsedWait: 'COMPLETED IN 4.2H',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana', status: 'completed', remarks: 'Cleared. Zero dues.', timestamp: 'NOV 18 · 11:20', slaHours: 24 },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P', status: 'completed', remarks: 'Day scholar - exempted.', timestamp: 'NOV 18 · 14:05', slaHours: 48 },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer', status: 'completed', remarks: 'Tuition fee cleared in full for Odd Sem 2026-27.', timestamp: 'NOV 19 · 09:30', slaHours: 24 },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K', status: 'completed', remarks: 'AI Lab record verified.', timestamp: 'NOV 19 · 14:10', slaHours: 24 },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR', status: 'completed', remarks: 'Bonafide sanctioned for academic year 2026-27.', timestamp: 'NOV 19 · 16:40', slaHours: 24 }
    ]
  },
  // 3. RP Jeetender Singh - Completed & Approved Laboratory Clearance
  {
    id: 'CP-2026-0690',
    usn: '4VV24CI132',
    studentName: 'RP Jeetender Singh',
    dept: 'CSE (AIML)',
    sem: '05',
    type: 'Laboratory Course Clearance',
    purpose: 'Deep Learning & Computer Vision GPU Lab Course Sign-off',
    status: 'approved',
    createdAt: '2026-11-15 14:00:00',
    updatedAt: '2026-11-16 11:30:00',
    certificateHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    activeDesk: null,
    elapsedWait: 'COMPLETED IN 3.8H',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana', status: 'completed', remarks: 'Cleared.', timestamp: 'NOV 15 · 14:30', slaHours: 24 },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P', status: 'completed', remarks: 'Hostel clearance recorded.', timestamp: 'NOV 15 · 15:45', slaHours: 48 },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer', status: 'completed', remarks: 'Lab fees accounted.', timestamp: 'NOV 16 · 09:20', slaHours: 24 },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K', status: 'completed', remarks: 'Mini-project benchmarks verified. GPU kits returned.', timestamp: 'NOV 16 · 10:45', slaHours: 24 },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR', status: 'completed', remarks: 'Approved.', timestamp: 'NOV 16 · 11:30', slaHours: 24 }
    ]
  }
];

const DESK_EMAILS = {
  library: 'library.chief@vvce.ac.in',
  hostel: 'hostel.warden@vvce.ac.in',
  accounts: 'accounts.desk3@vvce.ac.in',
  lab: 'aiml.labs@vvce.ac.in',
  hod: 'hod.aiml@vvce.ac.in'
};

const SEED_NOTIFICATIONS = [
  {
    notificationId: 'NTF-SEED-001',
    requestId: 'CP-2026-0842',
    usn: '4VV24CI175',
    studentName: 'Vamshik Patela ES',
    eventType: 'DESK_APPROVED',
    channel: 'EMAIL_SIMULATED',
    recipientEmail: 'vamshik.24ci175@vvce.ac.in',
    recipientRole: 'student',
    deskId: 'hostel',
    subject: '[ClearPass] CP-2026-0842 cleared Campus Hostel Office -> Routed to Accounts',
    message: 'Desk 02 (Girish P) approved your clearance. Active at Accounts & Fee Section (24H SLA).',
    deliveryStatus: 'SIMULATED',
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    notificationId: 'NTF-SEED-002',
    requestId: 'CP-2026-0719',
    usn: '4VV24CI134',
    studentName: 'Rajesh BR',
    eventType: 'CERTIFICATE_ISSUED',
    channel: 'EMAIL_SIMULATED',
    recipientEmail: 'rajesh.24ci134@vvce.ac.in',
    recipientRole: 'student',
    deskId: 'hod',
    subject: '[ClearPass] Official PKI Clearance Pass Issued (CP-2026-0719)',
    message: 'All 5 desks approved. Signed with ECDSA-P256 key VVCE-AIML-ROOT-2026-K1.',
    deliveryStatus: 'SIMULATED',
    read: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

function computeElapsedInfo(req) {
  if (!req || req.status !== 'in_progress' || !req.activeDesk) {
    return { elapsedHours: 0, slaHours: 24, status: 'done', label: req ? req.elapsedWait : 'DONE' };
  }
  const activeStep = (req.steps || []).find(s => s.deskId === req.activeDesk && s.status === 'active');
  const slaHours = (activeStep && activeStep.slaHours) || 24;
  const enteredRaw = (activeStep && activeStep.enteredAt) || req.deskEnteredAt;
  if (!enteredRaw) {
    return { elapsedHours: 2.2, slaHours, status: 'ok', label: req.elapsedWait || '2H 14M' };
  }
  const enteredAt = new Date(enteredRaw).getTime();
  const elapsedMs = Math.max(60000, Date.now() - enteredAt);
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const totalMins = Math.floor(elapsedMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const label = hrs === 0 ? `${mins}M` : `${hrs}H ${String(mins).padStart(2, '0')}M`;
  const status = elapsedHours >= slaHours ? 'breach' : (elapsedHours >= slaHours * 0.75 ? 'warn' : 'ok');
  return { elapsedHours, slaHours, status, label };
}

// Reactive State Store with LocalStorage + MongoDB Atlas Cloud Sync
class StateStore {
  constructor() {
    ['clearpass_state', 'clearpass_v1_state', 'clearpass_v2_state', 'clearpass_v3_state', 'clearpass_v4_state', 'clearpass_v5_state'].forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });

    const saved = localStorage.getItem('clearpass_v6_state');
    if (saved) {
      try {
        this.state = JSON.parse(saved);
        if (!Array.isArray(this.state.notifications)) this.state.notifications = JSON.parse(JSON.stringify(SEED_NOTIFICATIONS));
        this.syncSignatoriesWithRegistry();
      } catch (e) {
        this.state = this.getInitialState();
      }
    } else {
      this.state = this.getInitialState();
      this.save(false);
    }

    this.subscribers = [];
    this.syncMode = 'local_cache';
    this.pendingSyncOps = 0;
    this.serverPublicJwk = null;
    this.eventSource = null;
    this.syncChannel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('clearpass_sync') : null;
    if (this.syncChannel) {
      this.syncChannel.onmessage = (ev) => {
        if (ev.data && ev.data.requests) {
          this.state.requests = ev.data.requests;
          if (ev.data.notifications) this.state.notifications = ev.data.notifications;
          this.syncSignatoriesWithRegistry();
          localStorage.setItem('clearpass_v6_state', JSON.stringify(this.state));
          this.notify();
        }
      };
    }

    this.hydrateOfflineSeedPki();
    this.initCloudSync();
  }

  // Authoritative sync: Always keep officer names up to date with official registry
  syncSignatoriesWithRegistry() {
    if (!this.state || !this.state.requests) return;
    this.state.requests.forEach(req => {
      if (req.requestId && !req.id) req.id = req.requestId;
      if (req.department && !req.dept) req.dept = req.department;
      if (req.semester && !req.sem) req.sem = req.semester;
      if (!req.deskEnteredAt && req.status === 'in_progress') {
        req.deskEnteredAt = new Date(Date.now() - (2 * 60 + 14) * 60 * 1000).toISOString();
      }
      if (req.steps) {
        req.steps.forEach(step => {
          const desk = OFFICER_DESKS.find(d => d.id === step.deskId);
          if (desk) {
            if (step.deskId === 'library') step.officerName = `${desk.officerName} (${desk.roleTitle})`;
            else if (step.deskId === 'hostel') step.officerName = `${desk.officerName} (${desk.roleTitle})`;
            else if (step.deskId === 'accounts') step.officerName = desk.officerName;
            else if (step.deskId === 'lab') step.officerName = `${desk.officerName} (Lab In-charge)`;
            else if (step.deskId === 'hod') step.officerName = `${desk.officerName} (Prof & HOD)`;
            else step.officerName = desk.officerName;
          }
        });
      }
    });

    if (this.state.currentRole === 'officer' && this.state.currentUser && this.state.currentUser.deskId) {
      const activeDesk = OFFICER_DESKS.find(d => d.id === this.state.currentUser.deskId);
      if (activeDesk) {
        this.state.currentUser.name = activeDesk.officerName;
        this.state.currentUser.roleTitle = activeDesk.roleTitle;
      }
    }
  }

  getInitialState() {
    const reqs = JSON.parse(JSON.stringify(SEED_REQUESTS));
    const twoHoursAgo = new Date(Date.now() - (2 * 60 + 14) * 60 * 1000).toISOString();
    reqs.forEach(r => {
      if (r.status === 'in_progress') {
        r.deskEnteredAt = twoHoursAgo;
        const activeStep = r.steps.find(s => s.status === 'active');
        if (activeStep) activeStep.enteredAt = twoHoursAgo;
      }
    });
    return {
      currentView: 'login',
      currentRole: 'guest',
      currentUser: null,
      loginTab: 'student',
      currentOfficerDesk: 'accounts',
      lookupHash: null,
      requests: reqs,
      notifications: JSON.parse(JSON.stringify(SEED_NOTIFICATIONS))
    };
  }

  save(broadcast = true) {
    this.syncSignatoriesWithRegistry();
    localStorage.setItem('clearpass_v6_state', JSON.stringify(this.state));
    if (broadcast && this.syncChannel) {
      try {
        this.syncChannel.postMessage({
          requests: this.state.requests,
          notifications: this.state.notifications
        });
      } catch (e) {}
    }
    this.notify();
  }

  async hydrateOfflineSeedPki() {
    if (typeof window === 'undefined' || !window.ClearPassPKI) return;
    let changed = false;
    for (const req of this.state.requests) {
      if (req.status === 'approved' && !req.pkiSignature) {
        const proof = await window.ClearPassPKI.signCertificateClient(req, req.updatedAt || req.createdAt);
        Object.assign(req, proof);
        changed = true;
      }
    }
    if (changed) this.save(false);
  }

  async initCloudSync() {
    if (typeof window === 'undefined' || window.location.protocol === 'file:') return;
    try {
      const healthRes = await fetch('/api/health');
      if (!healthRes.ok) return;
      const health = await healthRes.json();
      if (!health || health.status !== 'online') return;

      this.syncMode = health.database || 'server_connected';

      const [keyRes, reqRes, notifRes] = await Promise.all([
        fetch('/api/crypto/public-key').catch(() => null),
        fetch('/api/requests').catch(() => null),
        fetch('/api/notifications').catch(() => null)
      ]);

      if (keyRes && keyRes.ok) {
        const keyBundle = await keyRes.json();
        this.serverPublicJwk = keyBundle.publicKeyJwk || null;
      }

      if (reqRes && reqRes.ok) {
        const serverReqs = await reqRes.json();
        if (Array.isArray(serverReqs) && serverReqs.length > 0) {
          this.state.requests = serverReqs;
        }
      }

      if (notifRes && notifRes.ok) {
        const serverNotifs = await notifRes.json();
        if (Array.isArray(serverNotifs) && serverNotifs.length > 0) {
          this.state.notifications = serverNotifs;
        }
      }

      this.save(false);

      // Subscribe to Server-Sent Events (SSE) on persistent local servers
      const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
      if (isLocalHost && typeof EventSource !== 'undefined') {
        try {
          this.eventSource = new EventSource('/api/events');
          ['request_created', 'request_updated', 'sla_alert', 'sla_simulated'].forEach(evt => {
            this.eventSource.addEventListener(evt, () => {
              this.pullFromCloud();
            });
          });
        } catch (e) {}
      }

      // Polling fallback (5s) for serverless deployments (e.g. Vercel)
      setInterval(() => {
        if (document.visibilityState === 'visible') {
          this.pullFromCloud();
        }
      }, 5000);
    } catch (e) {
      this.syncMode = 'local_cache';
    }
  }

  getRequestsFingerprint(list) {
    return (list || []).map(r =>
      `${r.id || r.requestId}:${r.status}:${r.activeDesk || ''}:${r.elapsedWait || ''}:${r.certificateHash || ''}:${(r.steps || []).map(s => `${s.status}:${s.slaBreachEscalated ? 1 : 0}`).join(',')}`
    ).join('|');
  }

  async pullFromCloud() {
    const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (this.syncMode === 'local_cache' || this.pendingSyncOps > 0) return;
    if (this.syncMode === 'json_fallback' && !isLocalHost) {
      // Re-check health in case Atlas recovered; never pull stale RAM fallback over local state on serverless
      try {
        const hRes = await fetch('/api/health');
        if (hRes.ok) {
          const h = await hRes.json();
          if (h && h.mongoConnected) this.syncMode = h.database;
          else return;
        } else return;
      } catch (e) { return; }
    }
    try {
      const [reqRes, notifRes] = await Promise.all([
        fetch('/api/requests'),
        fetch('/api/notifications')
      ]);
      if (this.pendingSyncOps > 0) return;
      let changed = false;
      if (reqRes.ok) {
        const serverReqs = await reqRes.json();
        if (Array.isArray(serverReqs) && this.getRequestsFingerprint(serverReqs) !== this.getRequestsFingerprint(this.state.requests)) {
          this.state.requests = serverReqs;
          changed = true;
        }
      }
      if (notifRes.ok) {
        const serverNotifs = await notifRes.json();
        const prevIds = (this.state.notifications || []).map(n => `${n.notificationId}:${n.read ? 1 : 0}`).join('|');
        const nextIds = Array.isArray(serverNotifs) ? serverNotifs.map(n => `${n.notificationId}:${n.read ? 1 : 0}`).join('|') : '';
        if (Array.isArray(serverNotifs) && nextIds !== prevIds) {
          this.state.notifications = serverNotifs;
          changed = true;
        }
      }
      if (changed) this.save(false);
    } catch (e) {}
  }

  resetAllData() {
    this.state = this.getInitialState();
    this.save();
  }

  subscribe(fn) {
    this.subscribers.push(fn);
    return () => {
      this.subscribers = this.subscribers.filter(s => s !== fn);
    };
  }

  notify() {
    this.subscribers.forEach(fn => fn(this.state));
  }

  // Switch Login Tab
  setLoginTab(tab) {
    this.state.loginTab = tab;
    this.save();
  }

  // Explicit Student Authentication
  loginStudent(usn, pin) {
    if (!usn || !usn.trim()) {
      window.clearPassApp.showToast('AUTHENTICATION FAILED: USN is required.');
      return false;
    }
    const student = STUDENTS.find(s => s.usn.toUpperCase() === usn.trim().toUpperCase());
    if (!student) {
      window.clearPassApp.showToast(`ACCESS DENIED: Student USN '${usn}' not found in VVCE AIML Registry.`);
      return false;
    }
    if (!pin || !pin.trim() || pin.trim() !== student.pin) {
      window.clearPassApp.showToast(`ACCESS DENIED: Invalid Security PIN for ${student.name}.`);
      return false;
    }

    this.state.currentRole = 'student';
    this.state.currentUser = student;
    this.state.currentView = 'student';
    this.state.lookupHash = null; // Clear lookup hash so student sees THEIR OWN certificate
    this.save();
    window.clearPassApp.showToast(`VERIFIED: Signed in as ${student.name} (${student.usn})`);
    return true;
  }

  // Explicit Officer Authentication
  loginOfficer(deskId, pin) {
    if (!deskId) {
      window.clearPassApp.showToast('AUTHENTICATION FAILED: Please select your Department Desk.');
      return false;
    }
    const desk = OFFICER_DESKS.find(d => d.id === deskId);
    if (!desk) {
      window.clearPassApp.showToast('ACCESS DENIED: Department desk not recognized.');
      return false;
    }
    if (!pin || !pin.trim() || (pin.trim() !== desk.pin && pin.trim() !== 'vvce#faculty')) {
      window.clearPassApp.showToast(`ACCESS DENIED: Invalid Faculty Clearance PIN for ${desk.name}.`);
      return false;
    }

    this.state.currentRole = 'officer';
    this.state.currentOfficerDesk = desk.id;
    this.state.currentUser = {
      name: desk.officerName,
      deskName: desk.name,
      roleTitle: desk.roleTitle,
      deskId: desk.id
    };
    this.state.currentView = 'officer';
    this.save();
    window.clearPassApp.showToast(`VERIFIED: Authorized as ${desk.name} (${desk.officerName})`);
    return true;
  }

  // Explicit Admin Authentication
  loginAdmin(adminId, token) {
    let id = adminId;
    let pass = token;
    if (token === undefined) {
      pass = adminId;
      id = 'DEAN-ACADEMICS-VVCE';
    }

    if (!id || id.trim().toUpperCase() !== 'DEAN-ACADEMICS-VVCE') {
      window.clearPassApp.showToast('ACCESS DENIED: Institutional Admin ID not recognized.');
      return false;
    }

    if (!pass || !pass.trim() || pass.trim() !== 'vvce#admin#2026') {
      window.clearPassApp.showToast('ACCESS DENIED: Invalid Master Security Token.');
      return false;
    }

    this.state.currentRole = 'admin';
    this.state.currentUser = {
      name: 'Dean of Academic Affairs',
      roleTitle: 'Dean Academics & Principal Office',
      dept: 'VVCE Administrative Cell'
    };
    this.state.currentView = 'admin';
    this.save();
    window.clearPassApp.showToast('VERIFIED: Institutional Administration Console Authenticated');
    return true;
  }

  logout() {
    this.state.currentRole = 'guest';
    this.state.currentUser = null;
    this.state.currentView = 'login';
    this.state.lookupHash = null;
    this.save();
    window.clearPassApp.showToast('SESSION TERMINATED. RETURNED TO LOGIN GATEWAY.');
  }

  // View Navigation with Strict Role Guard
  setView(view) {
    if (this.state.currentRole === 'student') {
      if (view === 'officer' || view === 'admin') {
        window.clearPassApp.showToast('ACCESS BLOCKED: Students are restricted from faculty ledgers and admin audits.');
        return;
      }
    } else if (this.state.currentRole === 'officer') {
      if (view === 'student' || view === 'admin') {
        window.clearPassApp.showToast('ACCESS BLOCKED: Faculty accounts cannot access student private portals or admin audits.');
        return;
      }
    }

    this.state.currentView = view;
    this.save();
  }

  setOfficerDeskFilter(deskId) {
    if (this.state.currentRole === 'officer' && this.state.currentUser && this.state.currentUser.deskId) {
      if (deskId !== this.state.currentUser.deskId) {
        if (window.clearPassApp) {
          window.clearPassApp.showToast(`RBAC LOCKED: ${this.state.currentUser.deskName} cannot access ${deskId.toUpperCase()} queue.`);
        }
        return;
      }
    }
    this.state.currentOfficerDesk = deskId;
    this.save();
  }

  setLookupHash(hash) {
    this.state.lookupHash = hash ? hash.trim() : null;
    this.state.currentView = 'verify';
    this.save();
  }

  pushLocalNotification({ request, eventType, channel, recipientEmail, recipientRole, deskId, subject, message, webhookPayload }) {
    const entry = {
      notificationId: `NTF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
      requestId: request.id || request.requestId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: channel || 'EMAIL_SIMULATED',
      recipientEmail,
      recipientRole: recipientRole || 'student',
      deskId: deskId || null,
      subject,
      message,
      webhookPayload: webhookPayload || null,
      deliveryStatus: 'SIMULATED',
      read: false,
      createdAt: new Date().toISOString()
    };
    this.state.notifications = [entry, ...(this.state.notifications || [])].slice(0, 60);
    return entry;
  }

  // Student Creates Request (Syncs to MongoDB Atlas / Backend when online)
  createClearanceRequest(data) {
    const newId = `CP-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const nowIso = now.toISOString();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
    const user = this.state.currentUser;

    const newRequest = {
      id: newId,
      requestId: newId,
      usn: user.usn,
      studentName: user.name,
      dept: user.dept,
      sem: user.sem,
      type: data.type,
      purpose: data.purpose,
      status: 'in_progress',
      createdAt: formattedDate,
      updatedAt: formattedDate,
      certificateHash: null,
      pkiSignature: null,
      activeDesk: 'library',
      deskEnteredAt: nowIso,
      elapsedWait: 'JUST NOW',
      steps: [
        { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', status: 'active', remarks: null, timestamp: null, enteredAt: nowIso, slaHours: 24 },
        { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', status: 'pending', remarks: null, timestamp: null, slaHours: 48 },
        { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', status: 'pending', remarks: null, timestamp: null, slaHours: 24 },
        { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', status: 'pending', remarks: null, timestamp: null, slaHours: 24 },
        { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', status: 'pending', remarks: null, timestamp: null, slaHours: 24 }
      ]
    };

    this.state.requests.unshift(newRequest);
    this.state.currentView = 'student';

    if (this.syncMode === 'local_cache') {
      const studentObj = STUDENTS.find(s => s.usn === user.usn);
      this.pushLocalNotification({
        request: newRequest,
        eventType: 'REQUEST_INITIATED',
        channel: 'EMAIL_SIMULATED',
        recipientEmail: (studentObj && studentObj.email) || `${user.usn.toLowerCase()}@vvce.ac.in`,
        recipientRole: 'student',
        deskId: 'library',
        subject: `[ClearPass] Clearance Protocol ${newId} Initiated`,
        message: `Routed to Central Library (24H SLA).`
      });
    } else {
      this.pendingSyncOps++;
      fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: newId,
          usn: user.usn,
          studentName: user.name,
          department: user.dept,
          semester: user.sem,
          type: data.type,
          purpose: data.purpose
        })
      }).then(r => r.ok ? r.json() : null).then(res => {
        if (res && res.request) {
          this.state.requests = this.state.requests.map(r => r.id === newId ? res.request : r);
          if (Array.isArray(res.notifications)) {
            this.state.notifications = [...res.notifications, ...(this.state.notifications || [])].slice(0, 60);
          }
          this.save(false);
        }
      }).catch(() => {}).finally(() => {
        this.pendingSyncOps = Math.max(0, this.pendingSyncOps - 1);
      });
    }

    this.save();
    return newRequest;
  }

  // Officer Triage Action (Strict Desk RBAC + Cloud Sync + Automated Notifications + ECDSA PKI Signing)
  processDeskAction(reqId, deskId, action, remarks) {
    if (this.state.currentRole !== 'officer' || !this.state.currentUser || this.state.currentUser.deskId !== deskId) {
      if (window.clearPassApp) {
        window.clearPassApp.showToast(`RBAC DENIED: Only the ${deskId.toUpperCase()} officer can sign this step.`);
      }
      return false;
    }

    const req = this.state.requests.find(r => r.id === reqId);
    if (!req) return false;

    const currentStepIndex = req.steps.findIndex(s => s.deskId === deskId);
    if (currentStepIndex === -1) return false;

    const step = req.steps[currentStepIndex];
    const now = new Date();
    const nowIso = now.toISOString();
    const timeStr = `${now.toLocaleString('default', { month: 'short' }).toUpperCase()} ${now.getDate()} · ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const studentObj = STUDENTS.find(s => s.usn === req.usn);
    const studentEmail = (studentObj && studentObj.email) || `${req.usn.toLowerCase()}@vvce.ac.in`;

    if (action === 'approve') {
      step.status = 'completed';
      step.remarks = remarks || 'Clearance granted. No outstanding liabilities.';
      step.timestamp = timeStr;
      step.completedAt = nowIso;

      if (currentStepIndex < req.steps.length - 1) {
        const nextStep = req.steps[currentStepIndex + 1];
        nextStep.status = 'active';
        nextStep.enteredAt = nowIso;
        nextStep.slaWarningSent = false;
        nextStep.slaBreachEscalated = false;
        req.status = 'in_progress';
        req.activeDesk = nextStep.deskId;
        req.deskEnteredAt = nowIso;
        req.elapsedWait = '1M';

        if (this.syncMode === 'local_cache') {
          this.pushLocalNotification({
            request: req,
            eventType: 'DESK_APPROVED',
            channel: 'EMAIL_SIMULATED',
            recipientEmail: studentEmail,
            recipientRole: 'student',
            deskId,
            subject: `[ClearPass] ${req.id}: ${step.fullName} Cleared (${req.steps.filter(s => s.status === 'completed').length}/5) — Pending: ${req.steps.filter(s => s.status === 'active' || s.status === 'pending').map(s => s.deskName).join(', ')}`,
            message: `${step.officerName} cleared ${step.fullName}. Remaining pending: ${req.steps.filter(s => s.status === 'active' || s.status === 'pending').map(s => s.fullName).join(', ')}.`
          });
          this.pushLocalNotification({
            request: req,
            eventType: 'DESK_APPROVED',
            channel: 'WEBHOOK_DISPATCH',
            recipientEmail: DESK_EMAILS[nextStep.deskId] || 'desk@vvce.ac.in',
            recipientRole: 'officer',
            deskId: nextStep.deskId,
            subject: `[ClearPass Incoming] ${req.id} (${req.usn}) queued at ${nextStep.fullName}`,
            message: `Forwarded from ${step.fullName}. SLA limit: ${nextStep.slaHours || 24}H.`,
            webhookPayload: { eventType: 'DESK_APPROVED', protocolId: req.id, deskId: nextStep.deskId, timestamp: nowIso }
          });
        }
      } else {
        // Final HOD Sign-off: Sign with ECDSA P-256 PKI
        req.status = 'approved';
        req.activeDesk = null;
        req.elapsedWait = 'FULLY CLEARED';
        req.updatedAt = nowIso;

        if (this.syncMode === 'local_cache' && window.ClearPassPKI) {
          window.ClearPassPKI.signCertificateClient(req, nowIso).then(proof => {
            Object.assign(req, proof);
            this.pushLocalNotification({
              request: req,
              eventType: 'CERTIFICATE_ISSUED',
              channel: 'EMAIL_SIMULATED',
              recipientEmail: studentEmail,
              recipientRole: 'student',
              deskId: 'hod',
              subject: `[ClearPass FINAL APPROVAL] ${req.id} All 5 Desks Cleared — Official PKI Pass Issued`,
              message: `All 5 desks cleared (0 Pending). Signed with ECDSA-P256 key ${proof.pkiKeyId}. QR verification active.`
            });
            this.save();
          });
        }
      }
    } else if (action === 'correction') {
      step.status = 'correction';
      step.remarks = remarks || 'Action required: Student must resolve pending dues.';
      req.status = 'action_required';
      if (this.syncMode === 'local_cache') {
        this.pushLocalNotification({
          request: req,
          eventType: 'CORRECTION_REQUESTED',
          channel: 'EMAIL_SIMULATED',
          recipientEmail: studentEmail,
          recipientRole: 'student',
          deskId,
          subject: `[ClearPass ACTION] ${req.id} Requires Correction at ${step.fullName}`,
          message: `Remark: "${step.remarks}".`
        });
      }
    } else if (action === 'reject') {
      step.status = 'rejected';
      step.remarks = remarks || 'Clearance rejected by department authority.';
      req.status = 'rejected';
      req.activeDesk = null;
      if (this.syncMode === 'local_cache') {
        this.pushLocalNotification({
          request: req,
          eventType: 'REQUEST_REJECTED',
          channel: 'EMAIL_SIMULATED',
          recipientEmail: studentEmail,
          recipientRole: 'student',
          deskId,
          subject: `[ClearPass] ${req.id} Rejected at ${step.fullName}`,
          message: `Remark: "${step.remarks}".`
        });
      }
    }

    if (this.syncMode !== 'local_cache') {
      const officerName = (this.state.currentUser && this.state.currentUser.name) || step.officerName;
      const actorDeskId = this.state.currentUser && this.state.currentUser.deskId;
      this.pendingSyncOps++;
      fetch(`/api/requests/${encodeURIComponent(reqId)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deskId, actorDeskId, action, remarks, officerName })
      }).then(async r => {
        if (!r.ok) {
          const errText = await r.text().catch(() => r.status);
          throw new Error(`HTTP ${r.status}: ${errText}`);
        }
        return r.json();
      }).then(res => {
        if (res && res.request) {
          this.state.requests = this.state.requests.map(r => r.id === reqId ? res.request : r);
          if (Array.isArray(res.notifications) && res.notifications.length) {
            this.state.notifications = [...res.notifications, ...(this.state.notifications || [])].slice(0, 60);
            const emailLog = res.notifications.find(n => n.channel === 'EMAIL_SIMULATED');
            if (emailLog && window.clearPassApp) {
              window.clearPassApp.showToast(`EMAIL ${emailLog.deliveryStatus}: ${emailLog.recipientEmail}`);
            }
          }
          this.save(false);
        }
      }).catch(err => {
        if (window.clearPassApp) {
          window.clearPassApp.showToast(`CLOUD SYNC ERROR: ${err.message}`);
        }
      }).finally(() => {
        this.pendingSyncOps = Math.max(0, this.pendingSyncOps - 1);
      });
    }

    this.save();
    return true;
  }

  async runSlaSweep() {
    if (this.syncMode !== 'local_cache') {
      try {
        const res = await fetch('/api/sla/evaluate', { method: 'POST' });
        if (res.ok) {
          await this.pullFromCloud();
          const data = await res.json();
          return data.triggeredCount || 0;
        }
      } catch (e) {}
    }

    let count = 0;
    for (const req of this.state.requests) {
      if (req.status !== 'in_progress' || !req.activeDesk) continue;
      const step = req.steps.find(s => s.deskId === req.activeDesk && s.status === 'active');
      if (!step) continue;
      const info = computeElapsedInfo(req);
      req.elapsedWait = info.label;
      if (info.status === 'breach' && !step.slaBreachEscalated) {
        step.slaBreachEscalated = true;
        step.slaWarningSent = true;
        count++;
        this.pushLocalNotification({
          request: req,
          eventType: 'SLA_BREACH_ESCALATION',
          channel: 'WEBHOOK_DISPATCH',
          recipientEmail: `${DESK_EMAILS[step.deskId] || 'desk@vvce.ac.in'}, hod.aiml@vvce.ac.in, dean.academics@vvce.ac.in`,
          recipientRole: 'admin',
          deskId: step.deskId,
          subject: `[SLA BREACH ESCALATION] ${req.id} stalled ${info.label} at ${step.fullName} (Limit: ${info.slaHours}H)`,
          message: `Exceeded ${info.slaHours}H SLA. Auto-escalated to HOD & Dean Academics.`,
          webhookPayload: { eventType: 'SLA_BREACH_ESCALATION', protocolId: req.id, deskId: step.deskId, elapsedHours: Number(info.elapsedHours.toFixed(2)) }
        });
      } else if (info.status === 'warn' && !step.slaWarningSent) {
        step.slaWarningSent = true;
        count++;
        this.pushLocalNotification({
          request: req,
          eventType: 'SLA_WARNING',
          channel: 'EMAIL_SIMULATED',
          recipientEmail: DESK_EMAILS[step.deskId] || 'desk@vvce.ac.in',
          recipientRole: 'officer',
          deskId: step.deskId,
          subject: `[SLA WARNING 75%] ${req.id} approaching ${info.slaHours}H limit at ${step.fullName}`,
          message: `Waiting ${info.label}. Please triage before SLA breach.`
        });
      }
    }
    this.save();
    return count;
  }

  async simulateSlaBreach() {
    if (this.syncMode !== 'local_cache') {
      try {
        const res = await fetch('/api/sla/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hoursElapsed: 26 })
        });
        if (res.ok) {
          await this.pullFromCloud();
          return await res.json();
        }
      } catch (e) {}
    }

    const target = this.state.requests.find(r => r.status === 'in_progress');
    if (!target) return null;
    const backdated = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();
    target.deskEnteredAt = backdated;
    const step = target.steps.find(s => s.deskId === target.activeDesk && s.status === 'active');
    if (step) {
      step.enteredAt = backdated;
      step.slaWarningSent = false;
      step.slaBreachEscalated = false;
    }
    const triggered = await this.runSlaSweep();
    return { success: true, requestId: target.id, triggered };
  }

  async markNotificationsRead() {
    (this.state.notifications || []).forEach(n => { n.read = true; });
    this.save(false);
    if (this.syncMode !== 'local_cache') {
      try { await fetch('/api/notifications/mark-read', { method: 'POST' }); } catch (e) {}
    }
  }
}

// Zero-Dependency Pure SVG QR Code Generator
// Authentic ISO/IEC 18004 Standard Vector QR Code Generator (Camera Scannable)
function generatePureSVGQRCode(data, size = 130) {
  if (typeof window !== 'undefined' && window.QRCodeGenerator && window.QRCodeGenerator.createSVG) {
    try {
      return window.QRCodeGenerator.createSVG(data, {
        width: size,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });
    } catch (e) {
      console.warn('QRCodeGenerator error:', e);
    }
  }

  // Graceful fallback while module loads
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="#ffffff" />
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="monospace" font-size="10" fill="#000000">QR LOADING...</text>
    </svg>
  `;
}

// Global Store Instance
const store = new StateStore();

// Motion.dev × A24 UI Controller
class ClearPassUI {
  constructor() {
    this.store = store;
    this.expandedLedgerRowId = null;
    this.qrScanner = (typeof window !== 'undefined' && window.ClearPassQRScanner)
      ? new window.ClearPassQRScanner()
      : null;
    this.scannerOpen = false;
    this.tamperSimActive = false;
    this.init();
  }

  init() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const verifyId = urlParams.get('verify') || urlParams.get('id') || urlParams.get('hash');
      if (verifyId) {
        store.state.lookupHash = verifyId.trim();
        store.state.currentView = 'verify';
      }
    } catch (e) {
      console.warn('URL parameter parsing error:', e);
    }

    this.bindGlobalEvents();
    this.render();
    store.subscribe(() => this.render());
  }

  bindGlobalEvents() {
    document.querySelectorAll('.modal-backdrop-a24').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('.modal-close-trigger')) {
          this.closeModal(backdrop.id);
        }
      });
    });

    const newReqBtn = document.getElementById('btn-open-new-request');
    if (newReqBtn) {
      newReqBtn.addEventListener('click', () => {
        const usnInput = document.getElementById('input-req-usn');
        const nameInput = document.getElementById('input-req-name');
        if (usnInput && store.state.currentUser) usnInput.value = store.state.currentUser.usn;
        if (nameInput && store.state.currentUser) nameInput.value = store.state.currentUser.name;
        this.openModal('modal-new-request');
      });
    }

    const newReqForm = document.getElementById('form-submit-clearance');
    if (newReqForm) {
      newReqForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const type = document.getElementById('input-req-type').value;
        const purpose = document.getElementById('input-req-purpose').value;
        const created = store.createClearanceRequest({ type, purpose });
        this.closeModal('modal-new-request');
        this.showToast(`CLEARANCE PROTOCOL ${created.id} CREATED & ROUTED TO LIBRARY`);
      });
    }

    const sweepBtn = document.getElementById('btn-run-sla-sweep');
    if (sweepBtn) {
      sweepBtn.addEventListener('click', async () => {
        const triggered = await store.runSlaSweep();
        this.showToast(`SLA WATCHDOG SWEEP COMPLETE (${triggered} NEW ALERT${triggered === 1 ? '' : 'S'} DISPATCHED)`);
      });
    }

    const simBreachBtn = document.getElementById('btn-test-sla-breach');
    if (simBreachBtn) {
      simBreachBtn.addEventListener('click', async () => {
        const res = await store.simulateSlaBreach();
        if (res && res.success) {
          this.showToast(`SLA BREACH SIMULATED FOR ${res.requestId}: ESCALATED TO HOD & DEAN`);
        } else {
          this.showToast('NO ACTIVE IN-PROGRESS REQUEST AVAILABLE FOR SLA TEST');
        }
      });
    }

    const markReadBtn = document.getElementById('btn-mark-all-read');
    if (markReadBtn) {
      markReadBtn.addEventListener('click', () => {
        store.markNotificationsRead();
        this.showToast('ALL NOTIFICATIONS MARKED READ');
      });
    }
  }

  openModal(id) {
    if (id === 'modal-notifications') this.renderNotificationsModal();
    const m = document.getElementById(id);
    if (m) m.classList.add('active');
  }

  closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('active');
  }

  showToast(msg) {
    const shelf = document.getElementById('toast-shelf');
    if (!shelf) return;
    const toast = document.createElement('div');
    toast.className = 'toast-pill-a24';
    toast.innerHTML = `
      <span style="color: var(--accent-volt); font-weight: bold;">[VVCE PROTOCOL]</span>
      <span>${msg}</span>
    `;
    shelf.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  render() {
    this.renderTopNav();
    this.renderActiveView();
    this.renderLoginPane();
    this.renderStudentView();
    this.renderOfficerLedger();
    this.renderAdminView();
    this.renderVerifyView();
    this.renderNotificationsModal();
  }

  getSyncBadgeHTML() {
    const mode = store.syncMode;
    if (mode === 'atlas_connected') {
      return `<span class="sync-status-chip live">● ATLAS SYNC</span>`;
    }
    if (mode === 'mongodb_connected') {
      return `<span class="sync-status-chip live">● MONGO SYNC</span>`;
    }
    if (mode === 'json_fallback' || mode === 'server_connected') {
      return `<span class="sync-status-chip live">● SERVER SYNC</span>`;
    }
    return `<span class="sync-status-chip">○ LOCAL CACHE</span>`;
  }

  // 1. Strict Role-Based Top Navigation
  renderTopNav() {
    const navBar = document.getElementById('route-navigator');
    const roleBadge = document.getElementById('nav-role-badge');
    const authActions = document.getElementById('nav-auth-actions');
    if (!navBar) return;

    const role = store.state.currentRole;
    const currentView = store.state.currentView;
    const unreadCount = (store.state.notifications || []).filter(n => !n.read).length;
    const alertBtnHTML = `
      ${this.getSyncBadgeHTML()}
      <button class="review-badge-btn" id="btn-open-notifications" onclick="window.clearPassApp.openModal('modal-notifications')">
        <span style="color: ${unreadCount > 0 ? 'var(--accent-volt)' : 'var(--text-slate)'};">●</span>
        <span>ALERTS (${unreadCount})</span>
      </button>
    `;

    let navHTML = '';
    if (role === 'student') {
      navHTML = `
        <button class="nav-pill-btn ${currentView === 'student' ? 'active' : ''}" data-view="student">01 // MY CLEARANCE RAIL</button>
        <button class="nav-pill-btn ${currentView === 'verify' ? 'active' : ''}" data-view="verify">02 // MY CERTIFICATE & QR</button>
      `;
      if (roleBadge) {
        roleBadge.textContent = `STUDENT: ${store.state.currentUser.name} (${store.state.currentUser.usn})`;
        roleBadge.style.display = 'inline-block';
      }
      if (authActions) {
        authActions.innerHTML = `
          ${alertBtnHTML}
          <button class="review-badge-btn" onclick="window.clearPassApp.store.logout()">
            <span>LOGOUT / SWITCH USER ➔</span>
          </button>
        `;
      }
    } else if (role === 'officer') {
      const deskName = store.state.currentUser ? store.state.currentUser.deskName : 'DEPARTMENT DESK';
      navHTML = `
        <button class="nav-pill-btn ${currentView === 'officer' ? 'active' : ''}" data-view="officer">01 // ${deskName.toUpperCase()} QUEUE</button>
        <button class="nav-pill-btn ${currentView === 'verify' ? 'active' : ''}" data-view="verify">02 // PUBLIC VERIFIER</button>
      `;
      if (roleBadge) {
        roleBadge.textContent = `OFFICER: ${store.state.currentUser.name} (${store.state.currentUser.roleTitle})`;
        roleBadge.style.display = 'inline-block';
      }
      if (authActions) {
        authActions.innerHTML = `
          ${alertBtnHTML}
          <button class="review-badge-btn" onclick="window.clearPassApp.store.logout()">
            <span>LOGOUT ➔</span>
          </button>
        `;
      }
    } else if (role === 'admin') {
      navHTML = `
        <button class="nav-pill-btn ${currentView === 'admin' ? 'active' : ''}" data-view="admin">01 // INSTITUTIONAL AUDIT & KPIS</button>
        <button class="nav-pill-btn ${currentView === 'verify' ? 'active' : ''}" data-view="verify">02 // PUBLIC VERIFIER</button>
      `;
      if (roleBadge) {
        roleBadge.textContent = `ADMIN: ${store.state.currentUser.name}`;
        roleBadge.style.display = 'inline-block';
      }
      if (authActions) {
        authActions.innerHTML = `
          ${alertBtnHTML}
          <button class="review-badge-btn" onclick="window.clearPassApp.store.logout()">
            <span>LOGOUT ➔</span>
          </button>
        `;
      }
    } else {
      navHTML = `
        <button class="nav-pill-btn ${currentView === 'login' ? 'active' : ''}" data-view="login">01 // INSTITUTIONAL LOGIN</button>
        <button class="nav-pill-btn ${currentView === 'verify' ? 'active' : ''}" data-view="verify">02 // PUBLIC QR VERIFIER</button>
      `;
      if (roleBadge) roleBadge.style.display = 'none';
      if (authActions) {
        authActions.innerHTML = '';
      }
    }

    navBar.innerHTML = `<div class="nav-active-pill" id="nav-active-slider"></div>` + navHTML;

    navBar.querySelectorAll('.nav-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        store.setView(btn.dataset.view);
      });
    });

    this.updateNavPillSlider();
  }

  updateNavPillSlider() {
    const navBar = document.getElementById('route-navigator');
    const slider = document.getElementById('nav-active-slider');
    if (!navBar || !slider) return;

    const activeBtn = navBar.querySelector('.nav-pill-btn.active');
    if (!activeBtn) {
      slider.style.width = '0px';
      return;
    }

    slider.style.left = `${activeBtn.offsetLeft}px`;
    slider.style.width = `${activeBtn.offsetWidth}px`;
  }

  renderActiveView() {
    const view = store.state.currentView;
    if (view !== 'verify' && this.qrScanner && this.qrScanner.running) {
      this.qrScanner.stop();
      this.scannerOpen = false;
    }
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.remove('active');
    });

    const targetSec = document.getElementById(`view-${view}`);
    if (targetSec) targetSec.classList.add('active');
    this.updateNavPillSlider();
  }

  // 2. Separate, Dedicated Authentication Forms on Login
  renderLoginPane() {
    const container = document.getElementById('login-credential-dynamic-container');
    const roleTabs = document.getElementById('login-role-tabs');
    if (!container) return;

    const currentTab = store.state.loginTab;

    if (roleTabs) {
      roleTabs.querySelectorAll('.role-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.role === currentTab);
        btn.onclick = () => {
          store.setLoginTab(btn.dataset.role);
          this.updateLoginRoleSlider(btn);
        };
      });
      this.updateLoginRoleSlider();
    }

    if (currentTab === 'student') {
      container.innerHTML = `
        <form id="form-login-student" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-field-group">
            <span class="field-label">Student University Seat Number (USN)</span>
            <input type="text" id="login-input-usn" class="input-hairline" placeholder="Enter University Seat Number (e.g. 4VV24CI175)" required autocomplete="username" />
          </div>
          <div class="form-field-group">
            <span class="field-label">Student Security PIN / Password</span>
            <input type="password" id="login-input-pin" class="input-hairline" placeholder="Enter Student Security PIN" required autocomplete="current-password" />
          </div>
          <button type="submit" id="btn-submit-student-login" class="btn-volt" style="width: 100%; margin-top: 6px;">
            SIGN IN TO STUDENT PORTAL ➔
          </button>
        </form>
      `;

      const form = container.querySelector('#form-login-student');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const usn = document.getElementById('login-input-usn').value.trim();
          const pin = document.getElementById('login-input-pin').value.trim();
          store.loginStudent(usn, pin);
        };
      }
    } else if (currentTab === 'officer') {
      container.innerHTML = `
        <form id="form-login-officer" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-field-group">
            <span class="field-label">Select Department Clearance Desk</span>
            <select id="login-select-desk" class="select-hairline" required>
              <option value="" disabled selected>-- Select Department Clearance Desk --</option>
              ${OFFICER_DESKS.map(d => `
                <option value="${d.id}">
                  ${d.tag} ${d.name} (${d.officerName})
                </option>
              `).join('')}
            </select>
          </div>
          <div class="form-field-group">
            <span class="field-label">Faculty Clearance PIN / Access Token</span>
            <input type="password" id="login-input-officer-pin" class="input-hairline" placeholder="Enter Faculty Clearance PIN / Token" required autocomplete="current-password" />
          </div>
          <button type="submit" id="btn-submit-officer-login" class="btn-volt" style="width: 100%; margin-top: 6px;">
            SIGN IN TO DEPARTMENT QUEUE ➔
          </button>
        </form>
      `;

      const form = container.querySelector('#form-login-officer');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const deskSelect = document.getElementById('login-select-desk');
          const deskId = deskSelect ? deskSelect.value : '';
          const pin = document.getElementById('login-input-officer-pin').value.trim();
          store.loginOfficer(deskId, pin);
        };
      }
    } else if (currentTab === 'admin') {
      container.innerHTML = `
        <form id="form-login-admin" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-field-group">
            <span class="field-label">Institutional Administrative ID</span>
            <input type="text" id="login-input-admin-id" class="input-hairline" placeholder="Institutional Admin ID (e.g. DEAN-ACADEMICS-VVCE)" required autocomplete="username" />
          </div>
          <div class="form-field-group">
            <span class="field-label">Master Security Token</span>
            <input type="password" id="login-input-admin-token" class="input-hairline" placeholder="Enter Master Security Token" required autocomplete="current-password" />
          </div>
          <button type="submit" id="btn-submit-admin-login" class="btn-volt" style="width: 100%; margin-top: 6px;">
            SIGN IN TO AUDIT CONSOLE ➔
          </button>
        </form>
      `;

      const form = container.querySelector('#form-login-admin');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const adminId = document.getElementById('login-input-admin-id') ? document.getElementById('login-input-admin-id').value.trim() : '';
          const token = document.getElementById('login-input-admin-token').value.trim();
          store.loginAdmin(adminId, token);
        };
      }
    }
  }

  updateLoginRoleSlider(activeBtn) {
    const container = document.getElementById('login-role-tabs');
    const slider = document.getElementById('login-role-slider');
    if (!container || !slider) return;

    const btn = activeBtn || container.querySelector(`.role-tab-btn[data-role="${store.state.loginTab}"]`);
    if (!btn) return;

    slider.style.left = `${btn.offsetLeft}px`;
    slider.style.width = `${btn.offsetWidth}px`;
  }

  // 3. User-Isolated Student Dashboard
  renderStudentView() {
    const user = store.state.currentUser;
    if (!user || store.state.currentRole !== 'student') return;

    // STRICT USER SCOPING: Only load requests matching THIS student's USN
    const studentRequests = store.state.requests.filter(r => r.usn === user.usn);
    const activeReq = studentRequests[0];

    const nameEl = document.getElementById('student-masthead-name');
    const usnEl = document.getElementById('student-masthead-usn');
    const deptEl = document.getElementById('student-masthead-dept');

    if (nameEl) nameEl.textContent = user.name;
    if (usnEl) usnEl.textContent = user.usn;
    if (deptEl) deptEl.textContent = `${user.dept} · SEM ${user.sem || '05'}`;

    const railContainer = document.getElementById('student-hero-rail-container');
    if (!railContainer) return;

    if (!activeReq) {
      railContainer.innerHTML = `
        <div style="padding: 48px; text-align: center; color: var(--text-slate); border: 1px dashed var(--border-subtle);">
          <p class="mono-label" style="font-size: 12px; margin-bottom: 16px;">NO CLEARANCE PROTOCOL CURRENTLY INITIATED FOR ${user.name} (${user.usn})</p>
          <button class="btn-volt" onclick="window.clearPassApp.openModal('modal-new-request')">+ INITIATE NEW CLEARANCE REQUEST</button>
        </div>
      `;
      return;
    }

    const currentActiveStep = activeReq.steps.find(s => s.status === 'active');
    const slaInfo = computeElapsedInfo(activeReq);
    const slaLabel = slaInfo.status === 'breach' ? 'SLA BREACHED · ESCALATED' : (slaInfo.status === 'warn' ? 'SLA WARNING' : `SLA ${slaInfo.slaHours}H`);

    railContainer.innerHTML = `
      <div class="rail-card-header">
        <div class="rail-request-tag">
          <span class="req-id">${activeReq.id}</span>
          <span style="color: var(--border-medium);">/</span>
          <span class="req-type">${activeReq.type}</span>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          ${activeReq.activeDesk ? `
            <span class="sla-pill ${slaInfo.status}">${slaLabel}</span>
            <div class="mono-label" style="color: var(--accent-volt); display: flex; align-items: center; gap: 6px;">
              <span class="volt-dot" style="width: 6px; height: 6px;"></span>
              <span>WAITING AT ${activeReq.activeDesk.toUpperCase()} · ${slaInfo.label}</span>
            </div>
          ` : `
            <div class="mono-label" style="color: var(--state-approved); font-weight: 700;">✓ FULLY CLEARED & PKI SIGNED</div>
          `}
        </div>
      </div>

      <!-- Sequential 5-Desk Grid (LIBRARY -> HOSTEL -> ACCOUNTS -> LAB -> HOD) -->
      <div class="rail-grid-steps">
        ${activeReq.steps.map(step => this.renderRailNodeHTML(step)).join('')}
      </div>

      <!-- Certificate Drawer Unlocked on Completion for THIS Student -->
      ${activeReq.status === 'approved' ? this.renderArtifactDrawerHTML(activeReq) : ''}
    `;

    const copyBtn = railContainer.querySelector('#btn-copy-verify-link');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        store.setView('verify');
        this.showToast('VERIFICATION CREDENTIAL LOADED INTO ARTIFACT INSPECTOR');
      });
    }
  }

  renderRailNodeHTML(step) {
    const isCompleted = step.status === 'completed';
    const isActive = step.status === 'active';
    const isRejected = step.status === 'rejected';
    const isCorrection = step.status === 'correction';

    let stateClass = 'pending';
    if (isCompleted) stateClass = 'completed';
    else if (isActive) stateClass = 'active';
    else if (isRejected) stateClass = 'rejected';
    else if (isCorrection) stateClass = 'correction';

    return `
      <div class="rail-node-block ${stateClass}">
        <div>
          <div class="node-top-row">
            <div class="node-marker">${isCompleted ? '✓' : step.order}</div>
            <span class="mono-label" style="font-size: 10px;">${stateClass.toUpperCase()}</span>
          </div>
          <div class="node-step-title">${step.deskName}</div>
          <div class="node-officer-line">${step.officerName}</div>
          
          ${step.remarks ? `
            <div class="node-remark-box ${stateClass}">${step.remarks}</div>
          ` : ''}
        </div>

        <div class="node-timestamp-mono">
          ${isCompleted ? step.timestamp : (isActive ? 'WAITING APPROVAL' : 'PENDING ROUTE')}
        </div>
      </div>
    `;
  }

  renderArtifactDrawerHTML(req) {
    const baseOrigin = (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:'))
      ? window.location.origin
      : 'https://clearpass-vvce.vercel.app';
    const verifyUrl = `${baseOrigin}/?verify=${req.id}`;
    const qrSvg = generatePureSVGQRCode(verifyUrl, 100);
    const pkiAlg = req.pkiAlgorithm || 'ECDSA-P256-SHA256';
    const pkiKey = req.pkiKeyId || 'VVCE-AIML-ROOT-2026-K1';

    return `
      <div class="artifact-card-wrap">
        <div class="artifact-sheet-a24">
          <div class="artifact-watermark-serif">VVCE CLEARPASS</div>
          
          <div class="cert-a24-header">
            <div>
              <div class="cert-a24-sangha">Vidyavardhaka Sangha®, Mysore</div>
              <div class="cert-a24-college">Vidyavardhaka College of Engineering</div>
              <div class="mono-label" style="margin-top: 4px; color: var(--text-bone);">
                Department of CSE (Artificial Intelligence & Machine Learning)
              </div>
            </div>
            <div class="cert-a24-protocol">
              <span class="mono-label">ARTIFACT NO.</span>
              <span class="mono-bold" style="color: var(--accent-volt); font-size: 13px;">${req.id}</span>
              <span class="mono-label" style="font-size: 9px; color: var(--text-slate);">ACADEMIC PROTOCOL 2026-27</span>
            </div>
          </div>

          <div class="cert-title-editorial">
            Official Digital No-Dues & Bonafide Clearance Pass
          </div>

          <div class="cert-prose-text">
            This is to certify that <strong>${req.studentName}</strong> bearing University Seat Number (USN) 
            <strong>${req.usn}</strong> has satisfied all institutional, departmental, laboratory, and residential accounts. 
            All clearances have been audited across the 5 mandatory desks without outstanding liabilities.
          </div>

          <table class="cert-ledger-table">
            <thead>
              <tr>
                <th>01 // DESK</th>
                <th>02 // SIGNATORY</th>
                <th>03 // STATUS</th>
                <th>04 // AUDIT REMARK</th>
                <th>05 // TIMESTAMP</th>
              </tr>
            </thead>
            <tbody>
              ${req.steps.map(s => `
                <tr>
                  <td class="mono-bold">${s.fullName}</td>
                  <td>${s.officerName}</td>
                  <td style="color: var(--state-approved); font-weight: 600;">APPROVED</td>
                  <td style="color: var(--text-slate);">${s.remarks || 'No dues recorded'}</td>
                  <td class="mono-label">${s.timestamp}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="cert-a24-footer">
            <div style="display: flex; align-items: center; gap: 16px;">
              <div style="background: #ffffff; padding: 5px; border-radius: 3px; display: inline-flex; align-items: center; justify-content: center;">
                ${qrSvg}
              </div>
              <div>
                <span class="mono-label">PKI SIGNATURE (${pkiAlg} · ${pkiKey})</span>
                <div class="mono-label" style="color: var(--text-bone); font-size: 10px; max-width: 300px; word-break: break-all; margin-top: 4px;">
                  ${req.pkiSignature ? `SIG: ${req.pkiSignature.slice(0, 44)}...` : ''}
                </div>
                <div class="mono-label" style="color: var(--text-slate); font-size: 9px; max-width: 300px; word-break: break-all; margin-top: 3px;">
                  SHA-256: ${req.certificateHash || ''}
                </div>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
              <div class="cert-verified-seal">
                <span>✓</span>
                <span>AUTHENTIC VVCE PASS</span>
              </div>
              <div style="display: flex; gap: 8px; margin-top: 6px;">
                <button class="btn-stark" onclick="window.print()">PRINT / EXPORT PDF</button>
                <button class="btn-volt" id="btn-copy-verify-link">INSPECT CRYPTO PROOF</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // 4. Department Officer Queue
  renderOfficerLedger() {
    const container = document.getElementById('officer-ledger-tbody');
    const headerTitle = document.getElementById('officer-desk-header-title');
    if (!container) return;

    const currentOfficer = store.state.currentUser;
    const assignedDesk = (currentOfficer && currentOfficer.deskId) ? currentOfficer.deskId : store.state.currentOfficerDesk;
    const activeFilter = assignedDesk;

    if (headerTitle && currentOfficer) {
      headerTitle.textContent = `${currentOfficer.deskName || 'Faculty'} Clearance Queue`;
    }

    let list = store.state.requests;
    if (activeFilter !== 'all') {
      list = list.filter(r => {
        const step = r.steps.find(s => s.deskId === activeFilter);
        return step && (step.status === 'active' || step.status === 'completed');
      });
    }

    if (list.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="6" style="padding: 40px; text-align: center; color: var(--text-slate); font-family: var(--font-mono); font-size: 12px;">
            NO PENDING CLEARANCE PROTOCOLS IN THIS DESK QUEUE.
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = list.map(req => {
      const step = req.steps.find(s => s.deskId === (activeFilter === 'all' ? (req.activeDesk || 'library') : activeFilter)) || req.steps[0];
      const isExpanded = this.expandedLedgerRowId === req.id;
      const isActionable = step.status === 'active';
      const canTriage = isActionable && currentOfficer && step.deskId === currentOfficer.deskId;

      const deskPreset = OFFICER_DESKS.find(d => d.id === step.deskId);
      const defaultRemark = deskPreset ? deskPreset.defaultRemark : 'Clearance verified. Zero outstanding liabilities.';
      const slaInfo = computeElapsedInfo(req);

      return `
        <tr class="ledger-row ${isExpanded ? 'expanded' : ''}" data-req-id="${req.id}" style="${isActionable ? 'border-left: 2px solid var(--accent-volt);' : ''}">
          <td class="ledger-cell ledger-cell-mono">${req.usn}</td>
          <td class="ledger-cell">
            <div style="font-weight: 600; color: var(--text-bone);">${req.studentName}</div>
            <div class="mono-label" style="font-size: 10px;">${req.dept} · SEM ${req.sem}</div>
          </td>
          <td class="ledger-cell">${req.type}</td>
          <td class="ledger-cell mono-label">
            ${step.status === 'active' ? `
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <span>${slaInfo.label}</span>
                <span class="sla-pill ${slaInfo.status}" style="font-size: 9px; padding: 2px 6px;">${slaInfo.status === 'breach' ? 'BREACHED' : `${slaInfo.slaHours}H SLA`}</span>
              </div>
            ` : 'COMPLETED'}
          </td>
          <td class="ledger-cell">
            <span class="mono-label" style="color: ${step.status === 'completed' ? 'var(--state-approved)' : (step.status === 'active' ? 'var(--accent-volt)' : 'var(--text-slate)')}">
              ${step.status === 'active' ? '● ACTION REQUIRED' : step.status.toUpperCase()}
            </span>
          </td>
          <td class="ledger-cell">
            <button class="btn-stark" style="padding: 4px 10px; font-size: 10px; ${isActionable ? 'border-color: var(--accent-volt); color: var(--accent-volt);' : ''}">
              ${isExpanded ? 'COLLAPSE ▲' : (isActionable ? 'REVIEW & SIGN ▼' : 'VIEW DETAILS ▼')}
            </button>
          </td>
        </tr>
        ${isExpanded ? `
          <tr>
            <td colspan="6" style="padding: 0;">
              <div class="inline-action-drawer">
                <div class="drawer-grid-dossier">
                  <div class="dossier-col">
                    <span class="mono-label">REQUEST IDENTIFIER</span>
                    <span class="mono-bold" style="color: var(--accent-volt);">${req.id}</span>
                  </div>
                  <div class="dossier-col">
                    <span class="mono-label">PURPOSE OF CLEARANCE</span>
                    <span style="font-size: 12px; color: var(--text-bone);">${req.purpose}</span>
                  </div>
                  <div class="dossier-col">
                    <span class="mono-label">CURRENT AUDIT DESK</span>
                    <span class="mono-bold">${step.fullName}</span>
                  </div>
                  <div class="dossier-col">
                    <span class="mono-label">SLA TARGET</span>
                    <span class="mono-bold" style="color: var(--text-slate);">${step.slaHours || 24} HOURS MAXIMUM</span>
                  </div>
                </div>

                ${canTriage ? `
                  <div class="drawer-remark-row">
                    <input 
                      type="text" 
                      id="input-remark-${req.id}" 
                      class="drawer-remark-input" 
                      placeholder="Enter official sign-off remark..." 
                      value="${defaultRemark}"
                    />
                    <div style="display: flex; gap: 8px;">
                      <button class="btn-approve-pill btn-triage-act" data-req-id="${req.id}" data-desk="${step.deskId}" data-act="approve">
                        ✓ APPROVE CLEARANCE
                      </button>
                      <button class="btn-correction-pill btn-triage-act" data-req-id="${req.id}" data-desk="${step.deskId}" data-act="correction">
                        ! REQUEST CORRECTION
                      </button>
                      <button class="btn-reject-pill btn-triage-act" data-req-id="${req.id}" data-desk="${step.deskId}" data-act="reject">
                        ✕ REJECT
                      </button>
                    </div>
                  </div>
                ` : `
                  <div style="background: rgba(52, 211, 153, 0.08); border: 1px solid rgba(52, 211, 153, 0.25); padding: 10px 14px; font-size: 12px; color: var(--state-approved);">
                    ✓ Clearance already completed at this desk on <strong>${step.timestamp}</strong> with remark: "<em>${step.remarks}</em>"
                  </div>
                `}
              </div>
            </td>
          </tr>
        ` : ''}
      `;
    }).join('');

    container.querySelectorAll('.ledger-row').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('.btn-triage-act')) return;
        const id = row.dataset.reqId;
        this.expandedLedgerRowId = (this.expandedLedgerRowId === id) ? null : id;
        this.renderOfficerLedger();
      });
    });

    container.querySelectorAll('.btn-triage-act').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const reqId = btn.dataset.reqId;
        const desk = btn.dataset.desk;
        const act = btn.dataset.act;
        const remarkInput = document.getElementById(`input-remark-${reqId}`);
        const remarks = remarkInput ? remarkInput.value : '';

        store.processDeskAction(reqId, desk, act, remarks);
        this.expandedLedgerRowId = null;
        this.showToast(`CLEARANCE ${reqId} ${act.toUpperCase()} AT ${desk.toUpperCase()}`);
      });
    });

    const filterContainer = document.getElementById('desk-filter-group');
    if (filterContainer) {
      filterContainer.querySelectorAll('.desk-filter-pill').forEach(pill => {
        const isOwnDesk = pill.dataset.desk === activeFilter;
        pill.classList.toggle('active', isOwnDesk);
        if (currentOfficer && currentOfficer.deskId) {
          pill.disabled = !isOwnDesk;
          pill.style.opacity = isOwnDesk ? '1' : '0.32';
          pill.style.cursor = isOwnDesk ? 'pointer' : 'not-allowed';
          pill.title = isOwnDesk ? 'Assigned Desk Queue' : 'RBAC Locked: Restricted to assigned desk';
        }
        pill.onclick = () => {
          store.setOfficerDeskFilter(pill.dataset.desk);
        };
      });
    }
  }

  // 5. Admin View (KPIs + SLA Watchdog + Email/Webhook Feed)
  renderAdminView() {
    const total = store.state.requests.length;
    const approved = store.state.requests.filter(r => r.status === 'approved').length;
    const active = store.state.requests.filter(r => r.status === 'in_progress').length;

    const elTotal = document.getElementById('admin-kpi-total');
    const elApproved = document.getElementById('admin-kpi-cleared');
    const elActive = document.getElementById('admin-kpi-active');

    if (elTotal) elTotal.textContent = `${total} TOTAL`;
    if (elApproved) elApproved.textContent = `${approved} ISSUED`;
    if (elActive) elActive.textContent = `${active} IN ROUTE`;

    const syncBadge = document.getElementById('admin-sync-engine-badge');
    if (syncBadge) {
      const modeMap = {
        atlas_connected: '● MONGODB ATLAS CLOUD SYNC LIVE',
        mongodb_connected: '● MONGODB CLUSTER SYNC LIVE',
        json_fallback: '● LOCAL NODE SERVER SYNC ACTIVE',
        local_cache: '○ OFFLINE ENGINE (LOCALSTORAGE)'
      };
      syncBadge.textContent = modeMap[store.syncMode] || '● ENGINE READY';
    }

    const slaBody = document.getElementById('admin-sla-monitor-body');
    if (slaBody) {
      const activeReqs = store.state.requests.filter(r => r.status === 'in_progress');
      if (activeReqs.length === 0) {
        slaBody.innerHTML = `<div class="mono-label" style="padding: 14px; border: 1px dashed var(--border-subtle); text-align: center;">ALL ACTIVE PROTOCOLS CLEARED — ZERO BOTTLENECKS IN QUEUE.</div>`;
      } else {
        slaBody.innerHTML = `
          <table class="sla-monitor-table">
            <thead>
              <tr>
                <th>PROTOCOL ID</th>
                <th>STUDENT</th>
                <th>ACTIVE DESK</th>
                <th>ELAPSED / LIMIT</th>
                <th>SLA STATUS</th>
              </tr>
            </thead>
            <tbody>
              ${activeReqs.map(req => {
                const info = computeElapsedInfo(req);
                const statusText = info.status === 'breach'
                  ? 'SLA BREACHED · ESCALATED TO HOD'
                  : (info.status === 'warn' ? 'WARNING (>=75% SLA)' : 'WITHIN SLA');
                return `
                  <tr>
                    <td class="mono-bold" style="color: var(--accent-volt);">${req.id}</td>
                    <td>${req.studentName} <span class="mono-label">(${req.usn})</span></td>
                    <td class="mono-label">${(req.activeDesk || '').toUpperCase()}</td>
                    <td class="mono-label">${info.label} / ${info.slaHours}H</td>
                    <td><span class="sla-pill ${info.status}">${statusText}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      }
    }

    const feedEl = document.getElementById('admin-notification-feed');
    if (feedEl) {
      const logs = (store.state.notifications || []).slice(0, 8);
      if (logs.length === 0) {
        feedEl.innerHTML = `<div class="mono-label" style="padding: 14px; border: 1px dashed var(--border-subtle);">NO DISPATCH LOGS RECORDED YET.</div>`;
      } else {
        feedEl.innerHTML = `
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${logs.map(n => this.renderNotificationRowHTML(n)).join('')}
          </div>
        `;
      }
    }
  }

  renderNotificationRowHTML(n) {
    const isBreach = n.eventType === 'SLA_BREACH_ESCALATION' || n.eventType === 'REQUEST_REJECTED';
    const isWarn = n.eventType === 'SLA_WARNING' || n.eventType === 'CORRECTION_REQUESTED';
    const badgeColor = isBreach ? 'var(--state-rejected)' : (isWarn ? 'var(--state-correction)' : 'var(--accent-volt)');
    const timeLabel = n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'RECENT';
    return `
      <div class="notif-dispatch-row ${n.read ? '' : 'unread'}">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="mono-label" style="color: ${badgeColor}; font-weight: 700;">[${n.eventType}]</span>
            <span class="mono-label" style="font-size: 10px;">${n.channel} · ${n.deliveryStatus || 'SIMULATED'}</span>
          </div>
          <span class="mono-label" style="font-size: 10px;">${timeLabel}</span>
        </div>
        <div style="font-size: 12px; font-weight: 600; color: var(--text-bone);">${n.subject}</div>
        <div style="font-size: 11px; color: var(--text-slate);">To: <code style="color: var(--text-bone);">${n.recipientEmail}</code> — ${n.message}</div>
        ${n.webhookPayload ? `
          <div class="mono-label" style="font-size: 9px; color: var(--text-dim); background: #070709; padding: 6px 8px; border: 1px solid var(--border-subtle); word-break: break-all;">
            WEBHOOK JSON: ${JSON.stringify(n.webhookPayload)}
          </div>
        ` : ''}
      </div>
    `;
  }

  renderNotificationsModal() {
    const body = document.getElementById('modal-notifications-body');
    if (!body) return;
    const logs = store.state.notifications || [];
    body.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px; border-bottom: 1px solid var(--border-subtle);">
        <span class="mono-label">SYNC CHANNEL: ${store.syncMode.toUpperCase()}</span>
        <span class="mono-label" style="color: var(--accent-volt);">${logs.length} DISPATCHED EVENTS</span>
      </div>
      ${logs.length === 0 ? `
        <div class="mono-label" style="padding: 20px; text-align: center;">NO NOTIFICATIONS ON FILE.</div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: 10px; max-height: 420px; overflow-y: auto;">
          ${logs.map(n => this.renderNotificationRowHTML(n)).join('')}
        </div>
      `}
    `;
  }

  // 6. Public Verifier View — STRICTLY USER ISOLATED, GUEST-SAFE + WEBRTC QR SCANNER
  renderVerifyView() {
    const container = document.getElementById('verify-artifact-container');
    if (!container) return;

    // SCENARIO 1: Authenticated Student viewing "02 // MY CERTIFICATE & QR"
    if (store.state.currentRole === 'student' && store.state.currentUser) {
      const myReq = store.state.requests.find(r => r.usn === store.state.currentUser.usn);

      if (!myReq) {
        container.innerHTML = `
          <div style="max-width: 640px; margin: 32px auto; padding: 32px; background: #0E0E12; border: 1px solid var(--border-medium); text-align: center;">
            <div class="mono-label" style="color: var(--accent-volt); font-size: 11px; margin-bottom: 8px;">[NO ACTIVE RECORD]</div>
            <h3 style="font-size: 20px; font-weight: 600; color: var(--text-bone); margin-bottom: 12px;">No Clearance Initiated</h3>
            <p style="font-size: 13px; color: var(--text-slate); line-height: 1.6; max-width: 460px; margin: 0 auto 20px;">
              You do not have an active clearance protocol on file. Click below to initiate your 5-desk no-dues clearance.
            </p>
            <button class="btn-volt" onclick="window.clearPassApp.openModal('modal-new-request')">+ NEW CLEARANCE REQUEST</button>
          </div>
        `;
        return;
      }

      if (myReq.status !== 'approved') {
        const activeStep = myReq.steps.find(s => s.status === 'active') || myReq.steps[0];
        const slaInfo = computeElapsedInfo(myReq);
        container.innerHTML = `
          <div style="max-width: 660px; margin: 24px auto; background: #0E0E12; border: 1px solid var(--border-medium); padding: 32px 36px;">
            <div class="mono-label" style="color: var(--accent-volt); font-size: 11px; margin-bottom: 8px;">[STATUS: CLEARANCE IN PROGRESS]</div>
            <h2 style="font-family: var(--font-serif); font-size: 28px; color: var(--text-bone); margin-bottom: 8px; font-weight: 400;">
              Clearance Pass Pending Final Approvals
            </h2>
            <p style="font-size: 13px; color: var(--text-slate); line-height: 1.6; margin-bottom: 24px;">
              Your clearance protocol (<strong>${myReq.id}</strong>) is actively routing across department desks. An ECDSA P-256 PKI-signed certificate and official QR verification pass will be issued here immediately once all 5 desks complete sign-off.
            </p>

            <div style="background: #09090C; border: 1px solid var(--border-subtle); padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px;">
              <div style="display: flex; justify-content: space-between; font-size: 12px;">
                <span class="mono-label">CURRENT ACTIVE DESK</span>
                <span class="mono-bold" style="color: var(--accent-volt);">${activeStep.fullName.toUpperCase()}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 12px;">
                <span class="mono-label">DESK IN-CHARGE</span>
                <span style="color: var(--text-bone);">${activeStep.officerName}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 12px;">
                <span class="mono-label">ELAPSED TIME AT DESK</span>
                <span class="mono-bold" style="color: var(--text-bone);">${slaInfo.label} (LIMIT: ${slaInfo.slaHours}H)</span>
              </div>
            </div>

            <div style="display: flex; justify-content: flex-end;">
              <button class="btn-volt" onclick="window.clearPassApp.store.setView('student')">VIEW MY CLEARANCE RAIL ➔</button>
            </div>
          </div>
        `;
        return;
      }

      this.renderApprovedPassArtifact(container, myReq, false);
      return;
    }

    // SCENARIO 2: Public Verifier Mode (Guests / Officers / Admins)
    const lookup = store.state.lookupHash ? store.state.lookupHash.trim().toUpperCase() : null;

    if (!lookup) {
      // Preserve live camera stream if WebRTC scanner is actively running
      if (this.scannerOpen && this.qrScanner && this.qrScanner.running && container.querySelector('#qr-video-preview')) {
        return;
      }

      container.innerHTML = this.buildPublicVerifyPromptHTML('');
      this.bindPublicVerifyControls(container);
      return;
    }

    // Find locally first, then fall back to live backend /api/verify/:id if connected
    const targetReq = store.state.requests.find(r =>
      r.status === 'approved' && (
        r.id.toUpperCase() === lookup ||
        (r.certificateHash && r.certificateHash.toUpperCase() === lookup)
      )
    );

    if (!targetReq) {
      if (store.syncMode !== 'local_cache') {
        container.innerHTML = `
          <div style="max-width: 660px; margin: 24px auto; background: #0E0E12; border: 1px solid var(--border-medium); padding: 32px 36px; text-align: center;">
            <div class="mono-label" style="color: var(--accent-volt);">[QUERYING VVCE CRYPTOGRAPHIC REGISTRY...]</div>
          </div>
        `;
        fetch(`/api/verify/${encodeURIComponent(lookup)}`)
          .then(r => r.ok ? r.json() : null)
          .then(data => {
            if (data && data.request) {
              this.renderApprovedPassArtifact(container, data.request, true, data.pkiVerification);
            } else {
              container.innerHTML = this.buildPublicVerifyPromptHTML(lookup, true);
              this.bindPublicVerifyControls(container);
            }
          })
          .catch(() => {
            container.innerHTML = this.buildPublicVerifyPromptHTML(lookup, true);
            this.bindPublicVerifyControls(container);
          });
        return;
      }

      container.innerHTML = this.buildPublicVerifyPromptHTML(lookup, true);
      this.bindPublicVerifyControls(container);
      return;
    }

    this.renderApprovedPassArtifact(container, targetReq, true);
  }

  buildPublicVerifyPromptHTML(lookupVal = '', isError = false) {
    return `
      <div style="max-width: 660px; margin: 16px auto; background: #0E0E12; border: 1px solid var(--border-medium); padding: 30px 34px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 8px; flex-wrap: wrap;">
          <div class="mono-label" style="color: ${isError ? 'var(--state-rejected)' : 'var(--accent-volt)'}; font-size: 11px;">
            ${isError ? '[AUTHENTICATION FAILED]' : '[VVCE DIGITAL SECURITY PROTOCOL // PUBLIC QR VERIFIER]'}
          </div>
          ${isError ? `<button class="review-badge-btn" onclick="window.clearPassApp.store.setLookupHash(null)">← CLEAR SEARCH</button>` : ''}
        </div>

        ${isError ? `
          <div style="background: rgba(248, 113, 113, 0.08); border: 1px solid var(--state-rejected); padding: 14px 18px; margin: 12px 0 20px;">
            <div class="mono-label" style="color: var(--state-rejected); font-size: 11px; margin-bottom: 6px;">VERIFICATION FAILED: UNRECOGNIZED OR UNISSUED PASS</div>
            <p style="font-size: 12px; color: var(--text-bone); line-height: 1.5; margin: 0;">
              No authentic academic clearance certificate exists matching "<code>${lookupVal}</code>". Either the Protocol ID is incorrect or the clearance has not yet received final HOD PKI sanction.
            </p>
          </div>
        ` : `
          <h2 style="font-family: var(--font-serif); font-size: 32px; color: var(--text-bone); margin-bottom: 8px; font-weight: 400;">
            Cryptographic Pass Authenticator
          </h2>
          <p style="font-size: 13px; color: var(--text-slate); line-height: 1.6; margin-bottom: 20px;">
            Authenticate official VVCE clearance passes by scanning the printed QR code with your live webcam/phone camera, uploading a QR image, or entering the Protocol ID / SHA-256 digest.
          </p>
        `}

        <form id="form-public-verify" style="display: flex; gap: 8px; margin-bottom: 14px;">
          <input 
            type="text" 
            id="input-verify-search" 
            class="input-hairline" 
            style="flex: 1; border: 1px solid var(--border-medium); padding: 12px 14px; font-family: var(--font-mono); font-size: 12px;" 
            placeholder="Enter Protocol ID (e.g. CP-2026-0719) or SHA-256 Digest..." 
            value="${lookupVal}"
            required
            autocomplete="off"
          />
          <button type="submit" class="btn-volt" style="white-space: nowrap; padding: 12px 18px;">
            ${isError ? 'RETRY ➔' : 'AUTHENTICATE PASS ➔'}
          </button>
        </form>

        <div style="display: flex; gap: 10px; margin-bottom: 18px; flex-wrap: wrap;">
          <button type="button" class="btn-stark" id="btn-start-qr-cam" style="flex: 1; border-color: var(--accent-volt); color: var(--accent-volt);">
            ◉ ${this.scannerOpen ? 'SCANNER ACTIVE' : 'START LIVE CAMERA QR SCAN'}
          </button>
          <label class="btn-stark" style="flex: 1; cursor: pointer;">
            <span>UPLOAD QR IMAGE</span>
            <input type="file" id="input-qr-image-file" accept="image/*" style="display: none;" />
          </label>
        </div>

        <div id="qr-scanner-panel" class="qr-scanner-panel" style="display: ${this.scannerOpen ? 'flex' : 'none'};">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="mono-label" style="color: var(--accent-volt);">● WEBRTC OPTICAL QR DECODER ACTIVE</span>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn-stark" id="btn-switch-qr-cam" style="padding: 4px 10px; font-size: 10px;">SWITCH CAMERA</button>
              <button type="button" class="btn-reject-pill" id="btn-stop-qr-cam" style="padding: 4px 10px; font-size: 10px;">STOP CAMERA</button>
            </div>
          </div>
          <div class="qr-scanner-viewport">
            <video id="qr-video-preview" muted playsinline></video>
            <div class="qr-reticle-box">
              <div class="qr-reticle-corner tl"></div>
              <div class="qr-reticle-corner tr"></div>
              <div class="qr-reticle-corner bl"></div>
              <div class="qr-reticle-corner br"></div>
              <div class="qr-scan-laser"></div>
            </div>
          </div>
          <div id="qr-scanner-status" class="mono-label" style="font-size: 10px; text-align: center;">
            ALIGN CERTIFICATE QR CODE INSIDE THE VOLT RETICLE
          </div>
        </div>

        <div style="border-top: 1px solid var(--border-subtle); padding-top: 16px; display: flex; align-items: flex-start; gap: 12px;">
          <span style="color: var(--accent-volt); font-size: 14px;">🔒</span>
          <div style="font-size: 12px; color: var(--text-slate); line-height: 1.5;">
            <strong>ECDSA P-256 PKI Standard:</strong> Only passes signed with VVCE's institutional ECDSA P-256 private key and verified SHA-256 digest pass authentication.
          </div>
        </div>
      </div>
    `;
  }

  bindPublicVerifyControls(container) {
    const searchForm = container.querySelector('#form-public-verify');
    if (searchForm) {
      searchForm.onsubmit = (e) => {
        e.preventDefault();
        const val = document.getElementById('input-verify-search').value.trim();
        if (val) {
          this.tamperSimActive = false;
          store.setLookupHash(val);
        }
      };
    }

    const startCamBtn = container.querySelector('#btn-start-qr-cam');
    const stopCamBtn = container.querySelector('#btn-stop-qr-cam');
    const switchCamBtn = container.querySelector('#btn-switch-qr-cam');
    const scannerPanel = container.querySelector('#qr-scanner-panel');
    const videoEl = container.querySelector('#qr-video-preview');
    const statusEl = container.querySelector('#qr-scanner-status');
    const fileInput = container.querySelector('#input-qr-image-file');

    const handleDecodedQr = (rawText) => {
      const parsed = window.ClearPassPKI ? window.ClearPassPKI.parseQrPayload(rawText) : rawText;
      this.scannerOpen = false;
      this.tamperSimActive = false;
      this.showToast(`QR LOCK ACQUIRED: ${parsed}`);
      store.setLookupHash(parsed);
    };

    if (startCamBtn && this.qrScanner && videoEl && scannerPanel) {
      startCamBtn.onclick = async () => {
        this.scannerOpen = true;
        scannerPanel.style.display = 'flex';
        if (statusEl) statusEl.textContent = 'INITIALIZING WEBRTC CAMERA STREAM...';
        const ok = await this.qrScanner.start(
          videoEl,
          handleDecodedQr,
          (errMsg) => {
            this.scannerOpen = false;
            if (statusEl) statusEl.textContent = `CAMERA ERROR: ${errMsg}`;
            this.showToast(`CAMERA ERROR: ${errMsg}`);
          }
        );
        if (ok && statusEl) {
          statusEl.textContent = 'ALIGN CERTIFICATE QR CODE INSIDE THE VOLT RETICLE';
        }
      };
    }

    if (switchCamBtn && this.qrScanner && videoEl) {
      switchCamBtn.onclick = () => {
        this.qrScanner.switchCamera(videoEl, handleDecodedQr, (err) => this.showToast(`CAMERA SWITCH ERROR: ${err}`));
      };
    }

    if (stopCamBtn && this.qrScanner && scannerPanel) {
      stopCamBtn.onclick = () => {
        this.qrScanner.stop();
        this.scannerOpen = false;
        scannerPanel.style.display = 'none';
      };
    }

    if (fileInput && this.qrScanner) {
      fileInput.onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const decoded = await this.qrScanner.decodeImageFile(file);
          handleDecodedQr(decoded);
        } catch (err) {
          this.showToast(`QR DECODE FAILED: ${err.message}`);
        }
      };
    }
  }

  // Helper method: Renders the A24 Boarding Pass Certificate + Live ECDSA PKI Verification
  renderApprovedPassArtifact(container, targetReq, isPublicMode, serverPkiCheck = null) {
    const baseOrigin = (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:'))
      ? window.location.origin
      : 'https://clearpass-vvce.vercel.app';
    const verifyUrl = `${baseOrigin}/?verify=${targetReq.id}`;
    const qrSvg = generatePureSVGQRCode(verifyUrl, 120);
    const pkiAlg = targetReq.pkiAlgorithm || 'ECDSA-P256-SHA256';
    const pkiKeyId = targetReq.pkiKeyId || 'VVCE-AIML-ROOT-2026-K1';

    container.innerHTML = `
      <div class="no-print" style="max-width: 640px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
        ${isPublicMode ? `
          <button class="review-badge-btn" onclick="window.clearPassApp.tamperSimActive = false; window.clearPassApp.store.setLookupHash(null)">← VERIFY ANOTHER DOCUMENT</button>
        ` : `
          <button class="review-badge-btn" onclick="window.clearPassApp.store.setView('student')">← BACK TO MY CLEARANCE RAIL</button>
        `}
        <button class="btn-volt" onclick="window.print()" style="font-size: 11px; padding: 6px 14px;">PRINT / DOWNLOAD PDF ➔</button>
      </div>

      <div class="boarding-pass-artifact">
        <div class="boarding-pass-notch-left"></div>
        <div class="boarding-pass-notch-right"></div>

        <div class="pass-header-meta">
          <div>
            <span class="mono-label">INSTITUTION</span>
            <div class="mono-bold" style="font-size: 13px; color: var(--text-bone);">VVCE MYSURU · CSE (AI&ML)</div>
          </div>
          <div style="text-align: right;">
            <span class="mono-label">PROTOCOL ID</span>
            <div class="mono-bold" style="color: var(--accent-volt);">${targetReq.id}</div>
          </div>
        </div>

        <div class="pass-headline-serif">
          Verified Academic Clearance Pass
        </div>

        <div class="verified-seal-banner" id="pass-seal-banner">
          <div style="display: flex; align-items: center; gap: 8px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#070708" stroke-width="2.8">
              <path class="animated-checkmark-path" d="M20 6L9 17l-5-5"/>
            </svg>
            <span id="pass-seal-text">CRYPTOGRAPHICALLY AUTHENTIC & UNTAMPERED</span>
          </div>
          <span style="font-size: 11px;">${pkiAlg}</span>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 140px; gap: 20px; align-items: center;" class="pass-cred-grid">
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div>
              <span class="mono-label">STUDENT CREDENTIAL</span>
              <div style="font-size: 16px; font-weight: 700; color: var(--text-bone);">${targetReq.studentName}</div>
              <div class="mono-label" style="color: var(--accent-volt); margin-top: 2px;">USN: ${targetReq.usn} · ${targetReq.dept}</div>
            </div>
            <div>
              <span class="mono-label">SHA-256 PAYLOAD DIGEST</span>
              <div class="mono-label" style="font-size: 10px; color: var(--text-slate); word-break: break-all; margin-top: 2px;">
                ${targetReq.certificateHash}
              </div>
            </div>
          </div>
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;">
            <div style="background: #ffffff; padding: 6px; border-radius: 4px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4); display: flex; align-items: center; justify-content: center;">
              ${qrSvg}
            </div>
            <a href="${verifyUrl}" target="_blank" class="mono-label" style="font-size: 8px; color: var(--accent-volt); text-decoration: underline; letter-spacing: 0.05em; text-align: center;">
              SCAN / VERIFY ONLINE ↗
            </a>
          </div>
        </div>

        <!-- PKI Digital Signature Inspector -->
        <div class="pki-proof-panel no-print">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <span class="mono-label">INSTITUTIONAL PKI PROOF · ${pkiKeyId}</span>
            <span class="pki-status-badge" id="pki-live-status-badge">VERIFYING ECDSA P-256...</span>
          </div>
          <div class="mono-label" style="font-size: 10px; color: var(--text-slate); word-break: break-all;">
            SIGNATURE (${pkiAlg}): <span style="color: var(--text-bone);">${targetReq.pkiSignature || 'PENDING SIGNATURE'}</span>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn-stark" id="btn-verify-pki-proof" style="padding: 5px 10px; font-size: 10px; border-color: var(--state-approved); color: var(--state-approved);">
              ✓ VERIFY PKI SIGNATURE
            </button>
            <button type="button" class="btn-reject-pill" id="btn-sim-tamper-check" style="padding: 5px 10px; font-size: 10px;">
              ! SIMULATE TAMPER TEST
            </button>
          </div>
        </div>

        <div class="pass-audit-trail">
          <span class="mono-label" style="margin-bottom: 6px;">DEPARTMENT CLEARANCE AUDIT TRAIL</span>
          ${targetReq.steps.map(s => `
            <div class="audit-row-item">
              <span class="mono-bold">${s.fullName}</span>
              <span style="color: var(--text-slate);">${s.officerName}</span>
              <span class="mono-label" style="color: var(--state-approved);">✓ ${s.timestamp || 'VERIFIED'}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const badgeEl = container.querySelector('#pki-live-status-badge');
    const verifyBtn = container.querySelector('#btn-verify-pki-proof');
    const tamperBtn = container.querySelector('#btn-sim-tamper-check');

    const runVerification = async (tamperPayload = null) => {
      if (!badgeEl) return;
      let result = null;
      if (!tamperPayload && serverPkiCheck) {
        result = serverPkiCheck;
      } else if (window.ClearPassPKI) {
        result = await window.ClearPassPKI.verifyCertificateClient(targetReq, store.serverPublicJwk, tamperPayload);
        if (!result.valid && store.syncMode !== 'local_cache' && !tamperPayload) {
          try {
            const res = await fetch(`/api/verify/${encodeURIComponent(targetReq.id)}`);
            if (res.ok) {
              const data = await res.json();
              if (data && data.pkiVerification) result = data.pkiVerification;
            }
          } catch (e) {}
        }
      }

      if (result && result.valid) {
        badgeEl.className = 'pki-status-badge';
        badgeEl.textContent = `✓ ECDSA P-256 SIGNATURE VALID (${pkiKeyId})`;
      } else {
        badgeEl.className = 'pki-status-badge invalid';
        badgeEl.textContent = tamperPayload
          ? '✕ TAMPER DETECTED: ECDSA SIGNATURE REJECTED FORGED PAYLOAD'
          : '✕ PKI SIGNATURE INVALID OR UNVERIFIED';
      }
    };

    runVerification();

    if (verifyBtn) {
      verifyBtn.onclick = () => {
        this.tamperSimActive = false;
        runVerification(null);
        this.showToast(`PKI VERIFIED: ${targetReq.id} AUTHENTICATED VIA ${pkiAlg}`);
      };
    }

    if (tamperBtn) {
      tamperBtn.onclick = () => {
        const originalPayload = targetReq.signedPayload || JSON.stringify({ requestId: targetReq.id, studentName: targetReq.studentName, usn: targetReq.usn });
        const forgedPayload = originalPayload.replace(targetReq.usn, `${targetReq.usn}-FORGED`);
        this.tamperSimActive = true;
        runVerification(forgedPayload);
        this.showToast('TAMPER TEST: MODIFIED USN REJECTED BY ECDSA P-256 PUBLIC KEY');
      };
    }
  }
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  window.clearPassApp = new ClearPassUI();
  const syncSliders = () => {
    window.clearPassApp.updateNavPillSlider();
    window.clearPassApp.updateLoginRoleSlider();
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncSliders);
  }
  window.addEventListener('resize', syncSliders);
});
