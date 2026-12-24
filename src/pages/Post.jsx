import { Result } from '@arco-design/web-react';
import { Link, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { getPost } from '../lib/posts.js';
import { SITE } from '../config.js';
import Giscus from '../components/Giscus.jsx';
import MarkdownBody from '../components/MarkdownBody.jsx';
import TOC from '../components/TOC.jsx';
import { useLang } from '../i18n.jsx';

export default function Post() {
  const { slug } = useParams();
  const { lang, t } = useLang();
  const post = getPost(slug, lang);

  useEffect(() => {
    if (post) {
      document.title = `${post.title} - ${SITE.pageTitle}`;
    }
  }, [post]);

  if (!post) {
    return (
      <Result
        status="404"
        title={t('post.notFound')}
        subTitle={t('post.notFoundSub')}
        extra={
          <Link to="/" style={{ color: '#165dff' }}>
            {t('post.backHome')}
          </Link>
        }
      />
    );
  }

  // 中文：去掉 Markdown 符号后的字符数，按 400 字/分钟估算阅读时长
  // 英文：按单词数统计，按 200 词/分钟估算
  const wordCount =
    post.lang === 'en'
      ? (post.body.replace(/[#>*_`\[\]()!-]/g, ' ').match(/[A-Za-z0-9'’]+/g) || []).length
      : post.body.replace(/[\s#>*_\-\[\]()`!]/g, '').length;
  const readTime = Math.max(1, Math.ceil(wordCount / (post.lang === 'en' ? 200 : 400)));

  return (
    <>
      <TOC key={slug} contentKey={post.lang} title={t('toc.title')} />
      <article>
      <header className="post-header">
        <h1 className="post-title">{post.title}</h1>
        <div className="post-meta">
          <span>{post.dateFormatted}</span>
          <span>{SITE.author}</span>
          <span>{t('post.words', wordCount)}</span>
          <span>{t('post.readTime', readTime)}</span>
        </div>
      </header>
      <div className="markdown-body">
        <MarkdownBody body={post.body} />
      </div>
        <Giscus />
      </article>
    </>
  );
}
