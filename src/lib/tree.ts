/**
 * docs/ 目录树扫描：在构建期（Node 环境）直接读文件系统，
 * 提取每篇 md 的 title / date / permalink，构建目录导航数据。
 * 文章真实 URL 一律以 frontmatter 里的 permalink（/pages/<hash>/）为准。
 */
import fs from 'node:fs';
import path from 'node:path';
import dayjs from 'dayjs';
import { DIR_LABELS } from './site';

const DOCS_ROOT = path.resolve(process.cwd(), 'docs');
/** vdoing 内部目录 / 非内容目录 */
const SKIP_DIRS = new Set(['.vuepress', '@pages', 'node_modules', 'buildHtml']);

export interface PageMeta {
  /** 相对 docs/ 的路径，如 front/javascript/js/xxx.md */
  relPath: string;
  /** 所在目录的相对路径，如 front/javascript/js */
  dir: string;
  title: string;
  permalink: string;
  /** frontmatter 里的原始日期字符串 */
  date: string | null;
}

export interface DirNode {
  name: string;
  relPath: string;
  label: string;
  /** 目录下的文章（不含 index.md） */
  pages: PageMeta[];
  /** 目录的 index.md（作为栏目简介渲染） */
  indexPage: PageMeta | null;
  children: DirNode[];
  /** 递归的 md 数量 */
  count: number;
}

/** 只解析 frontmatter 顶层标量字段，够用且稳 */
function parseHead(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return out;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv && kv[2] !== '') out[kv[1]] = kv[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

function toPage(abs: string, relPath: string): PageMeta {
  const head = parseHead(fs.readFileSync(abs, 'utf8').slice(0, 4000));
  const dir = relPath.includes('/') ? relPath.slice(0, relPath.lastIndexOf('/')) : '';
  let permalink = head.permalink ?? '';
  if (permalink && !permalink.endsWith('/')) permalink += '/';
  return {
    relPath,
    dir,
    title: head.title || path.basename(relPath, '.md'),
    permalink,
    date: head.date ?? null,
  };
}

function scanDir(abs: string, rel: string): DirNode {
  const node: DirNode = {
    name: rel ? path.posix.basename(rel) : '',
    relPath: rel,
    label: rel ? (DIR_LABELS[path.posix.basename(rel)] ?? path.posix.basename(rel)) : '首页',
    pages: [],
    indexPage: null,
    children: [],
    count: 0,
  };
  for (const name of fs.readdirSync(abs)) {
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
    const childAbs = path.join(abs, name);
    const childRel = rel ? `${rel}/${name}` : name;
    const stat = fs.statSync(childAbs);
    if (stat.isDirectory()) {
      const child = scanDir(childAbs, childRel);
      // 没有内容的目录不生成页面
      if (child.count > 0) node.children.push(child);
    } else if (name === 'index.md') {
      node.indexPage = toPage(childAbs, childRel);
    } else if (name.endsWith('.md')) {
      node.pages.push(toPage(childAbs, childRel));
    }
  }
  node.pages.sort(byDateDesc);
  node.children.sort((a, b) => a.label.localeCompare(b.label, 'zh'));
  node.count =
    node.pages.length + (node.indexPage ? 1 : 0) + node.children.reduce((s, c) => s + c.count, 0);
  return node;
}

function byDateDesc(a: PageMeta, b: PageMeta): number {
  if (a.date && b.date) return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  if (a.date) return -1;
  if (b.date) return 1;
  return a.relPath.localeCompare(b.relPath, 'zh');
}

let cachedRoot: DirNode | null = null;

/** docs/ 目录树（根节点 relPath 为 ''，根 index.md 是首页、不算文章） */
export function getRoot(): DirNode {
  if (!cachedRoot) {
    cachedRoot = scanDir(DOCS_ROOT, '');
    cachedRoot.indexPage = null;
    cachedRoot.count =
      cachedRoot.pages.length + cachedRoot.children.reduce((s, c) => s + c.count, 0);
  }
  return cachedRoot;
}

/** 按 'front/javascript/js' 这样的相对路径找目录节点 */
export function findDir(relPath: string): DirNode | null {
  if (!relPath) return getRoot();
  let node = getRoot();
  for (const seg of relPath.split('/')) {
    node = node.children.find((c) => c.name === seg);
    if (!node) return null;
  }
  return node;
}

function collectPages(node: DirNode, out: PageMeta[]): void {
  if (node.indexPage) out.push(node.indexPage);
  out.push(...node.pages);
  for (const c of node.children) collectPages(c, out);
}

/** 全站文章（按日期倒序） */
export function getAllPages(): PageMeta[] {
  const out: PageMeta[] = [];
  collectPages(getRoot(), out);
  return out.sort(byDateDesc);
}

/** 所有需要生成列表页的目录（relPath 非空且含内容） */
export function flattenDirs(): DirNode[] {
  const out: DirNode[] = [];
  const walk = (node: DirNode) => {
    for (const c of node.children) {
      out.push(c);
      walk(c);
    }
  };
  walk(getRoot());
  return out;
}

/** 数一篇 md 里“整行只有一条链接”的清单条目数（目录 index.md 的课程清单就长这样），用于简介长清单分页 */
export function countLinkLines(relPath: string): number {
  const abs = path.join(DOCS_ROOT, relPath);
  let raw: string;
  try {
    raw = fs.readFileSync(abs, 'utf8');
  } catch {
    return 0;
  }
  let n = 0;
  for (const line of raw.split(/\r?\n/)) {
    if (/^\[[^\]]*\]\([^)]+\)$/.test(line.trim())) n++;
  }
  return n;
}

export interface Crumb {
  text: string;
  href: string | null;
}

/** 面包屑：首页 / 前端技术 / JavaScript */
export function breadcrumbs(dirRelPath: string): Crumb[] {
  const crumbs: Crumb[] = [{ text: '首页', href: '/' }];
  if (!dirRelPath) return crumbs;
  const segs = dirRelPath.split('/');
  let acc = '';
  for (const seg of segs) {
    acc = acc ? `${acc}/${seg}` : seg;
    crumbs.push({ text: DIR_LABELS[seg] ?? seg, href: `/${acc}/` });
  }
  return crumbs;
}

export interface FormattedDate {
  iso: string;
  zh: string;
}

export function formatDate(raw: string | null | undefined): FormattedDate | null {
  if (!raw) return null;
  const d = dayjs(raw);
  if (!d.isValid()) return null;
  return { iso: d.format('YYYY-MM-DD'), zh: `${d.year()} 年 ${d.month() + 1} 月 ${d.date()} 日` };
}
