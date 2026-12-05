// Markdown 文章加载器
// 用法：把 .md 文件放到 src/posts/ 目录即可自动收录，无需手动注册。
// 文件头部使用 frontmatter 元信息：
// ---
// title: 文章标题
// date: 2026-09-27
// tags: [随笔, 教程]
// summary: 一句话摘要
// ---
//
// 多语言：中文版为 `YYYY-MM-DD-slug.md`，英文版放同目录，命名为 `YYYY-MM-DD-slug.en.md`。
// 两者共用同一个 URL（/post/YYYY-MM-DD-slug），按当前语言显示；
// 没有英文版的文章在英文模式下回退显示中文版。

const files = import.meta.glob('../posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function parseFrontmatter(raw) {
  const meta = {};
  let body = raw;
  if (raw.startsWith('---')) {
    const end = raw.indexOf('---', 3);
    if (end !== -1) {
      const lines = raw.slice(3, end).trim().split(/\r?\n/);
      for (const line of lines) {
        const idx = line.indexOf(':');
        if (idx === -1) continue;
        const key = line.slice(0, idx).trim();
        let value = line.slice(idx + 1).trim();
        // 支持 [a, b] 形式的 tags
        if (value.startsWith('[') && value.endsWith(']')) {
          value = value
            .slice(1, -1)
            .split(',')
            .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
            .filter(Boolean);
        }
        meta[key] = value;
      }
      body = raw.slice(end + 3).trim();
    }
  }
  return { meta, body };
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function toPost(slug, raw, lang) {
  const { meta, body } = parseFrontmatter(raw);
  return {
    slug,
    lang,
    title: meta.title || slug,
    date: meta.date || '',
    dateFormatted: meta.date ? formatDate(meta.date) : '',
    tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? [meta.tags] : [],
    summary: meta.summary || '',
    pinned: meta.pinned === 'true',
    body,
  };
}

// slug -> { zh, en }
const bySlug = new Map();
for (const [path, raw] of Object.entries(files)) {
  const name = path.split('/').pop().replace(/\.md$/, '');
  const m = name.match(/^(.*)\.(en|zh)$/);
  const slug = m ? m[1] : name;
  const lang = m ? m[2] : 'zh';
  if (!bySlug.has(slug)) bySlug.set(slug, {});
  bySlug.get(slug)[lang] = toPost(slug, raw, lang);
}

function pick(entry, lang) {
  return entry[lang] || entry.zh || entry.en;
}

// 置顶贴优先，其余按日期倒序
function sortPosts(list) {
  return list.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.date < b.date ? 1 : -1;
  });
}

const cache = {};
export function getPosts(lang = 'zh') {
  if (!cache[lang]) cache[lang] = sortPosts([...bySlug.values()].map((e) => pick(e, lang)));
  return cache[lang];
}

export function getPost(slug, lang = 'zh') {
  const entry = bySlug.get(slug);
  return entry ? pick(entry, lang) : undefined;
}

export function groupByYear(list, unknown = '未知') {
  const map = new Map();
  for (const p of list) {
    const year = p.date ? p.date.slice(0, 4) : unknown;
    if (!map.has(year)) map.set(year, []);
    map.get(year).push(p);
  }
  return [...map.entries()];
}
