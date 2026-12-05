import { Empty } from '@arco-design/web-react';
import { Link } from 'react-router-dom';
import { getPosts, groupByYear } from '../lib/posts.js';
import { useLang } from '../i18n.jsx';

export default function Archive() {
  const { lang, t } = useLang();
  const posts = getPosts(lang);
  const groups = groupByYear(posts, t('local.unknown'));

  if (posts.length === 0) {
    return <Empty description={t('archive.empty')} />;
  }

  return (
    <div>
      {groups.map(([year, list]) => (
        <div key={year}>
          <h2 className="archive-year">{year}</h2>
          {list.map((post) => (
            <div key={post.slug} className="archive-item">
              <span className="archive-item-date">{post.dateFormatted}</span>
              <Link to={`/post/${post.slug}`}>{post.title}</Link>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
