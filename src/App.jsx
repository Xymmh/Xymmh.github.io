import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Post from './pages/Post.jsx';
import Archive from './pages/Archive.jsx';
import About from './pages/About.jsx';
import { SITE } from './config.js';
import { useLang } from './i18n.jsx';

const TITLE_KEYS = {
  '/': 'title.home',
  '/archive': 'title.archive',
  '/about': 'title.about',
};

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLang();

  // 处理 404.html SPA 回退（/?p=/post/xxx 形式）
  // 必须用 navigate 让 React Router 感知路径变化，replaceState 只改地址栏不触发渲染
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('p');
    if (p && p !== '/') {
      navigate(p, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    // /post/ 路径由 Post 组件设置具体标题，跳过避免覆盖
    if (location.pathname.startsWith('/post/')) return;
    const key = TITLE_KEYS[location.pathname];
    document.title = key ? `${t(key)} - ${SITE.pageTitle}` : SITE.pageTitle;
  }, [location, t]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/post/:slug" element={<Post />} />
        <Route path="/archive" element={<Archive />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
