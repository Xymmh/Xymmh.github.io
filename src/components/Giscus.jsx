import { Alert } from '@arco-design/web-react';
import { useEffect, useRef } from 'react';
import { GISCUS } from '../config.js';
import { useLang } from '../i18n.jsx';

// 根据当前站点主题推断 giscus 主题
function currentGiscusTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark'
    ? 'dark'
    : 'light';
}

const GISCUS_ORIGIN = 'https://giscus.app';

function sendConfig(container, config) {
  container
    ?.querySelector('iframe.giscus-frame')
    ?.contentWindow?.postMessage({ giscus: { setConfig: config } }, GISCUS_ORIGIN);
}

export default function Giscus() {
  const ref = useRef(null);
  const ready = GISCUS.repoId && GISCUS.categoryId;
  const { lang, t } = useLang();
  const giscusLang = lang === 'en' ? 'en' : GISCUS.lang;

  const langRef = useRef(giscusLang); // 站点当前语言
  const sentLangRef = useRef(giscusLang); // giscus 已知的语言
  const loadedRef = useRef(false); // iframe 是否已能接收消息

  // 初始加载 giscus，data-theme 用当前主题
  // 语言变化由下方 effect 通知 iframe，不在这里重建，否则评论区会塌陷重载
  useEffect(() => {
    if (!ready || !ref.current) return;
    loadedRef.current = false;
    sentLangRef.current = langRef.current;
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    const attrs = {
      'data-repo': GISCUS.repo,
      'data-repo-id': GISCUS.repoId,
      'data-category': GISCUS.category,
      'data-category-id': GISCUS.categoryId,
      'data-mapping': GISCUS.mapping,
      'data-strict': '0',
      'data-reactions-enabled': GISCUS.reactionsEnabled,
      'data-emit-metadata': GISCUS.emitMetadata,
      'data-input-position': GISCUS.inputPosition,
      'data-theme': currentGiscusTheme(),
      'data-lang': langRef.current,
      'data-loading': GISCUS.loading,
    };
    for (const [k, v] of Object.entries(attrs)) script.setAttribute(k, v);
    ref.current.appendChild(script);
    const container = ref.current;
    return () => {
      script.remove();
      container.innerHTML = '';
    };
  }, [ready]);

  // 切换语言：iframe 已就绪则直接通知，否则等它发来第一条消息后再补发
  useEffect(() => {
    langRef.current = giscusLang;
    const syncLang = () => {
      if (!loadedRef.current || sentLangRef.current === giscusLang) return;
      sentLangRef.current = giscusLang;
      sendConfig(ref.current, { lang: giscusLang });
    };
    const onMessage = (e) => {
      if (e.origin !== GISCUS_ORIGIN) return;
      loadedRef.current = true;
      syncLang();
    };
    syncLang();
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [giscusLang]);

  // 监听站点主题切换，动态通知 giscus iframe 切换主题
  useEffect(() => {
    if (!ready) return;
    const observer = new MutationObserver(() => {
      sendConfig(ref.current, { theme: currentGiscusTheme() });
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, [ready]);

  return (
    <div className="giscus-wrapper">
      <h3 className="giscus-title">{t('comments.title')}</h3>
      {ready ? (
        <div ref={ref} />
      ) : (
        <Alert
          type="info"
          content={t('comments.disabled')}
        />
      )}
    </div>
  );
}
