import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const output = path.join(here, 'functions');
const pins = JSON.parse(await readFile(path.join(here, 'package.json'), 'utf8')).dependencies;
const resolver = {
  name: 'pinned-deno-imports',
  setup(builder) {
    builder.onResolve({ filter: /^npm:/ }, ({ path: specifier }) => {
      const supported = {
        'npm:@supabase/supabase-js@2': '@supabase/supabase-js',
        'npm:@supabase/supabase-js@2/cors': '@supabase/supabase-js/cors',
        'npm:zod@3': 'zod',
      };
      const target = supported[specifier];
      if (!target) throw new Error(`Unpinned dependency: ${specifier}`);
      return { path: require.resolve(target) };
    });
    builder.onResolve({ filter: /^https:\/\/deno.land\/std@0.168.0\/http\/server.ts$/ }, () => ({ path: 'std-server', namespace: 'native-serve' }));
    builder.onLoad({ filter: /.*/, namespace: 'native-serve' }, () => ({
      // This function uses only serve(handler); preserve its default port and returned completion promise.
      contents: 'export function serve(handler) { return Deno.serve({ port: 8000 }, handler).finished; }',
      loader: 'js',
    }));
    builder.onResolve({ filter: /^(https?:|jsr:)/ }, ({ path: specifier }) => {
      throw new Error(`Unbundled remote dependency: ${specifier}`);
    });
  },
};
const manifest = { dependencies: pins, files: {} };
async function bundle(name, options, source) {
  const directory = path.join(output, name);
  await mkdir(directory, { recursive: true });
  const result = await build({
    ...options, bundle: true, write: false, format: 'esm', platform: 'neutral',
    conditions: ['deno', 'browser', 'import', 'default'], mainFields: ['module', 'main'],
    target: 'es2022', plugins: [resolver], metafile: true, legalComments: 'inline',
    banner: { js: '// @ts-nocheck\n// Generated JavaScript bundle; rebuild with deploy/qas-offline/bundle.mjs.' },
  });
  for (const value of Object.values(result.metafile.outputs)) {
    if (value.imports.length) throw new Error(`External imports remain in ${name}`);
  }
  const artifact = result.outputFiles[0];
  if (!artifact) throw new Error(`No bundle for ${name}`);
  const filename = name === '_vendor' ? 'jose.js' : 'index.ts';
  await writeFile(path.join(directory, filename), artifact.contents);
  manifest.files[`${name}/${filename}`] = {
    sha256: createHash('sha256').update(artifact.contents).digest('hex'),
    sourceSha256: source ? createHash('sha256').update(source).digest('hex') : undefined,
  };
}
await bundle('_vendor', { stdin: { contents: 'export * from "jose";', resolveDir: here, sourcefile: 'jose-entry.js' } });
for (const name of ['sap-login', 'demo-admin-session', 'sharvi-ai']) {
  const entry = path.join(root, 'supabase/functions', name, 'index.ts');
  await bundle(name, { entryPoints: [entry] }, await readFile(entry));
}
await writeFile(path.join(here, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log('Built four self-contained QAS artifacts; no external module imports remain.');