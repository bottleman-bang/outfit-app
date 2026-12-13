// 웹 푸시 (무료 · 표준만 사용): 메시지 암호화 RFC 8291(aes128gcm) + 서버 인증 VAPID RFC 8292(ES256)
// 외부 라이브러리 없이 WebCrypto로 해요. Cloudflare Workers·Node 18+ 모두에서 돌아가요.
const te = new TextEncoder();
export const b64u = {
  enc: buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec: str => { const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(str).length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); },
};
const cat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a){ out.set(x, o); o += x.length; } return out; };
const subtle = () => globalThis.crypto.subtle;
async function hkdf(salt, ikm, info, len){
  const k = await subtle().importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle().deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, k, len * 8));
}
// 공개키(65바이트 비압축) → JWK
const pubJwk = raw => ({kty: 'EC', crv: 'P-256', x: b64u.enc(raw.slice(1, 33)), y: b64u.enc(raw.slice(33, 65)), ext: true});

// 메시지 암호화. test: {asPriv(JWK), asPub(raw), salt} 를 넣으면 RFC 시험값으로 확인할 수 있어요
export async function encrypt(payload, keys, test){
  const uaPub = b64u.dec(keys.p256dh), auth = b64u.dec(keys.auth);
  let asPriv, asPub;
  if (test){ asPriv = await subtle().importKey('jwk', test.asPriv, {name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveBits']); asPub = test.asPub; }
  else {
    const kp = await subtle().generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
    asPriv = kp.privateKey; asPub = new Uint8Array(await subtle().exportKey('raw', kp.publicKey));
  }
  const uaKey = await subtle().importKey('raw', uaPub, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const secret = new Uint8Array(await subtle().deriveBits({name: 'ECDH', public: uaKey}, asPriv, 256));
  const ikm = await hkdf(auth, secret, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = test ? test.salt : crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await subtle().importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const data = cat(typeof payload === 'string' ? te.encode(payload) : payload, new Uint8Array([2])); // 마지막 레코드 표시
  const ct = new Uint8Array(await subtle().encrypt({name: 'AES-GCM', iv: nonce}, key, data));
  const rs = 4096, head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, rs); head[20] = asPub.length;
  return cat(head, asPub, ct);
}

// VAPID: 푸시 서비스에 '모닝픽 서버가 보냈다'고 서명
export async function vapidHeader(endpoint, vapid){
  const aud = new URL(endpoint).origin;
  const enc = o => b64u.enc(te.encode(JSON.stringify(o)));
  const unsigned = `${enc({typ: 'JWT', alg: 'ES256'})}.${enc({aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: vapid.subject})}`;
  const key = await subtle().importKey('jwk', vapid.jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const sig = await subtle().sign({name: 'ECDSA', hash: 'SHA-256'}, key, te.encode(unsigned)); // 64바이트 r||s (JWT 형식 그대로)
  return `vapid t=${unsigned}.${b64u.enc(sig)}, k=${vapid.pub}`;
}

// 보내기 → {ok, status, gone(구독이 없어져 지워야 함)}
export async function sendPush(sub, payload, vapid, {ttl = 6 * 3600, urgency = 'high', topic} = {}){
  const body = await encrypt(JSON.stringify(payload), sub.keys);
  const headers = {'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: urgency,
    Authorization: await vapidHeader(sub.endpoint, vapid)};
  if (topic) headers.Topic = topic;
  const r = await fetch(sub.endpoint, {method: 'POST', headers, body});
  return {ok: r.ok, status: r.status, gone: r.status === 404 || r.status === 410};
}
export {pubJwk};
