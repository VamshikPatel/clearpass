/**
 * ClearPass — Institutional PKI Cryptography Engine (Node.js)
 * Asymmetric ECDSA P-256 (SHA-256, IEEE P1363) signing & verification
 * Compatible with Web Crypto SubtleCrypto in all modern browsers.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const KEY_ID = 'VVCE-AIML-ROOT-2026-K1';
const ALGORITHM = 'ECDSA-P256-SHA256';
const KEY_DIR = path.join(__dirname, '..', '.keys');
const KEY_FILE = path.join(KEY_DIR, 'vvce_pki.json');

let cachedKeys = null;

function toBase64Url(buf) {
  return Buffer.from(buf).toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return Buffer.from(b64, 'base64');
}

function loadOrGenerateKeyPair() {
  if (cachedKeys) return cachedKeys;

  // 1. Environment variable keys (Production / Vercel / MongoDB Atlas deployments)
  if (process.env.VVCE_PKI_PRIVATE_KEY_JWK && process.env.VVCE_PKI_PUBLIC_KEY_JWK) {
    try {
      const privJwk = JSON.parse(process.env.VVCE_PKI_PRIVATE_KEY_JWK);
      const pubJwk = JSON.parse(process.env.VVCE_PKI_PUBLIC_KEY_JWK);
      const privateKey = crypto.createPrivateKey({ key: privJwk, format: 'jwk' });
      const publicKey = crypto.createPublicKey({ key: pubJwk, format: 'jwk' });
      const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
      cachedKeys = { privateKey, publicKey, privateJwk: privJwk, publicJwk: pubJwk, publicPem, keyId: KEY_ID, algorithm: ALGORITHM };
      return cachedKeys;
    } catch (err) {
      console.warn('! Invalid env PKI JWK, falling back:', err.message);
    }
  }

  // 2. Persistent local keypair in .keys/vvce_pki.json
  try {
    if (fs.existsSync(KEY_FILE)) {
      const stored = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'));
      const privateKey = crypto.createPrivateKey({ key: stored.privateJwk, format: 'jwk' });
      const publicKey = crypto.createPublicKey({ key: stored.publicJwk, format: 'jwk' });
      const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
      cachedKeys = { privateKey, publicKey, privateJwk: stored.privateJwk, publicJwk: stored.publicJwk, publicPem, keyId: KEY_ID, algorithm: ALGORITHM };
      return cachedKeys;
    }
  } catch (err) {
    console.warn('! Could not read .keys/vvce_pki.json:', err.message);
  }

  // 3. Generate fresh ECDSA P-256 keypair
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const privateJwk = privateKey.export({ format: 'jwk' });
  const publicJwk = publicKey.export({ format: 'jwk' });
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' });

  try {
    if (!fs.existsSync(KEY_DIR)) fs.mkdirSync(KEY_DIR, { recursive: true });
    fs.writeFileSync(KEY_FILE, JSON.stringify({ keyId: KEY_ID, algorithm: ALGORITHM, privateJwk, publicJwk }, null, 2));
  } catch (err) {
    // Read-only filesystem (e.g., serverless); keep in memory
  }

  cachedKeys = { privateKey, publicKey, privateJwk, publicJwk, publicPem, keyId: KEY_ID, algorithm: ALGORITHM };
  return cachedKeys;
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input)).digest('hex');
}

function computeStepsDigest(steps = []) {
  const canonicalSteps = steps.map(s => ({
    order: s.order,
    deskId: s.deskId,
    officerName: s.officerName,
    status: s.status,
    timestamp: s.timestamp || null
  }));
  return sha256Hex(JSON.stringify(canonicalSteps));
}

function buildCanonicalPayload(reqObj, issuedAtOverride = null) {
  const requestId = reqObj.requestId || reqObj.id;
  const department = reqObj.department || reqObj.dept || 'CSE (AIML)';
  const issuedAt = issuedAtOverride || reqObj.updatedAt || reqObj.createdAt || new Date().toISOString();
  const payload = {
    issuer: 'VVCE-MYSURU-CLEARPASS',
    algorithm: ALGORITHM,
    keyId: KEY_ID,
    requestId,
    usn: String(reqObj.usn || '').toUpperCase(),
    studentName: reqObj.studentName,
    department,
    type: reqObj.type,
    issuedAt: typeof issuedAt === 'string' ? issuedAt : new Date(issuedAt).toISOString(),
    stepsDigest: computeStepsDigest(reqObj.steps || [])
  };
  return JSON.stringify(payload);
}

function signCertificate(reqObj, issuedAt = null) {
  const keys = loadOrGenerateKeyPair();
  const canonical = buildCanonicalPayload(reqObj, issuedAt);
  const certificateHash = sha256Hex(canonical);
  const sigBuf = crypto.sign('sha256', Buffer.from(canonical, 'utf8'), {
    key: keys.privateKey,
    dsaEncoding: 'ieee-p1363'
  });

  return {
    certificateHash,
    pkiSignature: toBase64Url(sigBuf),
    pkiAlgorithm: keys.algorithm,
    pkiKeyId: keys.keyId,
    signedPayload: canonical
  };
}

function verifyCertificate(reqObj, customPayload = null) {
  const keys = loadOrGenerateKeyPair();
  const payload = customPayload || reqObj.signedPayload || buildCanonicalPayload(reqObj);
  const expectedHash = sha256Hex(payload);
  const hashMatch = Boolean(reqObj.certificateHash && reqObj.certificateHash === expectedHash);

  let signatureValid = false;
  if (reqObj.pkiSignature) {
    try {
      const sigBuf = fromBase64Url(reqObj.pkiSignature);
      signatureValid = crypto.verify(
        'sha256',
        Buffer.from(payload, 'utf8'),
        { key: keys.publicKey, dsaEncoding: 'ieee-p1363' },
        sigBuf
      );
    } catch (err) {
      signatureValid = false;
    }
  }

  return {
    valid: hashMatch && signatureValid,
    hashMatch,
    signatureValid,
    expectedHash,
    algorithm: reqObj.pkiAlgorithm || keys.algorithm,
    keyId: reqObj.pkiKeyId || keys.keyId,
    publicKeyJwk: keys.publicJwk
  };
}

function getPublicKeyBundle() {
  const keys = loadOrGenerateKeyPair();
  return {
    issuer: 'Vidyavardhaka College of Engineering (VVCE), Mysuru',
    department: 'CSE (Artificial Intelligence & Machine Learning)',
    keyId: keys.keyId,
    algorithm: keys.algorithm,
    curve: 'P-256 (secp256r1)',
    publicKeyJwk: keys.publicJwk,
    publicKeyPem: keys.publicPem
  };
}

module.exports = {
  KEY_ID,
  ALGORITHM,
  sha256Hex,
  buildCanonicalPayload,
  signCertificate,
  verifyCertificate,
  getPublicKeyBundle
};
