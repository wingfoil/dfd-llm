import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function temporaryDirectory(t) {
  const directory = mkdtempSync(join(tmpdir(), 'dfd-llm-project-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function npm(cwd, cache, ...args) {
  const env = { ...process.env, npm_config_cache: cache };
  // Let nested Node test runs start with their own test context.
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: 'utf8',
    env,
  });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, output: result.stdout + result.stderr };
}

test('preserves the skeleton package fields and maintainer scripts', () => {
  assert.equal(manifest.name, 'dfd-llm');
  assert.equal(manifest.private, true);
  assert.equal(manifest.type, 'module');
  assert.equal(manifest.license, 'Elastic-2.0');
  assert.equal(manifest.engines.node, '>=22.12.0');
  assert.equal(manifest.devDependencies.wingfoil, '0.3.2');
  assert.ok(manifest.scripts['test:runner']);
  assert.ok(manifest.scripts['test:checks']);
  assert.ok(existsSync(join(root, 'LICENSE')));
});

test('pins the specified dependencies in both the manifest and lockfile', () => {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const dependencies = { yaml: '2.9.1', ajv: '8.20.0' };
  const typescriptVersion = '7.0.2';

  assert.deepEqual(manifest.dependencies, dependencies);
  assert.equal(manifest.devDependencies.typescript, typescriptVersion);
  assert.deepEqual(lock.packages[''].dependencies, dependencies);
  assert.equal(lock.packages[''].devDependencies.typescript, typescriptVersion);
  for (const [name, version] of Object.entries({ ...dependencies, typescript: typescriptVersion })) {
    assert.equal(lock.packages[`node_modules/${name}`]?.version, version, name);
  }
});

test('pins Node.js 22 types as a development dependency', () => {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const version = manifest.devDependencies['@types/node'];

  assert.match(version ?? '', /^22\.\d+\.\d+$/);
  assert.equal(lock.packages[''].devDependencies['@types/node'], version);
  assert.equal(lock.packages['node_modules/@types/node']?.version, version);
});

test('declares the JavaScript and type entry points and publication files', () => {
  assert.match(manifest.types ?? '', /^(?:\.\/)?types\/index\.d\.ts$/, 'entry declaration path');
  const entry = manifest.exports?.['.'];
  assert.equal(entry?.types, `./${manifest.types.replace(/^\.\//, '')}`);
  assert.equal(entry?.default, './src/index.js');
  assert.deepEqual(Object.keys(entry), ['types', 'default']);
  assert.deepEqual([...manifest.files].sort(), ['LICENSE', 'README.md', 'schemas/', 'src/', 'types/']);
  assert.equal(manifest.scripts.prepack, 'npm run build:types');
  assert.equal(manifest.scripts['test:live'], undefined);
});

test('ignores installed modules and generated declarations', () => {
  const ignore = readFileSync(join(root, '.gitignore'), 'utf8');
  assert.match(ignore, /^\/?node_modules\/?$/m);
  assert.match(ignore, /^\/?types\/?$/m);
});

test('documents the library, licence and development commands', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.match(readme, /\b(?:LLM|language model)s?\b/i);
  assert.match(readme, /source.available/i);
  assert.match(readme, /Elastic License 2\.0/i);
  assert.doesNotMatch(readme, /\bopen.source\b/i);
  assert.match(readme, /\bnpm test\b/);
  assert.match(readme, /\bnpm run typecheck\b/);
  assert.match(readme, /\bnpm run build:types\b/);
});

test('packs the declared entry and licence without shipping tests', (t) => {
  const cache = temporaryDirectory(t);
  const pack = npm(root, cache, 'pack', '--dry-run', '--json');
  assert.equal(pack.status, 0, pack.output);
  const [packed] = JSON.parse(pack.stdout);
  assert.equal(packed.name, manifest.name);
  assert.equal(typeof manifest.types, 'string', 'package.json must name the entry declaration');
  const files = packed.files.map(({ path }) => path);
  assert.ok(files.includes(manifest.types.replace(/^\.\//, '')), 'entry declaration is missing');
  assert.ok(files.includes('src/index.js'), 'JavaScript entry is missing');
  assert.ok(files.includes('LICENSE'), 'licence is missing');
  assert.ok(files.includes('README.md'), 'README is missing');
  assert.ok(!files.some((path) => path.startsWith('test/')), 'test files are in the package');
});

test('builds declarations before both test suites and rejects a JavaScript type error', (t) => {
  const configPath = join(root, 'tsconfig.json');
  assert.ok(existsSync(configPath), 'the project must configure TypeScript');
  assert.ok(manifest.scripts.test, 'the project must define npm test');
  assert.ok(manifest.scripts.typecheck, 'the project must define npm run typecheck');
  assert.ok(manifest.scripts['build:types'], 'the project must define npm run build:types');

  // Use the real npm scripts and compiler settings with isolated source and test files.
  const fixture = temporaryDirectory(t);
  const cache = join(fixture, 'npm-cache');
  for (const folder of ['src', 'test/nested', 'scripts/nested']) {
    mkdirSync(join(fixture, folder), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(fixture, 'node_modules'), 'junction');
  copyFileSync(configPath, join(fixture, 'tsconfig.json'));
  const { test: testScript, typecheck, 'build:types': buildTypes } = manifest.scripts;
  writeFileSync(join(fixture, 'package.json'), JSON.stringify({
    type: 'module',
    scripts: { test: testScript, typecheck, 'build:types': buildTypes },
  }));

  const source = join(fixture, 'src', 'index.js');
  writeFileSync(source, '/** @type {number} */\nexport const sample = 1;\n');
  const declaration = manifest.types.replace(/^\.\//, '');
  writeFileSync(join(fixture, 'test/nested/smoke.test.js'), `
    import assert from 'node:assert/strict';
    import { readFileSync, writeFileSync } from 'node:fs';
    import { test } from 'node:test';
    test('fixture sees declarations during npm test', () => {
      assert.match(readFileSync(${JSON.stringify(declaration)}, 'utf8'), /sample/);
      writeFileSync('library-test-ran', '');
    });
  `);
  writeFileSync(join(fixture, 'scripts/nested/smoke.test.mjs'), `
    import { writeFileSync } from 'node:fs';
    import { test } from 'node:test';
    test('fixture includes the scripts test suite', () => {
      writeFileSync('scripts-test-ran', '');
    });
  `);

  const cleanTypecheck = npm(fixture, cache, 'run', 'typecheck');
  assert.equal(cleanTypecheck.status, 0, cleanTypecheck.output);
  assert.ok(!existsSync(join(fixture, 'types')), 'typecheck must not emit declarations');
  const cleanTest = npm(fixture, cache, 'test');
  assert.equal(cleanTest.status, 0, cleanTest.output);
  assert.ok(existsSync(join(fixture, 'library-test-ran')), 'npm test must run test/**/*.test.js');
  assert.ok(existsSync(join(fixture, 'scripts-test-ran')), 'npm test must run scripts/**/*.test.mjs');

  writeFileSync(source, '/** @type {number} */\nexport const sample = "wrong";\n');
  for (const args of [['run', 'typecheck'], ['test']]) {
    const invalid = npm(fixture, cache, ...args);
    assert.ok(invalid.status > 0, `npm ${args.join(' ')} must reject the type error\n${invalid.output}`);
    assert.match(invalid.output, /index\.js.*TS2322/);
  }
});
