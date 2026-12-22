import { SignJWT, jwtVerify, generateKeyPair, exportJWK, createLocalJWKSet } from './functions/_vendor/jose.js';

function assert(value, message) { if (!value) throw new Error(message); }
async function rejects(action) {
  try { await action(); } catch { return; }
  throw new Error('Expected rejection');
}
const secret = new TextEncoder().encode('local-test-only-not-a-real-key-32bytes');
const token = (claims = {}) => new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).sign(secret);
Deno.test('offline bundled JWT verifies valid HS256', async () => {
  const result = await jwtVerify(await token({ sub: 'local-test', exp: Math.floor(Date.now() / 1000) + 60 }), secret, { algorithms: ['HS256'] });
  assert(result.payload.sub === 'local-test', 'Subject lost');
});
Deno.test('offline bundled JWT rejects expired tokens', async () => {
  await rejects(async () => jwtVerify(await token({ exp: 1 }), secret));
});
Deno.test('offline bundled JWT rejects not-yet-valid tokens', async () => {
  await rejects(async () => jwtVerify(await token({ nbf: Math.floor(Date.now() / 1000) + 3600 }), secret));
});
Deno.test('offline bundled JWT rejects wrong signatures', async () => {
  await rejects(async () => jwtVerify(await token(), new TextEncoder().encode('wrong-test-secret')));
});
Deno.test('offline bundled JWT rejects unsigned tokens', async () => {
  await rejects(() => jwtVerify('eyJhbGciOiJub25lIn0.e30.', secret));
});
for (const alg of ['ES256', 'RS256']) {
  Deno.test(`offline bundled JWT verifies ${alg} with local JWKS`, async () => {
    const { publicKey, privateKey } = await generateKeyPair(alg);
    const jwk = await exportJWK(publicKey);
    const signed = await new SignJWT({ sub: 'local-test' }).setProtectedHeader({ alg, kid: 'local-key' }).setExpirationTime('1m').sign(privateKey);
    const result = await jwtVerify(signed, createLocalJWKSet({ keys: [{ ...jwk, alg, kid: 'local-key' }] }));
    assert(result.payload.sub === 'local-test', 'Asymmetric verification failed');
  });
}

let handler;
const originalServe = Deno.serve;
Deno.serve = (callback) => { handler = callback; return { finished: Promise.resolve() }; };
await import('./functions/sap-login/index.ts');
Deno.serve = originalServe;
assert(typeof handler === 'function', 'Login handler not registered');
const request = (body) => new Request('http://localhost/sap-login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
Deno.test('offline login retains CORS preflight without contacting services', async () => {
  const response = await handler(new Request('http://localhost/sap-login', { method: 'OPTIONS' }));
  assert(response.status === 200 && response.headers.get('Access-Control-Allow-Origin') === '*', 'CORS lost');
});
for (const body of [{ user: '', password: 'valid' }, { user: 'a'.repeat(41), password: 'valid' }, { user: 'valid', password: '' }, { user: 'valid', password: 'a'.repeat(101) }]) {
  Deno.test(`offline login rejects invalid input lengths ${body.user.length}/${body.password.length}`, async () => {
    const response = await handler(request(body));
    assert(response.status === 400, 'Validation changed');
  });
}
// SAP confirmed /pr/login/login: it wins over a saved /dam row, which is used only when it is the sole login row.
for (const [saved, endpoint] of [[['/dam/login/login?sap-client=300', '/pr/login/login?sap-client=300'], '/pr/login/login?sap-client=300'], [['/pr/login/login'], '/pr/login/login'], [['/dam/login/login'], '/dam/login/login']]) {
Deno.test(`offline login with saved ${saved.join(' + ')} forwards exact ${endpoint} then returns active user`, async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const address = new URL(String(url));
    calls.push({ url: address, options });
    const json = (value) => Response.json(value);
    if (address.origin === 'http://qas-test.invalid' && address.pathname === '/rest/v1/sap_api_configs') return json(saved.map(endpoint_path => ({
      status: 'Active', method: 'POST', endpoint_path, body_template: '{"LOGIN":{}}',
      auth_type: 'Basic Auth', timeout: '30000',
    })));
    if (address.origin === 'http://qas-test.invalid' && address.pathname === '/rest/v1/sap_systems') return json([{
      is_active: true, base_url: 'http://sap-test.invalid', username: 'test-only', password: 'test-only',
    }]);
    if (address.origin === 'http://qas-test.invalid' && address.pathname === '/rest/v1/sap_middleware_settings') return json([{
      middleware_url: 'http://middleware-test.invalid', proxy_secret: 'test-only',
    }]);
    if (address.href === 'http://middleware-test.invalid/proxy') return json({ status: 200, body: JSON.stringify({ USER: 'LOCALTEST', STATUS: 'ACTIVE', PLANTS: [] }) });
    throw new Error('Unexpected outbound request');
  };
  try {
    const response = await handler(request({ user: ' localtest ', password: 'test-only' }));
    assert(response.status === 200, 'Login failed');
    const result = await response.json();
    assert(JSON.parse(result.body).STATUS === 'ACTIVE', 'Active SAP reply lost');
    const writes = calls.filter(({ options }) => options?.method === 'POST');
    assert(writes.length === 1, 'Login replayed');
    const sent = JSON.parse(writes[0].options.body);
    assert(JSON.stringify(sent.body) === JSON.stringify({ LOGIN: { USER: 'LOCALTEST', PASSWORD: 'test-only' } }), 'Login payload changed');
    assert(sent.method === 'POST' && sent.url === `http://sap-test.invalid${endpoint}`, 'SAP routing changed');
    assert(writes[0].options.headers['x-proxy-secret'] === 'test-only', 'Proxy authentication lost');
    assert(calls.length === 4, 'Unexpected service calls');
  } finally { globalThis.fetch = originalFetch; }
});
}
for (const name of ['demo-admin-session', 'sharvi-ai']) {
  Deno.test(`${name} bootstraps offline with its existing CORS preflight`, async () => {
    let callback;
    const serve = Deno.serve;
    Deno.serve = (first, second) => { callback = second ?? first; return { finished: Promise.resolve() }; };
    try { await import(`./functions/${name}/index.ts`); }
    finally { Deno.serve = serve; }
    assert(typeof callback === 'function', 'Handler did not register');
    const response = await callback(new Request(`http://localhost/${name}`, { method: 'OPTIONS' }));
    assert(response.status === 200 && response.headers.get('Access-Control-Allow-Origin') === '*', 'Worker CORS changed');
  });
}