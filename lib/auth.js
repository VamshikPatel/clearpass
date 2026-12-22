/**
 * ClearPass — Server-Side Authentication, Salted Scrypt Verification & Signed HttpOnly Sessions
 * Zero plaintext passwords stored in client or server source files.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SESSION_COOKIE = 'cp_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const SECRET_FILE = path.join(__dirname, '..', '.keys', 'session_secret');

// Authoritative server-side student & officer directories (credentials NEVER embedded)
const FALLBACK_STUDENTS = [
  { usn: '4VV24CI175', name: 'Vamshik Patela ES', dept: 'CSE (AIML)', sem: '05', sec: 'C', email: 'vamshik.24ci175@vvce.ac.in' },
  { usn: '4VV24CI134', name: 'Rajesh BR', dept: 'CSE (AIML)', sem: '05', sec: 'A', email: 'rajesh.24ci134@vvce.ac.in' },
  { usn: '4VV24CI132', name: 'RP Jeetender Singh', dept: 'CSE (AIML)', sem: '05', sec: 'B', email: 'jeetender.24ci132@vvce.ac.in' }
];

const OFFICER_DIRECTORY = {
  library: { id: 'library', name: 'Central Library', officerName: 'Dr H Nayana', roleTitle: 'Chief Librarian' },
  hostel: { id: 'hostel', name: 'Campus Hostel Office', officerName: 'Girish P', roleTitle: 'Hostel Warden' },
  accounts: { id: 'accounts', name: 'Accounts & Fee Section', officerName: 'Accounts Officer (Desk 3)', roleTitle: 'Fee Section Officer' },
  lab: { id: 'lab', name: 'AIML Department Labs', officerName: 'Prof Rashmi K', roleTitle: 'Lab In-Charge' },
  hod: { id: 'hod', name: 'HOD Office (AIML)', officerName: 'Dr Aditya CR', roleTitle: 'Professor & HOD' }
};

// Salted scrypt hashes (32-byte key, 16-byte random salt) — overrideable via env vars
const SCRYPT_HASHES = {
  student: 'bde43163f5abcf85b72681c69b2ac87d:1c8bac4190fa57449e8a986cc2c9c30b1771925d6f5062bca620b0b2984fff64',
  library: '938a90d975c359a3f7859ca5b62007da:31076ed9bef00d9f3e56805de595d3433fd28850628ce749f0609ae12f5d788c',
  hostel: '39b732317aa843334eeb8a6ce2a6df23:df245c6983ecf47bbfc6e47c92fe13e320508c8923fa9074b569f05f17424f05',
  accounts: '35f9c05ec573c0b2aa7c5d296a5a5aba:811a96b476e51e5c4b86f03b9739320d715a9b06608508669f309cac63d260ce',
  lab: '7d5b9892b1887c7e594e083b8a602a1c:7db988fc7c46e7caf5a726e6b6d78919e466efd6a81b17b6a837e30814d590b8',
  hod: '1975b903871d2624e97419611c45c89d:95f87dd8219f7eb006dbcdf7f4dd6c041b18878794aa137a6c6859c7e6c983e7',
  faculty: 'bacb6a12b3f0eef11f89756b76b175e9:6532d2677b275cf547725c38febb16b0ad7bf889e2b54ef63c05d39d60df4b42',
  admin: '62362ec81f2de401aa8a67d68189f50f:21868d800667ae1940437b9f59b2f484a06b6996d78e68ef128d54254a420ea4'
};

let cachedSecret = null;
function getSessionSecret() {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    cachedSecret = process.env.SESSION_SECRET.trim();
    return cachedSecret;
  }

  // Deterministic across serverless cold starts when DB / PKI / SMTP secrets exist
  const envSeed = [
    process.env.MONGODB_URI || '',
    process.env.VVCE_PKI_PRIVATE_KEY_JWK || '',
    process.env.SMTP_PASS || ''
  ].filter(Boolean).join('|');

  if (envSeed) {
    cachedSecret = crypto.createHmac('sha256', 'clearpass-vvce-session-v1').update(envSeed).digest('hex');
    return cachedSecret;
  }

  // Local persistent dev fallback
  try {
    if (fs.existsSync(SECRET_FILE)) {
      cachedSecret = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (cachedSecret) return cachedSecret;
    }
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    cachedSecret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, cachedSecret);
    return cachedSecret;
  } catch (err) {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }
}

function timingSafeTextEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a || '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScrypt(plain, stored) {
  if (!plain || !stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  try {
    const derived = crypto.scryptSync(String(plain), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch (err) {
    return false;
  }
}

function verifySecretWithEnvOverride(input, envOverride, fallbackHash) {
  if (!input) return false;
  const trimmed = String(input).trim();
  if (envOverride && String(envOverride).trim()) {
    return timingSafeTextEqual(trimmed, String(envOverride).trim());
  }
  return verifyScrypt(trimmed, fallbackHash);
}

function getOfficerEnvPin(deskId) {
  try {
    if (process.env.OFFICER_DESK_PINS_JSON) {
      const parsed = JSON.parse(process.env.OFFICER_DESK_PINS_JSON);
      if (parsed && parsed[deskId]) return parsed[deskId];
    }
  } catch (e) {}
  return process.env[`OFFICER_PIN_${String(deskId || '').toUpperCase()}`] || '';
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        cookies[k] = decodeURIComponent(v);
      } catch (e) {
        cookies[k] = v;
      }
    }
  }
  return cookies;
}

function signSessionPayload(sessionData) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    role: sessionData.role,
    user: sessionData.user,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || !payload.role || !payload.exp) return null;
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production');
}

function setSessionCookie(req, res, sessionData) {
  const token = signSessionPayload(sessionData);
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function attachSession(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  req.auth = verifySessionToken(token);
  next();
}

function requireAuth(req, res, next) {
  if (!req.auth) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ error: `Forbidden: requires ${allowedRoles.join(' or ')} privilege.` });
    }
    return next();
  };
}

// Lightweight failed-login rate limiter per IP
const loginAttempts = new Map();
const MAX_ATTEMPTS = 15;
const WINDOW_MS = 5 * 60 * 1000;

function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < MAX_ATTEMPTS;
}

function recordFailedLogin(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginRateLimit(ip) {
  loginAttempts.delete(ip);
}

async function authenticateCredentials({ role, usn, deskId, adminId, secret }, StudentModel, isMongoReady) {
  const cleanRole = String(role || '').toLowerCase().trim();

  if (cleanRole === 'student') {
    const cleanUsn = String(usn || '').trim().toUpperCase();
    if (!cleanUsn) return { ok: false, status: 400, error: 'Student USN is required.' };

    let student = null;
    if (isMongoReady && StudentModel) {
      const doc = await StudentModel.findOne({ usn: cleanUsn }).lean().catch(() => null);
      if (doc) {
        student = {
          usn: doc.usn,
          name: doc.name,
          dept: doc.department || 'CSE (AIML)',
          sem: doc.semester || '05',
          sec: doc.section || 'A',
          email: doc.email
        };
      }
    }
    if (!student) {
      student = FALLBACK_STUDENTS.find(s => s.usn === cleanUsn) || null;
    }
    if (!student) {
      return { ok: false, status: 401, error: `Student USN '${cleanUsn}' not found in VVCE AIML Registry.` };
    }

    const validPin = verifySecretWithEnvOverride(secret, process.env.STUDENT_ACCESS_PIN, SCRYPT_HASHES.student);
    if (!validPin) {
      return { ok: false, status: 401, error: 'Invalid Security PIN.' };
    }

    return { ok: true, role: 'student', user: student };
  }

  if (cleanRole === 'officer') {
    const cleanDesk = String(deskId || '').trim().toLowerCase();
    const desk = OFFICER_DIRECTORY[cleanDesk];
    if (!desk) {
      return { ok: false, status: 400, error: 'Department desk not recognized.' };
    }

    const deskMatch = verifySecretWithEnvOverride(secret, getOfficerEnvPin(cleanDesk), SCRYPT_HASHES[cleanDesk]);
    const masterMatch = verifySecretWithEnvOverride(secret, process.env.OFFICER_MASTER_PIN, SCRYPT_HASHES.faculty);
    if (!deskMatch && !masterMatch) {
      return { ok: false, status: 401, error: `Invalid Faculty Clearance PIN for ${desk.name}.` };
    }

    return {
      ok: true,
      role: 'officer',
      user: {
        name: desk.officerName,
        deskName: desk.name,
        roleTitle: desk.roleTitle,
        deskId: desk.id
      }
    };
  }

  if (cleanRole === 'admin') {
    const expectedAdminId = String(process.env.ADMIN_ACCESS_ID || 'DEAN-ACADEMICS-VVCE').trim().toUpperCase();
    const cleanId = String(adminId || '').trim().toUpperCase();
    if (!cleanId || !timingSafeTextEqual(cleanId, expectedAdminId)) {
      return { ok: false, status: 401, error: 'Institutional Admin ID not recognized.' };
    }

    const validToken = verifySecretWithEnvOverride(secret, process.env.ADMIN_ACCESS_TOKEN, SCRYPT_HASHES.admin);
    if (!validToken) {
      return { ok: false, status: 401, error: 'Invalid Master Security Token.' };
    }

    return {
      ok: true,
      role: 'admin',
      user: {
        name: 'Dean of Academic Affairs',
        roleTitle: 'Dean Academics & Principal Office',
        dept: 'VVCE Administrative Cell'
      }
    };
  }

  return { ok: false, status: 400, error: 'Invalid authentication role.' };
}

module.exports = {
  OFFICER_DIRECTORY,
  attachSession,
  requireAuth,
  requireRole,
  setSessionCookie,
  clearSessionCookie,
  authenticateCredentials,
  checkLoginRateLimit,
  recordFailedLogin,
  clearLoginRateLimit
};
