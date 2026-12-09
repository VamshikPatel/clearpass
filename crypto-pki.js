/**
 * ClearPass — Browser PKI & Cryptographic Verification Engine
 * Uses Web Crypto API (ECDSA P-256 + SHA-256, IEEE P1363) for asymmetric
 * certificate signing & tamper verification, with pure-JS SHA-256 fallback.
 */

(function (global) {
  const PKI_KEY_ID = 'VVCE-AIML-ROOT-2026-K1';
  const PKI_ALGORITHM = 'ECDSA-P256-SHA256';
  const CLIENT_KEY_STORAGE = 'clearpass_client_pki_v1';

  // Pure-JS FIPS 180-4 SHA-256 fallback (for non-secure file:// contexts where crypto.subtle may be absent)
  function sha256PureJs(ascii) {
    const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = sha256PureJs.h = sha256PureJs.h || [];
    const k = sha256PureJs.k = sha256PureJs.k || [];
    let primeCounter = k.length;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    let result = '';
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j >= 0; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str));
    }
    const utf8 = unescape(encodeURIComponent(String(str)));
    const arr = new Uint8Array(utf8.length);
    for (let i = 0; i < utf8.length; i++) arr[i] = utf8.charCodeAt(i);
    return arr;
  }

  function bytesToHex(buf) {
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function toBase64Url(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function fromBase64Url(str) {
    let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function sha256Hex(str) {
    const data = utf8ToBytes(str);
    if (global.crypto && global.crypto.subtle) {
      const digest = await global.crypto.subtle.digest('SHA-256', data);
      return bytesToHex(digest);
    }
    const utf8 = unescape(encodeURIComponent(String(str)));
    return sha256PureJs(utf8);
  }

  async function computeStepsDigest(steps = []) {
    const canonicalSteps = steps.map(s => ({
      order: s.order,
      deskId: s.deskId,
      officerName: s.officerName,
      status: s.status,
      timestamp: s.timestamp || null
    }));
    return sha256Hex(JSON.stringify(canonicalSteps));
  }

  async function buildCanonicalPayload(reqObj, issuedAtOverride = null) {
    const requestId = reqObj.requestId || reqObj.id;
    const department = reqObj.department || reqObj.dept || 'CSE (AIML)';
    const issuedAt = issuedAtOverride || reqObj.updatedAt || reqObj.createdAt || new Date().toISOString();
    const stepsDigest = await computeStepsDigest(reqObj.steps || []);
    return JSON.stringify({
      issuer: 'VVCE-MYSURU-CLEARPASS',
      algorithm: PKI_ALGORITHM,
      keyId: PKI_KEY_ID,
      requestId,
      usn: String(reqObj.usn || '').toUpperCase(),
      studentName: reqObj.studentName,
      department,
      type: reqObj.type,
      issuedAt: typeof issuedAt === 'string' ? issuedAt : new Date(issuedAt).toISOString(),
      stepsDigest
    });
  }

  async function getOrCreateClientKeyPair() {
    if (!global.crypto || !global.crypto.subtle) return null;
    try {
      const saved = localStorage.getItem(CLIENT_KEY_STORAGE);
      if (saved) {
        const parsed = JSON.parse(saved);
        const privateKey = await global.crypto.subtle.importKey(
          'jwk', parsed.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']
        );
        const publicKey = await global.crypto.subtle.importKey(
          'jwk', parsed.publicJwk, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']
        );
        return { privateKey, publicKey, publicJwk: parsed.publicJwk };
      }
    } catch (e) {}

    const kp = await global.crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
    const privateJwk = await global.crypto.subtle.exportKey('jwk', kp.privateKey);
    const publicJwk = await global.crypto.subtle.exportKey('jwk', kp.publicKey);
    try {
      localStorage.setItem(CLIENT_KEY_STORAGE, JSON.stringify({ privateJwk, publicJwk }));
    } catch (e) {}
    return { privateKey: kp.privateKey, publicKey: kp.publicKey, publicJwk };
  }

  async function signCertificateClient(reqObj, issuedAt = null) {
    const canonical = await buildCanonicalPayload(reqObj, issuedAt);
    const certificateHash = await sha256Hex(canonical);
    const kp = await getOrCreateClientKeyPair();

    if (!kp) {
      return {
        certificateHash,
        pkiSignature: null,
        pkiAlgorithm: 'SHA-256-FALLBACK',
        pkiKeyId: PKI_KEY_ID,
        pkiPublicKeyJwk: null,
        signedPayload: canonical
      };
    }

    const sigBuf = await global.crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      kp.privateKey,
      utf8ToBytes(canonical)
    );

    return {
      certificateHash,
      pkiSignature: toBase64Url(sigBuf),
      pkiAlgorithm: PKI_ALGORITHM,
      pkiKeyId: PKI_KEY_ID,
      pkiPublicKeyJwk: kp.publicJwk,
      signedPayload: canonical
    };
  }

  async function verifyCertificateClient(reqObj, serverPublicJwk = null, payloadOverride = null) {
    const payload = payloadOverride || reqObj.signedPayload || await buildCanonicalPayload(reqObj);
    const expectedHash = await sha256Hex(payload);
    const hashMatch = Boolean(reqObj.certificateHash && reqObj.certificateHash === expectedHash);
    const jwk = reqObj.pkiPublicKeyJwk || serverPublicJwk;

    let signatureValid = false;
    if (reqObj.pkiSignature && jwk && global.crypto && global.crypto.subtle) {
      try {
        const publicKey = await global.crypto.subtle.importKey(
          'jwk',
          jwk,
          { name: 'ECDSA', namedCurve: 'P-256' },
          true,
          ['verify']
        );
        const sigBytes = fromBase64Url(reqObj.pkiSignature);
        signatureValid = await global.crypto.subtle.verify(
          { name: 'ECDSA', hash: 'SHA-256' },
          publicKey,
          sigBytes,
          utf8ToBytes(payload)
        );
      } catch (e) {
        signatureValid = false;
      }
    }

    return {
      valid: hashMatch && (reqObj.pkiSignature ? signatureValid : false),
      hashMatch,
      signatureValid,
      expectedHash,
      algorithm: reqObj.pkiAlgorithm || PKI_ALGORITHM,
      keyId: reqObj.pkiKeyId || PKI_KEY_ID,
      publicKeyJwk: jwk || null
    };
  }

  // Parse scanned QR payload (supports URLs, JSON payloads, or raw Protocol ID / Hash)
  function parseQrPayload(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;

    if (text.startsWith('{')) {
      try {
        const obj = JSON.parse(text);
        return obj.id || obj.requestId || obj.hash || obj.certificateHash || text;
      } catch (e) {}
    }

    try {
      if (text.startsWith('http://') || text.startsWith('https://')) {
        const parsed = new URL(text);
        const param = parsed.searchParams.get('verify') || parsed.searchParams.get('id') || parsed.searchParams.get('hash');
        if (param) return param.trim();
        const verifyPath = parsed.pathname.match(/\/verify\/([^/?#]+)/i);
        if (verifyPath) return decodeURIComponent(verifyPath[1]).trim();
      }
    } catch (e) {}

    return text;
  }

  global.ClearPassPKI = {
    PKI_KEY_ID,
    PKI_ALGORITHM,
    sha256Hex,
    buildCanonicalPayload,
    signCertificateClient,
    verifyCertificateClient,
    parseQrPayload
  };
})(typeof window !== 'undefined' ? window : globalThis);
