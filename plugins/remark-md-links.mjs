/**
 * remark 插件：把 md 内容里指向其它 md 的相对链接（./xxx.md、../xxx.md）
 * 重写为目标文章的 permalink 地址（/pages/<hash>/）。
 *
 * 背景：VuePress 会自动做这个重写，Astro 不会；不处理的话站内链接全部 404。
 */
import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';

const DOCS_DIR = path.resolve(process.cwd(), 'docs');
const IGNORE_DIRS = new Set(['.vuepress', 'node_modules', '@pages']);

let permalinkByAbsPath = null;

function buildPermalinkMap() {
  const map = new Map();
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith('.') || IGNORE_DIRS.has(name)) continue;
      const abs = path.join(dir, name);
      const stat = fs.statSync(abs);
      if (stat.isDirectory()) {
        walk(abs);
      } else if (name.endsWith('.md')) {
        const head = fs.readFileSync(abs, 'utf8').slice(0, 3000);
        const m = head.match(/^permalink:\s*(\S+)\s*$/m);
        if (m) {
          let p = m[1];
          if (!p.endsWith('/')) p += '/';
          // macOS 文件名可能是 NFD，统一成 NFC 再做 key，避免 Map 匹配失败
          map.set(abs.normalize('NFC'), p);
        }
      }
    }
  };
  walk(DOCS_DIR);
  return map;
}

export function remarkMdLinks() {
  return (tree, file) => {
    if (!permalinkByAbsPath) permalinkByAbsPath = buildPermalinkMap();

    const filePath = file.path || file.history?.[file.history.length - 1];
    if (!filePath) return;
    const dir = path.dirname(filePath);

    visit(tree, 'link', (node) => {
      const url = node.url ?? '';
      // 跳过外链、锚点、绝对路径、协议地址
      if (!url || /^[a-z]+:\/\//i.test(url) || url.startsWith('/') || url.startsWith('#')) return;

      const anchorMatch = url.match(/(#.*)$/);
      const anchor = anchorMatch ? anchorMatch[1] : '';
      const raw = url.slice(0, url.length - anchor.length);
      if (!raw.endsWith('.md')) return;

      // 部分老文章里的链接本身是 URL 编码过的（./%E4%BD%A0....md），先解码再匹配
      let decoded = raw;
      try {
        decoded = decodeURIComponent(raw);
      } catch {}

      const abs = path.resolve(dir, decoded).normalize('NFC');
      const target = permalinkByAbsPath.get(abs);
      if (target) node.url = target + anchor;
    });
  };
}
