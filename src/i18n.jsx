import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

// 站点中英文切换
// 初始语言优先级：URL 参数 ?lang=en|zh > 用户手动选择（localStorage）> 浏览器语言
// 浏览器语言来自 navigator.languages（与请求头 Accept-Language 一致），
// 以 zh 开头判定为中文，其余一律显示英文。

const STORAGE_KEY = 'blog-lang';
export const LANGS = ['zh', 'en'];

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function detectLang() {
  const param = new URLSearchParams(window.location.search).get('lang');
  if (LANGS.includes(param)) return param;
  const saved = readStored();
  if (LANGS.includes(saved)) return saved;
  const list = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  // 按用户偏好顺序找第一个中文或英文，都没有时默认英文
  for (const l of list) {
    const code = (l || '').toLowerCase();
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export const DICT = {
  zh: {
    htmlLang: 'zh-CN',
    siteDescription: '架构更好的世界',
    'nav.home': '首页',
    'nav.archive': '归档',
    'nav.about': '关于',
    'title.home': '首页',
    'title.archive': '归档',
    'title.about': '关于',
    'lang.switch': 'EN',
    'lang.switchLabel': 'Switch to English',
    'theme.toggle': '切换主题',
    'backToTop': '回到顶部',
    'home.empty': '还没有文章，快去 src/posts 目录写一篇吧',
    'archive.empty': '还没有文章',
    'post.pinned': '置顶',
    'post.notFound': '文章不存在',
    'post.notFoundSub': '这篇文章可能还没写，或者链接有误',
    'post.backHome': '返回首页',
    'post.words': (n) => `约 ${n} 字`,
    'post.readTime': (n) => `${n} 分钟阅读`,
    'toc.title': '目录',
    'comments.title': '评论',
    'comments.disabled':
      '评论区尚未启用：需要开启 GitHub Discussions 并在 src/config.js 中填入 Giscus 的 repoId / categoryId（步骤见项目 README）。',
    'code.copy': '复制',
    'code.copied': '已复制',
    'code.copyFailed': '复制失败，请手动选择代码',
    'local.failed': '无法获取位置信息',
    'local.loading': '获取中…',
    'local.unknown': '未知',
    'about.title': '关于我',
    'about.hello': '你好，我是',
    'about.period': '。',
    'about.colon': '：',
    'about.email': '邮箱',
    'about.siteTitle': '关于本站',
    'about.site':
      '本站使用 React + Arco Design 构建，部署在 GitHub Pages 上。文章以 Markdown 编写，评论基于 GitHub Discussions（Giscus）。',
    'social.zhihu': '知乎',
    'social.bilibili': 'B站',
    'social.douyin': '抖音',
    'social.wikipedia': '维基',
    weather: {
      0: '晴', 1: '主晴', 2: '多云', 3: '阴', fog: '雾', drizzle: '毛毛雨', rain: '雨',
      snow: '雪', showers: '阵雨', snowShowers: '阵雪', thunder: '雷暴', unknown: '未知',
    },
  },
  en: {
    htmlLang: 'en',
    siteDescription: 'Architecting a better world',
    'nav.home': 'Home',
    'nav.archive': 'Archive',
    'nav.about': 'About',
    'title.home': 'Home',
    'title.archive': 'Archive',
    'title.about': 'About',
    'lang.switch': '中',
    'lang.switchLabel': '切换到中文',
    'theme.toggle': 'Toggle theme',
    'backToTop': 'Back to top',
    'home.empty': 'No posts yet.',
    'archive.empty': 'No posts yet.',
    'post.pinned': 'Pinned',
    'post.notFound': 'Post not found',
    'post.notFoundSub': "This post doesn't exist yet, or the link is wrong.",
    'post.backHome': 'Back to home',
    'post.words': (n) => `${n} words`,
    'post.readTime': (n) => `${n} min read`,
    'toc.title': 'Contents',
    'comments.title': 'Comments',
    'comments.disabled':
      'Comments are not enabled yet: turn on GitHub Discussions and fill in the Giscus repoId / categoryId in src/config.js (see README).',
    'code.copy': 'Copy',
    'code.copied': 'Copied',
    'code.copyFailed': 'Copy failed, please select the code manually',
    'local.failed': 'Location unavailable',
    'local.loading': 'Loading…',
    'local.unknown': 'Unknown',
    'about.title': 'About me',
    'about.hello': "Hi, I'm",
    'about.period': '.',
    'about.colon': ': ',
    'about.email': 'Email',
    'about.siteTitle': 'About this site',
    'about.site':
      'This site is built with React + Arco Design and hosted on GitHub Pages. Posts are written in Markdown, and comments are powered by GitHub Discussions (Giscus).',
    'social.zhihu': 'Zhihu',
    'social.bilibili': 'Bilibili',
    'social.douyin': 'Douyin',
    'social.wikipedia': 'Wikipedia',
    weather: {
      0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', fog: 'Fog',
      drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', showers: 'Showers',
      snowShowers: 'Snow showers', thunder: 'Thunderstorm', unknown: 'Unknown',
    },
  },
};

const LangContext = createContext(null);

// 用 View Transitions 让新旧两种语言的画面交叉淡化；
// 浏览器不支持或用户偏好减少动态效果时直接切换
function withCrossfade(update) {
  if (
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();
    return;
  }
  // flushSync 保证回调结束时 DOM 已是新语言，浏览器才能截到正确的画面
  const transition = document.startViewTransition(() => flushSync(update));
  // 连续点击会跳过上一次动画，此时 ready 会 reject，属正常情况
  transition.ready.catch(() => {});
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectLang);

  const setLang = useCallback((next) => {
    withCrossfade(() => setLangState(next));
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* 存储不可用时只在本次会话生效 */
    }
  }, []);

  // lang 会影响中文字形的选取，需与文案在同一帧更新
  useLayoutEffect(() => {
    document.documentElement.setAttribute('lang', DICT[lang].htmlLang);
  }, [lang]);

  const t = useCallback(
    (key, ...args) => {
      const v = DICT[lang][key] ?? DICT.zh[key] ?? key;
      return typeof v === 'function' ? v(...args) : v;
    },
    [lang]
  );

  return (
    <LangContext.Provider value={{ lang, setLang, t, dict: DICT[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

// 顶栏的语言切换按钮
export function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <button
      type="button"
      className="lang-toggle"
      onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
      aria-label={t('lang.switchLabel')}
      title={t('lang.switchLabel')}
    >
      {t('lang.switch')}
    </button>
  );
}
