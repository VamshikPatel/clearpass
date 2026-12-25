/**
 * ClearPass — Institutional Seed Data & MongoDB Atlas Seeder
 * Usage: npm run seed
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('./models/Student');
const ClearanceRequest = require('./models/ClearanceRequest');
const NotificationLog = require('./models/NotificationLog');
const { signCertificate } = require('./lib/pki_node');

const DEFAULT_STUDENTS = [
  {
    usn: '4VV24CI175',
    name: 'Vamshik Patela ES',
    email: 'vamshik.24ci175@vvce.ac.in',
    department: 'CSE (AIML)',
    semester: '05',
    section: 'C',
    phone: '+91 98450 11234',
    isHostelite: false
  },
  {
    usn: '4VV24CI134',
    name: 'Rajesh BR',
    email: 'rajesh.24ci134@vvce.ac.in',
    department: 'CSE (AIML)',
    semester: '05',
    section: 'A',
    phone: '+91 97412 88765',
    isHostelite: false
  },
  {
    usn: '4VV24CI132',
    name: 'RP Jeetender Singh',
    email: 'jeetender.24ci132@vvce.ac.in',
    department: 'CSE (AIML)',
    semester: '05',
    section: 'B',
    phone: '+91 94481 44521',
    isHostelite: false
  }
];

function buildSeedRequests() {
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - (2 * 60 + 14) * 60 * 1000);

  const req1 = {
    requestId: 'CP-2026-0842',
    usn: '4VV24CI175',
    studentName: 'Vamshik Patela ES',
    department: 'CSE (AIML)',
    semester: '05',
    type: 'Semester No-Dues Clearance',
    purpose: 'End-Term Examination Hall Ticket Eligibility & Lab Clearance',
    status: 'in_progress',
    validityMode: 'UNLIMITED',
    activeDesk: 'accounts',
    activeDesks: ['accounts', 'lab'],
    deskEnteredAt: twoHoursAgo,
    elapsedWait: '2H 14M',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', status: 'completed', remarks: 'All 3 technical textbooks returned intact. Zero library fine.', timestamp: 'NOV 20 · 09:45', slaHours: null },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', status: 'completed', remarks: 'Day scholar exempted / room inventory cleared.', timestamp: 'NOV 20 · 10:12', slaHours: null },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', status: 'active', remarks: 'Tuition fee ledger verification in progress.', timestamp: null, enteredAt: twoHoursAgo, slaHours: null },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', status: 'active', remarks: null, timestamp: null, enteredAt: twoHoursAgo, slaHours: null },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', status: 'pending', remarks: null, timestamp: null, slaHours: null }
    ],
    auditTrail: [
      { action: 'INITIATED', actor: 'Vamshik Patela ES', desk: 'STUDENT_PORTAL', details: 'Initiated Semester No-Dues Clearance' },
      { action: 'APPROVE', actor: 'Dr H Nayana (Chief Librarian)', desk: 'LIBRARY', details: 'All 3 technical textbooks returned intact.' },
      { action: 'APPROVE', actor: 'Girish P (Hostel Warden)', desk: 'HOSTEL', details: 'Day scholar exempted.' }
    ]
  };

  const req2Base = {
    requestId: 'CP-2026-0719',
    usn: '4VV24CI134',
    studentName: 'Rajesh BR',
    department: 'CSE (AIML)',
    semester: '05',
    type: 'Bonafide Certificate',
    purpose: 'Passport Application & AICTE Sponsored Summer Internship Verification',
    status: 'approved',
    activeDesk: null,
    elapsedWait: 'COMPLETED IN 4.2H',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', status: 'completed', remarks: 'Cleared. Zero dues.', timestamp: 'NOV 18 · 11:20', slaHours: 24 },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', status: 'completed', remarks: 'Day scholar - exempted.', timestamp: 'NOV 18 · 14:05', slaHours: 48 },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', status: 'completed', remarks: 'Tuition fee cleared in full for Odd Sem 2026-27.', timestamp: 'NOV 19 · 09:30', slaHours: 24 },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', status: 'completed', remarks: 'AI Lab record verified.', timestamp: 'NOV 19 · 14:10', slaHours: 24 },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', status: 'completed', remarks: 'Bonafide sanctioned for academic year 2026-27.', timestamp: 'NOV 19 · 16:40', slaHours: 24 }
    ],
    auditTrail: [
      { action: 'INITIATED', actor: 'Rajesh BR', desk: 'STUDENT_PORTAL', details: 'Initiated Bonafide Certificate' },
      { action: 'PKI_SIGNED', actor: 'Dr Aditya CR (Prof & HOD)', desk: 'HOD', details: 'ECDSA P-256 certificate issued.' }
    ]
  };
  const pki2 = signCertificate(req2Base, '2026-11-19T16:40:00.000Z');
  const req2 = { ...req2Base, ...pki2, qrVerificationUrl: `/?verify=${req2Base.requestId}` };

  const req3Base = {
    requestId: 'CP-2026-0690',
    usn: '4VV24CI132',
    studentName: 'RP Jeetender Singh',
    department: 'CSE (AIML)',
    semester: '05',
    type: 'Laboratory Course Clearance',
    purpose: 'Deep Learning & Computer Vision GPU Lab Course Sign-off',
    status: 'approved',
    activeDesk: null,
    elapsedWait: 'COMPLETED IN 3.8H',
    steps: [
      { order: 1, deskId: 'library', deskName: 'Library', fullName: 'Central Library', officerName: 'Dr H Nayana (Chief Librarian)', status: 'completed', remarks: 'Cleared.', timestamp: 'NOV 15 · 14:30', slaHours: 24 },
      { order: 2, deskId: 'hostel', deskName: 'Hostel', fullName: 'Campus Hostel Office', officerName: 'Girish P (Hostel Warden)', status: 'completed', remarks: 'Hostel clearance recorded.', timestamp: 'NOV 15 · 15:45', slaHours: 48 },
      { order: 3, deskId: 'accounts', deskName: 'Accounts', fullName: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', status: 'completed', remarks: 'Lab fees accounted.', timestamp: 'NOV 16 · 09:20', slaHours: 24 },
      { order: 4, deskId: 'lab', deskName: 'Lab', fullName: 'AIML Department Labs', officerName: 'Prof Rashmi K (Lab In-charge)', status: 'completed', remarks: 'Mini-project benchmarks verified. GPU kits returned.', timestamp: 'NOV 16 · 10:45', slaHours: 24 },
      { order: 5, deskId: 'hod', deskName: 'HOD', fullName: 'HOD - Dept. of CSE (AIML)', officerName: 'Dr Aditya CR (Prof & HOD)', status: 'completed', remarks: 'Approved.', timestamp: 'NOV 16 · 11:30', slaHours: 24 }
    ],
    auditTrail: [
      { action: 'INITIATED', actor: 'RP Jeetender Singh', desk: 'STUDENT_PORTAL', details: 'Initiated Laboratory Course Clearance' },
      { action: 'PKI_SIGNED', actor: 'Dr Aditya CR (Prof & HOD)', desk: 'HOD', details: 'ECDSA P-256 certificate issued.' }
    ]
  };
  const pki3 = signCertificate(req3Base, '2026-11-16T11:30:00.000Z');
  const req3 = { ...req3Base, ...pki3, qrVerificationUrl: `/?verify=${req3Base.requestId}` };

  return [req1, req2, req3];
}

function buildSeedNotifications() {
  return [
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
      message: 'Desk 02 (Girish P) approved your clearance. Your protocol is now active at Accounts & Fee Section (24H SLA).',
      deliveryStatus: 'SIMULATED',
      read: false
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
      message: 'All 5 desks approved. Your ECDSA-P256 cryptographically signed Bonafide Certificate is ready for QR verification.',
      deliveryStatus: 'SIMULATED',
      read: true
    }
  ];
}

async function seedDatabaseIfEmpty() {
  const studentCount = await Student.countDocuments();
  if (studentCount === 0) {
    await Student.insertMany(DEFAULT_STUDENTS);
  }
  const reqCount = await ClearanceRequest.countDocuments();
  if (reqCount === 0) {
    await ClearanceRequest.insertMany(buildSeedRequests());
  }
  const notifCount = await NotificationLog.countDocuments();
  if (notifCount === 0) {
    await NotificationLog.insertMany(buildSeedNotifications());
  }
}

if (require.main === module) {
  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/clearpass_vvce';
  (async () => {
    try {
      await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 6000 });
      await Student.deleteMany({});
      await ClearanceRequest.deleteMany({});
      await NotificationLog.deleteMany({});
      await Student.insertMany(DEFAULT_STUDENTS);
      await ClearanceRequest.insertMany(buildSeedRequests());
      await NotificationLog.insertMany(buildSeedNotifications());
      console.log('✓ MongoDB Atlas/Local Seeded: Students, PKI-signed Requests, and Notification Logs.');
      process.exit(0);
    } catch (err) {
      console.error('✕ MongoDB Seed Failed:', err.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  DEFAULT_STUDENTS,
  buildSeedRequests,
  buildSeedNotifications,
  seedDatabaseIfEmpty
};
