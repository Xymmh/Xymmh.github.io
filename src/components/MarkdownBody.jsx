import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Message } from '@arco-design/web-react';
import { useLang } from '../i18n.jsx';

// 渲染 Markdown，并给每个代码块挂一个“复制”按钮
export default function MarkdownBody({ body }) {
  const ref = useRef(null);
  const { t } = useLang();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const pres = root.querySelectorAll('pre');
    const buttons = [];
    pres.forEach((pre) => {
      // 避免重复添加
      if (pre.querySelector('.code-copy-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.textContent = t('code.copy');
      btn.addEventListener('click', async () => {
        const code = pre.querySelector('code')?.textContent || '';
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = t('code.copied');
          setTimeout(() => (btn.textContent = t('code.copy')), 1500);
        } catch {
          Message.warning(t('code.copyFailed'));
        }
      });
      pre.appendChild(btn);
      buttons.push(btn);
    });
    return () => buttons.forEach((b) => b.remove());
  });

  return (
    <div ref={ref}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {body}
      </ReactMarkdown>
    </div>
  );
}
