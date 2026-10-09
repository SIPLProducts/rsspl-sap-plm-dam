import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const source = readFileSync('middleware/server.js', 'utf8');

// Execute the actual standalone server with controlled Express/Axios boundaries.
function loadServer(verbose?: string, extraEnv: Record<string, string> = {}) {
  const middleware: Array<(...args: any[]) => any> = [];
  const routes = new Map<string, (...args: any[]) => any>();
  const app = {
    use: (handler: (...args: any[]) => any) => middleware.push(handler),
    get: (path: string, handler: (...args: any[]) => any) => routes.set(`GET ${path}`, handler),
    post: (path: string, handler: (...args: any[]) => any) => routes.set(`POST ${path}`, handler),
  };
  const express = Object.assign(() => app, { json: () => (_req: unknown, _res: unknown, next: () => void) => next() });
  const axios = { request: vi.fn() };
  const logs: string[] = [];
  const logger = vi.fn((...args: unknown[]) => logs.push(args.join(' ')));
  let sequence = 0;
  const env = { PROXY_SECRET: 'test-shared-secret', ...extraEnv, ...(verbose === undefined ? {} : { VERBOSE: verbose }) };
  const module = { exports: {} as { formatCapturedBody: (body: unknown) => string } };
  const dependencies: Record<string, unknown> = {
    dotenv: { config: () => ({}) }, express, cors: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    axios, https: {}, crypto: { randomUUID: () => `request-${++sequence}` },
  };
  runInNewContext(source, {
    require: (name: string) => dependencies[name], module, process: { env },
    console: { log: logger }, Buffer, URL, Date,
  });

  async function proxy(body: Record<string, unknown>, secret = 'test-shared-secret') {
    const req: Record<string, any> = { path: '/proxy', body, get: (name: string) => name === 'x-proxy-secret' ? secret : undefined, socket: {} };
    const res = { statusCode: 200, result: undefined as any, status(code: number) { this.statusCode = code; return this; }, json(value: unknown) { this.result = value; return this; } };
    for (const handler of middleware.filter((handler) => handler.length < 4)) handler(req, res, () => {});
    const handler = routes.get('POST /proxy');
    if (!handler) throw new Error('Proxy route not registered');
    await handler(req, res);
    return res;
  }
  return { axios, logs, logger, proxy, format: module.exports.formatCapturedBody };
}

const url = 'http://sap.example/notification?sap-client=300';

describe('standalone middleware logging and route contract', () => {
  it('captures complete default-on GET payload and SAP data without changing them', async () => {
    const server = loadServer();
    const body = { QMNUM: '000000123456', ITEMS: Array.from({ length: 500 }, (_, i) => ({ POS: String(i), text: 'visible' })) };
    const data = JSON.stringify({ STATUS: 'TRUE', NOTIFICATION_NUMBER: '123456', ITEMS: body.ITEMS, API_KEY: 'response-private' });
    server.axios.request.mockResolvedValue({ status: 200, headers: { 'x-api-key': 'header-private', 'x-csrf-token': 'token-private' }, data });
    const response = await server.proxy({ url, method: 'GET', headers: { Authorization: 'Basic request-private' }, body, timeout: 12345 });
    expect(response.statusCode).toBe(200);
    expect(response.result.body).toBe(data);
    expect(response.result.headers['x-api-key']).toBe('header-private'); // Existing response contract retained.
    expect(server.axios.request).toHaveBeenCalledOnce();
    expect(server.axios.request.mock.calls[0][0]).toMatchObject({ url, method: 'GET', data: body, timeout: 12345, maxRedirects: 5, responseType: 'text' });
    const logs = server.logs.join('\n');
    expect(logs).toContain('[request-1] SAP REQUEST PAYLOAD BODY:');
    expect(logs).toContain('[request-1] SAP RESPONSE BODY:');
    expect(logs).toContain('"POS": "499"');
    expect(logs).toContain('"QMNUM": "000000123456"');
    expect(logs).not.toMatch(/response-private|header-private|token-private|request-private/);
  });

  it('keeps explicit opt-out concise and releases concurrent request identifiers', async () => {
    const server = loadServer('false');
    server.axios.request.mockResolvedValue({ status: 200, headers: {}, data: 'private-business-value' });
    await Promise.all([server.proxy({ url }), server.proxy({ url })]);
    expect(server.logs.join('\n')).not.toContain('private-business-value');
    expect(server.logs.join('\n')).not.toContain('BODY:');
    expect(server.logs.join('\n')).toContain('[request-1]');
    expect(server.logs.join('\n')).toContain('[request-2]');
    expect(server.axios.request.mock.calls.every(([config]) => config.data === undefined)).toBe(true);
  });

  it('captures CSRF and preserves session, write count, and payload', async () => {
    const server = loadServer('true');
    server.axios.request
      .mockResolvedValueOnce({ status: 200, headers: { 'x-csrf-token': 'csrf-private', 'set-cookie': ['sid=cookie-private; Path=/'] }, data: { message: 'handshake returned' } })
      .mockResolvedValueOnce({ status: 400, headers: {}, data: '<error>invalid notification</error>' });
    const body = { ACTION: 'CREATE', TASK: [{ TASK_SORT_NO: '0001' }] };
    const response = await server.proxy({ url, method: 'POST', body, headers: {}, timeout: 30000 });
    expect(response.result).toMatchObject({ status: 400, body: '<error>invalid notification</error>' });
    expect(server.axios.request).toHaveBeenCalledTimes(2);
    const [csrf, write] = server.axios.request.mock.calls.map(([config]) => config);
    expect(csrf).toMatchObject({ method: 'GET', headers: { 'X-CSRF-Token': 'Fetch' }, maxRedirects: 0 });
    expect(csrf.data).toBeUndefined();
    expect(write).toMatchObject({ method: 'POST', data: body, headers: { 'X-CSRF-Token': 'csrf-private', Cookie: 'sid=cookie-private', 'Content-Type': 'application/json' } });
    expect(server.logs.join('\n')).toContain('CSRF RESPONSE BODY:');
    expect(server.logs.join('\n')).toContain('invalid notification');
    expect(server.logs.join('\n')).not.toMatch(/csrf-private|cookie-private/);
  });

  it('retains existing continue-on-CSRF-timeout behavior and shows both outcomes', async () => {
    const server = loadServer();
    server.axios.request.mockRejectedValueOnce(Object.assign(new Error('timeout of 30000ms exceeded'), { code: 'ECONNABORTED' }))
      .mockResolvedValueOnce({ status: 200, headers: {}, data: '{"STATUS":"FALSE","MESSAGE":"Token required"}' });
    const response = await server.proxy({ url, method: 'PUT', body: { ACTION: 'COMPLETE', QMNUM: '000000123456' } });
    expect(response.result.status).toBe(200);
    expect(server.axios.request).toHaveBeenCalledTimes(2);
    expect(server.logs.join('\n')).toContain('CSRF ERROR');
    expect(server.logs.join('\n')).toContain('Token required');
  });

  it.each([['ECONNABORTED', 504], ['ECONNRESET', 502]])('captures %s without fabricating SAP data', async (code, status) => {
    const server = loadServer();
    server.axios.request.mockRejectedValue(Object.assign(new Error(`Could not reach ${url}&api_key=url-private`), { code }));
    const response = await server.proxy({ url });
    expect(response.result.status).toBe(status);
    expect(JSON.parse(response.result.body).code).toBe(code);
    const logs = server.logs.join('\n');
    expect(logs).toContain('SAP TRANSPORT ERROR BODY: [no body]');
    expect(logs).toContain('MIDDLEWARE RESPONSE (not a SAP response)');
    expect(logs).not.toContain('url-private');
  });

  it('captures attached SAP errors separately from the unchanged middleware envelope', async () => {
    const server = loadServer();
    server.axios.request.mockRejectedValue(Object.assign(new Error('connection failure'), { code: 'ECONNRESET', response: { status: 503, data: { message: 'SAP unavailable', password: 'attached-private' }, headers: {} } }));
    const response = await server.proxy({ url });
    expect(response.result.status).toBe(502);
    expect(server.logs.join('\n')).toContain('SAP unavailable');
    expect(server.logs.join('\n')).not.toContain('attached-private');
  });

  it.each([
    [{ url }, 'wrong', {}, 401],
    [{ url: 'file:///tmp/private' }, 'test-shared-secret', {}, 400],
    [{ url }, 'test-shared-secret', { ALLOWED_TARGET_HOSTS: 'other.example' }, 403],
    [{ url }, 'test-shared-secret', { PROXY_SECRET: '' }, 500],
  ])('logs middleware rejection without contacting SAP', async (body, secret, env, status) => {
    const server = loadServer(undefined, env);
    const response = await server.proxy(body, secret);
    expect(response.statusCode).toBe(status);
    expect(server.axios.request).not.toHaveBeenCalled();
    expect(server.logs.join('\n')).toContain('MIDDLEWARE RESPONSE (not a SAP response)');
  });

  it('redacts JSON, buffers, XML, plain text and URL credentials; preserves scalar types and repeated rows', () => {
    const server = loadServer();
    const shared = { task: '0001', number: '123456', flag: 'true', blank: '' };
    expect(JSON.parse(server.format({ rows: [shared, shared], API_KEY: 'private-key', nested: { password: 'private-password' } }))).toEqual({ rows: [shared, shared], API_KEY: '***redacted***', nested: { password: '***redacted***' } });
    const text = '<password>xml-private</password>\nAuthorization: Bearer auth-private\napi_key="text-private"\nhttp://user:url-private@sap.example/path?token=query-private&sap-client=300';
    const captured = server.format(Buffer.from(text));
    expect(captured).not.toMatch(/xml-private|auth-private|text-private|url-private|query-private/);
    expect(captured).toContain('sap-client=300');
    expect(server.format(null)).toBe('null');
    expect(server.format('')).toBe('');
    expect(server.format(undefined)).toBe('[no body]');
  });

  it('does not interrupt SAP forwarding when console logging throws', async () => {
    const server = loadServer();
    server.logger.mockImplementation(() => { throw new Error('log unavailable'); });
    server.axios.request.mockResolvedValue({ status: 200, headers: {}, data: 'unchanged' });
    const response = await server.proxy({ url });
    expect(response.result.body).toBe('unchanged');
    expect(server.axios.request).toHaveBeenCalledOnce();
  });
});