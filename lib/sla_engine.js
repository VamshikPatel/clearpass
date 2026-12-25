/**
 * ClearPass — Automated Notification & SLA Alert Engine
 * Evaluates 24H/48H desk SLAs and dispatches Email + Webhook alerts.
 */

const crypto = require('crypto');
let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) {}

let smtpTransporter = null;
function getSmtpConfig() {
  const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(String(process.env.SMTP_PORT || '587').trim());
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  const from = String(process.env.SMTP_FROM || user).trim();
  const demoNotify = String(process.env.DEMO_NOTIFY_EMAIL || '').trim();
  return { host, port, user, pass, from, demoNotify };
}

function getSmtpTransporter() {
  if (smtpTransporter) return smtpTransporter;
  const cfg = getSmtpConfig();
  if (!nodemailer || !cfg.user || !cfg.pass) return null;
  smtpTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    }
  });
  return smtpTransporter;
}

async function verifySmtpConnection() {
  const cfg = getSmtpConfig();
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return { configured: false, ok: false, error: 'SMTP_USER or SMTP_PASS missing' };
  }
  try {
    await transporter.verify();
    return { configured: true, ok: true, host: cfg.host, port: cfg.port, user: cfg.user, demoNotify: cfg.demoNotify || null };
  } catch (err) {
    return { configured: true, ok: false, host: cfg.host, port: cfg.port, user: cfg.user, error: err.message };
  }
}

async function sendRealEmail({ to, subject, text, html }) {
  const cfg = getSmtpConfig();
  const transporter = getSmtpTransporter();
  if (!transporter) return { status: 'SIMULATED', messageId: null, error: null };
  try {
    // When DEMO_NOTIFY_EMAIL is set, route directly to the live demo inbox to avoid bounces on placeholder .ac.in addresses
    const targetRecipient = cfg.demoNotify || to;
    const info = await transporter.sendMail({
      from: cfg.from,
      to: targetRecipient,
      subject,
      text,
      html
    });
    return { status: 'DELIVERED', messageId: info.messageId || null, error: null };
  } catch (err) {
    console.warn('! SMTP send failed, falling back to log:', err.message);
    return { status: 'FAILED', messageId: null, error: err.message };
  }
}

function getStepProgressSummary(request) {
  const steps = request.steps || [];
  const cleared = steps.filter(s => s.status === 'completed').map(s => s.fullName || s.deskName);
  const pending = steps.filter(s => s.status === 'active' || s.status === 'pending').map(s => s.fullName || s.deskName);
  return { cleared, pending };
}

const DESK_DIRECTORY = {
  library: {
    name: 'Central Library',
    officerName: 'Dr H Nayana (Chief Librarian)',
    email: 'library.chief@vvce.ac.in',
    slaHours: 24
  },
  hostel: {
    name: 'Campus Hostel Office',
    officerName: 'Girish P (Hostel Warden)',
    email: 'hostel.warden@vvce.ac.in',
    slaHours: 48
  },
  accounts: {
    name: 'Accounts & Fee Section',
    officerName: 'Accounts Officer (Desk 3)',
    email: 'accounts.desk3@vvce.ac.in',
    slaHours: 24
  },
  lab: {
    name: 'AIML Department Labs',
    officerName: 'Prof Rashmi K (Lab In-charge)',
    email: 'aiml.labs@vvce.ac.in',
    slaHours: 24
  },
  hod: {
    name: 'HOD - Dept. of CSE (AIML)',
    officerName: 'Dr Aditya CR (Prof & HOD)',
    email: 'hod.aiml@vvce.ac.in',
    slaHours: 24
  }
};

const STUDENT_EMAILS = {
  '4VV24CI175': 'vamshik.24ci175@vvce.ac.in',
  '4VV24CI134': 'rajesh.24ci134@vvce.ac.in',
  '4VV24CI132': 'jeetender.24ci132@vvce.ac.in'
};

function getStudentEmail(usn, studentName = '') {
  const upper = String(usn || '').toUpperCase();
  if (STUDENT_EMAILS[upper]) return STUDENT_EMAILS[upper];
  const slug = String(studentName || upper || 'student').toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.').replace(/^\.|\.$/g, '');
  return `${slug}@vvce.ac.in`;
}

function formatElapsedWait(ms) {
  const totalMinutes = Math.max(1, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}M`;
  return `${hours}H ${String(mins).padStart(2, '0')}M`;
}

function makeNotifId() {
  return `NTF-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

async function sendOptionalWebhook(payload) {
  const url = process.env.SLA_WEBHOOK_URL;
  if (!url) return 'SIMULATED';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClearPass-Event': payload.eventType },
      body: JSON.stringify(payload)
    });
    return res.ok ? 'DELIVERED' : 'FAILED';
  } catch (err) {
    return 'FAILED';
  }
}

async function createTransitionNotifications({ eventType, request, deskId, remarks, nextDeskId }) {
  const created = [];
  const reqId = request.requestId || request.id;
  const studentEmail = getStudentEmail(request.usn, request.studentName);
  const desk = DESK_DIRECTORY[deskId] || { name: deskId, officerName: 'Desk Officer', email: 'desk@vvce.ac.in' };
  const nextDesk = nextDeskId ? DESK_DIRECTORY[nextDeskId] : null;

  const baseWebhook = {
    eventType,
    protocolId: reqId,
    usn: request.usn,
    studentName: request.studentName,
    deskId,
    nextDeskId: nextDeskId || null,
    status: request.status,
    timestamp: new Date().toISOString()
  };

  if (eventType === 'REQUEST_INITIATED') {
    const status = await sendOptionalWebhook({
      ...baseWebhook,
      dispatchMode: 'PARALLEL_MULTI_DESK',
      activeDesks: ['library', 'hostel', 'accounts', 'lab']
    });
    created.push({
      notificationId: makeNotifId(),
      requestId: reqId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: 'EMAIL_SIMULATED',
      recipientEmail: studentEmail,
      recipientRole: 'student',
      deskId: 'parallel',
      subject: `[ClearPass] ${reqId} Dispatched to 4 Desks in Parallel (Library, Hostel, Accounts, Lab)`,
      message: `Your ${request.type} has been sent simultaneously to Library, Hostel, Accounts, and Lab. HOD final sign-off unlocks automatically once 4/4 clear.`,
      webhookPayload: { ...baseWebhook, dispatchMode: 'PARALLEL_MULTI_DESK', activeDesks: ['library', 'hostel', 'accounts', 'lab'] },
      deliveryStatus: 'SIMULATED',
      read: false
    });
    created.push({
      notificationId: makeNotifId(),
      requestId: reqId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: 'WEBHOOK_DISPATCH',
      recipientEmail: ['library', 'hostel', 'accounts', 'lab'].map(k => DESK_DIRECTORY[k].email).join(', '),
      recipientRole: 'officer',
      deskId: 'parallel',
      subject: `[ClearPass Parallel Dispatch] ${reqId} queued across Library, Hostel, Accounts & Lab`,
      message: `${request.studentName} (${request.usn}) submitted ${request.type}. All 4 prerequisite desks may act in parallel.`,
      webhookPayload: { ...baseWebhook, dispatchMode: 'PARALLEL_MULTI_DESK', activeDesks: ['library', 'hostel', 'accounts', 'lab'] },
      deliveryStatus: status,
      read: false
    });
  } else if (eventType === 'DESK_APPROVED') {
    const { cleared, pending } = getStepProgressSummary(request);
    const activeNames = (request.steps || []).filter(s => s.status === 'active').map(s => s.fullName || s.deskName);
    const subject = `[ClearPass] ${reqId}: ${desk.name} Cleared (${cleared.length}/5) — Pending: ${pending.join(', ') || 'None'}`;
    const message = `${desk.officerName} cleared ${desk.name} ("${remarks || 'Cleared'}"). Cleared (${cleared.length}/5): ${cleared.join(', ')}. Active/Pending (${pending.length}/5): ${pending.join(', ')}.`;
    const emailRes = await sendRealEmail({
      to: studentEmail,
      subject,
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; padding: 20px; border: 1px solid #222; background: #0b0b0e; color: #f4f3ef;">
          <h2 style="margin: 0 0 8px; color: #e8ff47;">ClearPass VVCE — Desk Cleared</h2>
          <p style="font-size: 13px; color: #ccc;">Protocol <strong>${reqId}</strong> (${request.studentName} · ${request.usn})</p>
          <p style="font-size: 13px;"><strong>✓ Just Cleared:</strong> ${desk.name} (${desk.officerName})</p>
          <p style="font-size: 13px; color: #34d399;"><strong>Cleared (${cleared.length}/5):</strong> ${cleared.join(' · ')}</p>
          <p style="font-size: 13px; color: #fbbf24;"><strong>Remaining (${pending.length}/5):</strong> ${pending.join(' · ') || 'None'}</p>
          <p style="font-size: 12px; color: #8a8a93;">Currently awaiting action at: <strong>${activeNames.join(', ') || (nextDesk ? nextDesk.name : 'Pending desks')}</strong>.</p>
        </div>
      `
    });
    const status = await sendOptionalWebhook({ ...baseWebhook, clearedDesks: cleared, pendingDesks: pending });
    created.push({
      notificationId: makeNotifId(),
      requestId: reqId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: 'EMAIL_SIMULATED',
      recipientEmail: studentEmail,
      recipientRole: 'student',
      deskId,
      subject,
      message,
      webhookPayload: { ...baseWebhook, clearedDesks: cleared, pendingDesks: pending, smtpError: emailRes.error || undefined },
      deliveryStatus: emailRes.status,
      read: false
    });
    if (nextDesk) {
      created.push({
        notificationId: makeNotifId(),
        requestId: reqId,
        usn: request.usn,
        studentName: request.studentName,
        eventType,
        channel: 'WEBHOOK_DISPATCH',
        recipientEmail: nextDesk.email,
        recipientRole: 'officer',
        deskId: nextDeskId,
        subject: `[ClearPass Final Gate Unlocked] ${reqId} (${request.usn}) queued at ${nextDesk.name}`,
        message: `All 4 parallel desks cleared. Ready for final HOD seal (${nextDesk.slaHours}H SLA).`,
        webhookPayload: baseWebhook,
        deliveryStatus: status,
        read: false
      });
    }
  } else if (eventType === 'CERTIFICATE_ISSUED') {
    const { cleared } = getStepProgressSummary(request);
    const verifyUrl = `https://clearpass-vvce.vercel.app/?verify=${reqId}`;
    const subject = `[ClearPass FINAL APPROVAL] ${reqId} All 5 Desks Cleared — Official PKI Pass Issued`;
    const message = `All 5 desks cleared (${cleared.join(', ')}). 0 Pending. Signed with ECDSA-P256 key ${request.pkiKeyId}. Verify: ${verifyUrl}`;
    const emailRes = await sendRealEmail({
      to: studentEmail,
      subject,
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; padding: 20px; border: 1px solid #222; background: #0b0b0e; color: #f4f3ef;">
          <h2 style="margin: 0 0 8px; color: #e8ff47;">ClearPass VVCE — Final Clearance Approved</h2>
          <p style="font-size: 13px;">Congratulations <strong>${request.studentName}</strong> (${request.usn})! All 5 mandatory desks have approved <strong>${reqId}</strong>.</p>
          <p style="font-size: 13px; color: #34d399;"><strong>✓ Cleared (5/5):</strong> ${cleared.join(' → ')} | <strong>Pending:</strong> 0</p>
          <p style="font-size: 12px; color: #ccc;">PKI Key: ${request.pkiKeyId} (ECDSA-P256-SHA256)</p>
          <p style="margin-top: 14px;"><a href="${verifyUrl}" style="background: #e8ff47; color: #070708; padding: 10px 16px; text-decoration: none; font-weight: bold;">VIEW & VERIFY OFFICIAL PASS →</a></p>
        </div>
      `
    });
    const status = await sendOptionalWebhook({ ...baseWebhook, certificateHash: request.certificateHash, pkiKeyId: request.pkiKeyId, clearedDesks: cleared, pendingDesks: [] });
    created.push({
      notificationId: makeNotifId(),
      requestId: reqId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: 'EMAIL_SIMULATED',
      recipientEmail: studentEmail,
      recipientRole: 'student',
      deskId: 'hod',
      subject,
      message,
      webhookPayload: { ...baseWebhook, certificateHash: request.certificateHash, clearedDesks: cleared, pendingDesks: [], smtpError: emailRes.error || undefined },
      deliveryStatus: emailRes.status === 'DELIVERED' ? 'DELIVERED' : (emailRes.status === 'FAILED' ? 'FAILED' : status),
      read: false
    });
  } else if (eventType === 'CORRECTION_REQUESTED' || eventType === 'REQUEST_REJECTED') {
    const status = await sendOptionalWebhook({ ...baseWebhook, remarks });
    created.push({
      notificationId: makeNotifId(),
      requestId: reqId,
      usn: request.usn,
      studentName: request.studentName,
      eventType,
      channel: 'EMAIL_SIMULATED',
      recipientEmail: studentEmail,
      recipientRole: 'student',
      deskId,
      subject: `[ClearPass ACTION] ${reqId} ${eventType === 'CORRECTION_REQUESTED' ? 'Requires Correction' : 'Rejected'} at ${desk.name}`,
      message: `${desk.officerName} logged remark: "${remarks || 'Pending departmental dues'}".`,
      webhookPayload: { ...baseWebhook, remarks },
      deliveryStatus: status,
      read: false
    });
  }

  return created;
}

async function evaluateRequestSla(request, now = new Date()) {
  if (!request || request.status !== 'in_progress') {
    return { updated: false, notifications: [] };
  }

  const activeSteps = (request.steps || []).filter(s => s.status === 'active');
  if (activeSteps.length === 0) return { updated: false, notifications: [] };

  const notifications = [];
  let updated = false;
  let maxElapsedHours = 0;
  let maxFormattedWait = request.elapsedWait || 'JUST NOW';
  let refSlaHours = 24;

  for (const activeStep of activeSteps) {
    const enteredAt = activeStep.enteredAt ? new Date(activeStep.enteredAt) : (request.deskEnteredAt ? new Date(request.deskEnteredAt) : new Date(request.createdAt || now));
    const elapsedMs = Math.max(0, now.getTime() - enteredAt.getTime());
    const elapsedHours = elapsedMs / (1000 * 60 * 60);
    const slaHours = activeStep.slaHours || 24;
    const formattedWait = formatElapsedWait(elapsedMs);
    const reqId = request.requestId || request.id;
    const desk = DESK_DIRECTORY[activeStep.deskId] || { name: activeStep.fullName, officerName: activeStep.officerName, email: 'desk@vvce.ac.in' };

    if (elapsedHours >= maxElapsedHours) {
      maxElapsedHours = elapsedHours;
      maxFormattedWait = formattedWait;
      refSlaHours = slaHours;
    }

    if (elapsedHours >= slaHours && !activeStep.slaBreachEscalated) {
      activeStep.slaBreachEscalated = true;
      activeStep.slaWarningSent = true;
      updated = true;

      const webhookPayload = {
        eventType: 'SLA_BREACH_ESCALATION',
        protocolId: reqId,
        usn: request.usn,
        deskId: activeStep.deskId,
        elapsedHours: Number(elapsedHours.toFixed(2)),
        slaLimitHours: slaHours,
        escalatedTo: ['hod.aiml@vvce.ac.in', 'dean.academics@vvce.ac.in'],
        timestamp: now.toISOString()
      };
      const deliveryStatus = await sendOptionalWebhook(webhookPayload);

      notifications.push({
        notificationId: makeNotifId(),
        requestId: reqId,
        usn: request.usn,
        studentName: request.studentName,
        eventType: 'SLA_BREACH_ESCALATION',
        channel: 'WEBHOOK_DISPATCH',
        recipientEmail: `${desk.email}, hod.aiml@vvce.ac.in, dean.academics@vvce.ac.in`,
        recipientRole: 'admin',
        deskId: activeStep.deskId,
        subject: `[SLA BREACH ESCALATION] ${reqId} stalled ${formattedWait} at ${desk.name} (Limit: ${slaHours}H)`,
        message: `Clearance for ${request.studentName} (${request.usn}) exceeded ${slaHours}H SLA at ${desk.name}. Auto-escalated to HOD & Dean Academics.`,
        webhookPayload,
        deliveryStatus,
        read: false
      });

      if (Array.isArray(request.auditTrail)) {
        request.auditTrail.push({
          action: 'SLA_BREACH_ESCALATED',
          actor: 'CLEARPASS_SLA_WATCHDOG',
          desk: activeStep.deskId.toUpperCase(),
          details: `Exceeded ${slaHours}H SLA (${formattedWait} elapsed). Escalated to HOD & Dean.`
        });
      }
    } else if (elapsedHours >= slaHours * 0.75 && !activeStep.slaWarningSent) {
      activeStep.slaWarningSent = true;
      updated = true;

      const webhookPayload = {
        eventType: 'SLA_WARNING',
        protocolId: reqId,
        usn: request.usn,
        deskId: activeStep.deskId,
        elapsedHours: Number(elapsedHours.toFixed(2)),
        slaLimitHours: slaHours,
        timestamp: now.toISOString()
      };
      const deliveryStatus = await sendOptionalWebhook(webhookPayload);

      notifications.push({
        notificationId: makeNotifId(),
        requestId: reqId,
        usn: request.usn,
        studentName: request.studentName,
        eventType: 'SLA_WARNING',
        channel: 'EMAIL_SIMULATED',
        recipientEmail: desk.email,
        recipientRole: 'officer',
        deskId: activeStep.deskId,
        subject: `[SLA WARNING 75%] ${reqId} approaching ${slaHours}H limit at ${desk.name}`,
        message: `Action required: ${request.studentName} (${request.usn}) has been waiting ${formattedWait}. Please triage before ${slaHours}H SLA breach.`,
        webhookPayload,
        deliveryStatus,
        read: false
      });
    }
  }

  if (request.elapsedWait !== maxFormattedWait) {
    request.elapsedWait = maxFormattedWait;
    updated = true;
  }

  return { updated, notifications, elapsedHours: maxElapsedHours, slaHours: refSlaHours };
}

module.exports = {
  DESK_DIRECTORY,
  getStudentEmail,
  formatElapsedWait,
  verifySmtpConnection,
  createTransitionNotifications,
  evaluateRequestSla
};
