/**
 * 构建：把 src/ 变成可发布的 dist/，并生成带指纹的产物清单。
 *
 * 原型阶段「构建」看起来只是拷贝，但它保证了同一件事：
 * 部署上去的东西，一定是从当前提交的源码生成的、可追溯的一份快照。
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');

async function walk(dir, out) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

function gitCommit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(SRC, OUT, { recursive: true });

const files = await walk(OUT, []);
const manifest = [];

for (const file of files) {
  const buffer = await readFile(file);
  manifest.push({
    path: path.relative(OUT, file).split(path.sep).join('/'),
    bytes: buffer.length,
    hash: createHash('sha256').update(buffer).digest('hex').slice(0, 10),
  });
}

const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
const build = {
  name: pkg.name,
  version: pkg.version,
  commit: gitCommit(),
  builtAt: new Date().toISOString(),
  files: manifest,
};

await writeFile(path.join(OUT, 'build.json'), `${JSON.stringify(build, null, 2)}\n`);

const htmlPath = path.join(OUT, 'index.html');
const html = await readFile(htmlPath, 'utf8');
await writeFile(
  htmlPath,
  html.replace(
    '</head>',
    `  <meta name="build" content="${build.version}@${build.commit}" />\n  </head>`,
  ),
);

const totalBytes = manifest.reduce((acc, f) => acc + f.bytes, 0);

console.log(`构建完成 · ${build.version}@${build.commit}`);
console.log(`  dist/  ${manifest.length} 个文件，共 ${(totalBytes / 1024).toFixed(1)} KB`);
for (const file of manifest) {
  console.log(`  ${String(file.bytes).padStart(7)} B  ${file.path}`);
}
