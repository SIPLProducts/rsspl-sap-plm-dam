import { SignJWT } from './functions/_vendor/jose.js';
function assert(value, message) { if (!value) throw new Error(message); }
const secret = new TextEncoder().encode('local-test-only-not-a-real-key-32bytes');
let router;
const dispatches = [];
const serve = Deno.serve;
Deno.serve = (_options, callback) => { router = callback; return { finished: Promise.resolve() }; };
Deno.stat = async (pathname) => {
  assert(pathname === '/home/deno/functions/sap-login', 'Unexpected worker path');
  return { isDirectory: true };
};
globalThis.EdgeRuntime = {
  applySupabaseTag() {},
  userWorkers: { create: async (options) => {
    dispatches.push(options);
    return { key: 'test-execution', fetch: async (request) => {
      assert(!request.headers.has('sb-api-key'), 'Internal gateway token leaked to function');
      return Response.json({ status: 200, body: '{"USER":"LOCALTEST","STATUS":"ACTIVE"}' });
    } };
  } },
};
await import(`file://${Deno.env.get('QAS_ROUTER_ROOT')}/main/index.ts`);
Deno.serve = serve;
assert(typeof router === 'function', 'Router did not bootstrap');
const req = (headers = {}) => new Request('http://localhost/sap-login', { method: 'POST', headers });
const jwt = (claims = {}) => new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).sign(secret);
Deno.test('QAS router bootstraps offline and rejects missing authorization before dispatch', async () => {
  const count = dispatches.length;
  const response = await router(req());
  assert(response.status === 401, 'Missing authorization accepted');
  assert(dispatches.length === count, 'Unauthenticated worker created');
});
Deno.test('QAS router rejects malformed tokens before dispatch', async () => {
  const count = dispatches.length;
  assert((await router(req({ Authorization: 'Bearer bad-token' }))).status === 401, 'Malformed token accepted');
  assert(dispatches.length === count, 'Invalid-token worker created');
});
Deno.test('QAS router rejects expired JWT before dispatch', async () => {
  const count = dispatches.length;
  assert((await router(req({ Authorization: `Bearer ${await jwt({ exp: 1 })}` }))).status === 401, 'Expired token accepted');
  assert(dispatches.length === count, 'Expired-token worker created');
});
Deno.test('QAS router accepts valid JWT and preserves isolated worker limits and context', async () => {
  const count = dispatches.length;
  const response = await router(req({ Authorization: `Bearer ${await jwt({ exp: Math.floor(Date.now() / 1000) + 60 })}` }));
  assert(response.status === 200 && dispatches.length === count + 1, 'Valid token not dispatched once');
  const options = dispatches[dispatches.length - 1];
  assert(options.servicePath === '/home/deno/functions/sap-login', 'Worker target changed');
  assert(options.memoryLimitMb === 256 && options.workerTimeoutMs === 400000, 'Worker limits changed');
  assert(options.importMapPath === '/home/deno/functions/deno.jsonc', 'Import map changed');
  assert(options.envVars.some(([key, value]) => key === 'SUPABASE_FUNCTION_SLUG' && value === 'sap-login'), 'Worker context lost');
  assert(response.headers.get('x-deno-execution-id') === 'test-execution', 'Execution identity lost');
});
Deno.test('QAS router preserves gateway compatibility token and strips it before function dispatch', async () => {
  const response = await router(req({ Authorization: 'Bearer sb_test_public_key', 'sb-api-key': await jwt({ exp: Math.floor(Date.now() / 1000) + 60 }) }));
  assert(response.status === 200, 'Gateway compatibility token rejected');
});