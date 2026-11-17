import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const zodRoot = dirname(require.resolve('zod/package.json'));
const bundledClient = readFileSync('dist/client.js', 'utf8');
assert(
  bundledClient.includes(readFileSync(join(zodRoot, 'LICENSE'), 'utf8').trim()),
  'Browser bundle must carry the full Zod copyright and license',
);
const [pack] = JSON.parse(
  execFileSync(
    process.env.npm_execpath ? process.execPath : 'npm',
    [
      ...(process.env.npm_execpath ? [process.env.npm_execpath] : []),
      'pack',
      '--dry-run',
      '--ignore-scripts',
      '--json',
    ],
    { encoding: 'utf8' },
  ),
);
const files = new Set(pack.files.map((file) => file.path));
const demoFiles = [
  'docs/assets/demos/debug-evidence.png',
  'docs/assets/demos/first-connection-enabled.png',
  'docs/assets/demos/first-connection-form.png',
  'docs/assets/demos/first-connection-tested.png',
  'docs/assets/demos/first-connection.zh.gif',
  'docs/assets/demos/first-connection.zh.mp4',
  'docs/assets/demos/first-use-response.png',
  'docs/assets/demos/fulfillment-evidence.png',
  'docs/assets/demos/growth-evidence.png',
  'docs/assets/demos/plugin-install.png',
  'docs/assets/demos/plugin-installed.png',
  'docs/assets/demos/scenario-debug.zh.gif',
  'docs/assets/demos/scenario-debug.zh.mp4',
  'docs/assets/demos/scenario-fulfillment.zh.gif',
  'docs/assets/demos/scenario-fulfillment.zh.mp4',
  'docs/assets/demos/scenario-growth.zh.gif',
  'docs/assets/demos/scenario-growth.zh.mp4',
  'docs/examples/real-scenarios/README.md',
  'docs/examples/real-scenarios/expected.json',
  'docs/examples/real-scenarios/generate.py',
  'docs/examples/real-scenarios/queries.sql',
  'docs/examples/real-scenarios/seed.sql',
  'docs/examples/real-scenarios/verified-results.json',
];
for (const file of [
  ...demoFiles,
  'dist/index.js',
  'dist/index.d.ts',
  'dist/client.js',
  'dist/mcp.js',
  'dist/query.js',
  ...[
    'ports',
    'runtime',
    'bridge',
    'limits',
    'errors',
    'json-input',
    'policy',
    'inspect',
    'metadata-sql',
    'observability',
  ].map((name) => `dist/${name}.js`),
  'dist/adapters/index.js',
  'dist/engines.js',
  'dist/mongo.js',
  'dist/result.js',
  ...['mysql', 'postgresql', 'sqlserver', 'oracle', 'mongodb'].map(
    (engine) => `dist/adapters/${engine}.js`,
  ),
  'cordis.patch.yml',
  'README.md',
  'README.en.md',
  'locale/en.json',
  'locale/zh.json',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'docs/reference.md',
  'docs/examples/ecommerce/README.md',
  'docs/examples/ecommerce/seed.sql',
  'docs/examples/ecommerce/queries.sql',
  'docs/usage.md',
  'docs/compatibility.md',
  'docs/releasing.md',
  'docs/assets/connection-manager.jpg',
  'docs/assets/agent-analysis.jpg',
  'docs/assets/scenarios.zh.gif',
  'docs/assets/scenarios.en.gif',
  'docs/assets/scene-overview.zh.png',
  'docs/assets/scene-refunds.zh.png',
  'docs/assets/scene-schema.zh.png',
  'docs/assets/scene-overview.en.png',
  'docs/assets/scene-refunds.en.png',
  'docs/assets/scene-schema.en.png',
  'LICENSE',
  'CHANGELOG.md',
  'package.json',
])
  assert(files.has(file), `Missing package file: ${file}`);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
function checkExport(value) {
  if (typeof value === 'string')
    assert(files.has(value.replace(/^\.\//, '')), `Missing export: ${value}`);
  else for (const nested of Object.values(value)) checkExport(nested);
}
checkExport(pkg.exports);
for (const language of ['en', 'zh']) {
  const detail = JSON.parse(readFileSync(`locale/${language}.json`, 'utf8')).meta.detail;
  assert(files.has(detail), `Missing ${language} detail document: ${detail}`);
}
assert(files.has(pkg.dsh.bundle.patch.replace(/^\.\//, '')), 'Missing bundle patch');
// The supported DSH detail renderer caps each local image at 5 MiB by default.
for (const file of files) {
  if (file.startsWith('docs/assets/'))
    assert(readFileSync(file).byteLength < 5 * 1024 * 1024, `Detail image too large: ${file}`);
}
for (const file of files)
  assert(
    (demoFiles.includes(file) ||
      /^(dist\/.*\.(js|d\.ts)|docs\/(usage|reference|compatibility|releasing)\.md|docs\/assets\/((connection-manager|agent-analysis)\.jpg|scenarios\.(zh|en)\.gif|scene-(overview|refunds|schema)\.(zh|en)\.png)|docs\/examples\/ecommerce\/(README\.md|seed\.sql|queries\.sql)|locale\/(en|zh)\.json|SECURITY\.md|package\.json|README(?:\.en)?\.md|CONTRIBUTING\.md|CHANGELOG\.md|LICENSE|cordis\.patch\.yml)$/.test(
        file,
      )) &&
      !/(^|\/)(node_modules|test-results|\.env|connections|credentials)(\/|\.|$)/.test(file),
    `Private/test file packed: ${file}`,
  );
console.log(`Package verified: ${files.size} files, ${pack.size} bytes compressed.`);
