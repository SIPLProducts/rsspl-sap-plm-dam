// DAM application server: serves the built web app and the server-side SAP gateway on one port.
// Run one instance per environment (see server/README.md); Nginx proxies the site to it, like PR Hub's :3000.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSapGateway, sapGatewayMiddleware } from './sapGateway.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(here, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const PORT = Number(process.env.APP_PORT || 8090);
const HOST = process.env.APP_HOST || '127.0.0.1';
const STATIC_DIR = path.resolve(here, process.env.STATIC_DIR || '../dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

const gatewayHandler = sapGatewayMiddleware(createSapGateway(process.env));

const serveStatic = (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  let file = path.join(STATIC_DIR, urlPath);
  if (!file.startsWith(STATIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(STATIC_DIR, 'index.html');
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  fs.createReadStream(file).pipe(res);
};

http.createServer((req, res) => {
  if ((req.url || '').startsWith('/api/sap/')) return gatewayHandler(req, res);
  return serveStatic(req, res);
}).listen(PORT, HOST, () => {
  console.log(`DAM app server on http://${HOST}:${PORT} (static: ${STATIC_DIR})`);
  console.log(`SAP gateway: /api/sap/proxy, /api/sap/health -> saved Node.js Middleware URL (loopback only)`);
});
