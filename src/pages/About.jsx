import { SITE } from '../config.js';
import { useLang } from '../i18n.jsx';

export default function About() {
  const { t } = useLang();
  return (
    <div className="markdown-body">
      <h1>{t('about.title')}</h1>
      <p>
        {t('about.hello')} <strong>{SITE.author}</strong>
        {t('about.period')}
      </p>
      <p>{t('siteDescription')}</p>
      <ul>
        <li>
          GitHub{t('about.colon')}
          <a href={SITE.github} target="_blank" rel="noreferrer">
            @{SITE.author}
          </a>
        </li>
        <li>
          {t('about.email')}
          {t('about.colon')}wangqialun@gmail.com
        </li>
      </ul>
      <h2>{t('about.siteTitle')}</h2>
      <p>{t('about.site')}</p>
    </div>
  );
}
