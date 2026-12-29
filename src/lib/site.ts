/** 站点元信息与导航配置（迁移自 VuePress config.ts） */

export const SITE = {
  title: '北鸟南游的博客',
  description: '前端开发工程师,web前端技术博客,专注web前端学习与总结。',
  keywords: '前端开发工程师,web前端技术博客,专注web前端学习与总结。',
  author: '北鸟南游',
  authorLink: 'https://shenshuai89.github.io/',
  /** 站点 logo：使用仓库内 public 下的头像，随站点一起部署 */
  avatar: '/assets/images/avatar.jpg',
  /** 博客创建年份 */
  startYear: 2018,
  /** 百度统计 hm.js 的站点 ID */
  baiduTongjiId: '009ff1e3b6759ec88dff629149967382',
  /** Google AdSense client ID */
  adsenseClient: 'ca-pub-7102294115613821',
};

export interface NavItem {
  text: string;
  link: string;
  children?: { text: string; link: string }[];
}

export const NAV: NavItem[] = [
  { text: '首页', link: '/' },
  {
    text: '前端技术',
    link: '/front/',
    children: [
      { text: 'JavaScript', link: '/front/javascript/js/' },
      { text: 'Vue', link: '/front/javascript/vue/' },
      { text: 'React', link: '/front/javascript/react/' },
      { text: 'Node', link: '/front/javascript/node/' },
      { text: 'Next.js', link: '/front/javascript/nextjs/' },
      { text: 'HTML', link: '/front/interface/html/' },
      { text: 'CSS', link: '/front/interface/css/' },
    ],
  },
  {
    text: '其它技术',
    link: '/other/',
    children: [
      { text: 'AI', link: '/other/AI/' },
      { text: '计算机基础', link: '/other/computer/' },
      { text: '后端语言', link: '/other/backend/' },
      { text: 'Linux', link: '/other/linux/' },
      { text: 'MySQL', link: '/other/mysql/' },
      { text: '工具类', link: '/other/tool/' },
    ],
  },
  {
    text: '专题小册',
    link: '/theme/',
    children: [
      { text: '面试相关', link: '/theme/interview/' },
      { text: '图形学入门', link: '/theme/graphics/' },
      { text: '入门算法', link: '/theme/algorithm/' },
      { text: '极客专栏', link: '/theme/geektime/' },
      { text: '慕课专栏', link: '/theme/mooc/' },
    ],
  },
  {
    text: '资源分享',
    link: '/share/',
    children: [
      { text: '电影资源', link: '/share/movie/' },
      { text: '儿童动漫', link: '/share/children/' },
      { text: '英文', link: '/share/english/' },
      { text: '棋牌益智', link: '/share/chess/' },
      { text: '两性知识', link: '/share/gender/' },
      { text: '健康知识分享', link: '/share/healthy/' },
    ],
  },
  { text: '关于我', link: '/about/' },
  { text: '归档', link: '/archives/' },
];

export const SOCIAL = [
  { title: '掘金', link: 'https://juejin.cn/user/1662117314561255/posts' },
  { title: 'GitHub', link: 'https://github.com/shenshuai89' },
  { title: '语雀', link: 'https://www.yuque.com/shenshuai89/front' },
];

/** 目录名 → 展示名（侧边栏、面包屑用） */
export const DIR_LABELS: Record<string, string> = {
  front: '前端技术',
  javascript: 'JavaScript',
  js: '原生 JS',
  vue: 'Vue',
  react: 'React',
  node: 'Node',
  nextjs: 'Next.js',
  other: '其它技术',
  interface: '界面基础',
  html: 'HTML',
  css: 'CSS',
  AI: 'AI',
  computer: '计算机基础',
  backend: '后端语言',
  linux: 'Linux',
  mysql: 'MySQL',
  tool: '工具类',
  theme: '专题小册',
  interview: '面试相关',
  graphics: '图形学入门',
  algorithm: '入门算法',
  geektime: '极客专栏',
  mooc: '慕课专栏',
  share: '资源分享',
  movie: '电影资源',
  children: '儿童动漫',
  english: '英文',
  chess: '棋牌益智',
  gender: '两性知识',
  healthy: '健康知识',
  about: '关于我',
  'agent-skills': 'Agent Skills 入门到精通',
  agent: 'Agent 设计模式之美',
  agi: 'AGI 产品经理全栈进化指南',
  'ai-agent': 'AI Agent 系统设计面试现场',
  'claude-code': 'Claude Code 企业级全链路开发实战',
  'claude-code-2': 'Claude Code 工程化实战',
  'codex-llm': 'Codex 与 LLM 量化交易实战课',
  'harness-agent': 'Harness Agent 脚手架实战课',
  'hermes-agent': 'Hermes Agent 系统设计与工程落地',
  'ai-agent-2': '上下文治理：AI Agent 系统设计',
  '0-agent-harness': '从 0 开始构建 Agent Harness',
};
