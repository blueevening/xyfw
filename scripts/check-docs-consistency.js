#!/usr/bin/env node
/**
 * xyfw GitHub Pages 产物一致性校验（零依赖，Node >= 16）
 *
 * 作用：校验仓库根 docs/ 下被 GitHub Pages 发布的入口 HTML
 *      （docs/index.html 主站、docs/showcase/index.html 展示站）
 *      中引用的本地静态资源（js/css/manifest/图片等）在磁盘上真实存在，
 *      防止“前端已重新 build 并同步 docs，但 index.html 引用的 hash 资源缺失”
 *      或“手工删改 docs 后留下死链”。
 *
 * 运行：
 *   node scripts/check-docs-consistency.js
 *
 * 说明：
 *  - http(s)://、data:、mailto:、tel:、javascript: 与纯页内锚点(#...) 不校验；
 *  - GitHub Pages 子路径绝对引用 /xyfw/... 会映射回 docs/ 目录校验；
 *  - hash 路由（如 /xyfw/#/login）去掉 hash 后为空，按路由引用跳过；
 *  - 仅做文件存在性校验，不校验资源内容与 hash 一致性（hash 由构建保证）。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const ENTRIES = ['index.html', path.join('showcase', 'index.html')];

const SKIP_PREFIXES = ['http://', 'https://', 'data:', 'mailto:', 'tel:', 'javascript:'];

function extractRefs(html) {
  const refs = [];
  const re = /(?:src|href)\s*=\s*"([^"]+)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    refs.push(m[1]);
  }
  return refs;
}

function resolveRef(htmlFile, ref) {
  if (ref.startsWith('#')) return { skip: true };
  const lower = ref.toLowerCase();
  if (SKIP_PREFIXES.some((p) => lower.startsWith(p))) return { skip: true };

  const isAbsolute = ref.startsWith('/');
  let rel = ref;
  if (isAbsolute) {
    // GitHub Pages 项目站点子路径：/xyfw/xxx -> docs/xxx；其它根绝对路径同样映射到 docs/
    if (rel.startsWith('/xyfw/')) {
      rel = rel.slice('/xyfw/'.length);
    } else {
      rel = rel.slice(1);
    }
  }

  // 去掉 query 与 hash（静态文件路径不含这些；hash 路由会在此被清空）
  rel = rel.split('#')[0].split('?')[0];
  if (!rel) return { skip: true };

  // 绝对路径相对 docs 根；相对路径相对当前 HTML 所在目录
  const baseDir = isAbsolute ? DOCS : path.dirname(htmlFile);
  const target = path.normalize(path.join(baseDir, rel));

  // 安全边界：解析结果必须仍在 docs/ 内
  if (target !== DOCS && !target.startsWith(DOCS + path.sep)) {
    return { missing: ref, reason: '解析路径越出 docs 目录' };
  }
  return { target };
}

let failures = 0;
let checked = 0;

for (const entry of ENTRIES) {
  const htmlFile = path.join(DOCS, entry);
  if (!fs.existsSync(htmlFile)) {
    failures += 1;
    console.error(`[缺失入口] docs/${entry}`);
    continue;
  }
  const html = fs.readFileSync(htmlFile, 'utf8');
  for (const ref of extractRefs(html)) {
    const r = resolveRef(htmlFile, ref);
    if (r.skip) continue;
    checked += 1;
    if (r.missing || !fs.existsSync(r.target)) {
      failures += 1;
      console.error(`[引用缺失] docs/${entry} -> ${ref}${r.reason ? '（' + r.reason + '）' : ''}`);
    }
  }
}

if (failures > 0) {
  console.error(`\ndocs 一致性校验失败：${failures} 个本地引用缺失（共检查 ${checked} 个本地引用）。`);
  process.exit(1);
}
console.log(`docs 一致性校验通过：${checked} 个本地引用全部存在。`);
