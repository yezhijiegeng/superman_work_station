/**
 * 本地「静态检查」——CI 里的第一个门。
 * 零依赖：用 node --check 做语法校验，再跑几条本仓库自己的规矩。
 */

import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const TARGETS = ['src/js', 'scripts', 'test'];
const EXTENSIONS = new Set(['.js', '.mjs']);

const RULES = [
  { id: 'no-eval', test: /\beval\s*\(/, message: '禁止使用 eval()' },
  { id: 'no-new-function', test: /new\s+Function\s*\(/, message: '禁止使用 new Function()' },
  { id: 'no-debugger', test: /^\s*debugger\s*;?\s*$/m, message: '提交前删掉 debugger' },
];

// 检查器自己就写着这些规则的源码，扫自己必然误报，所以只做语法校验
const PATTERN_IGNORED = new Set(['scripts/lint.mjs']);

async function walk(dir, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

const files = [];
for (const target of TARGETS) {
  await walk(path.join(ROOT, target), files);
}

let errors = 0;
let warnings = 0;

for (const file of files) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');

  const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (check.status !== 0) {
    errors += 1;
    console.error(`✖ 语法错误  ${rel}`);
    console.error(String(check.stderr).trim());
    continue;
  }

  const source = await readFile(file, 'utf8');

  if (!PATTERN_IGNORED.has(rel)) {
    for (const rule of RULES) {
      if (rule.test.test(source)) {
        errors += 1;
        console.error(`✖ ${rel}  [${rule.id}] ${rule.message}`);
      }
    }
  }

  const consoleHits = source.match(/console\.log\(/g);
  if (consoleHits) {
    warnings += 1;
    console.warn(`△ ${rel}  有 ${consoleHits.length} 处 console.log，正式代码里换掉`);
  }

  if (!source.endsWith('\n')) {
    errors += 1;
    console.error(`✖ ${rel}  文件末尾缺少换行`);
  }
}

if (files.length === 0) {
  console.error('✖ 没有找到可检查的文件，检查 TARGETS 配置');
  process.exit(1);
}

console.log(`\n检查 ${files.length} 个文件：${errors} 个错误，${warnings} 个警告`);

if (errors > 0) process.exit(1);
