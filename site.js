/* Builds the pages from README.md. Edit README.md, not this file. */
const REPO_RAW = 'https://raw.githubusercontent.com/ppagare97/website/main/README.md';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const safeLink = u => (/^(https?:\/\/|mailto:)/i.test(u || '') ? u : '');
const safeImg = u => (/^(https?:\/\/|images\/)/i.test(u || '') && !/\.\./.test(u) ? u : '');
const initials = n => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

function parse(md) {
  const doc = { title: '', meta: {}, sections: [] };
  let sec = null, sub = null, m;
  for (const raw of md.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if ((m = line.match(/^# (.+)/))) { doc.title = m[1].trim(); continue; }
    if ((m = line.match(/^## (.+)/))) {
      sec = { name: m[1].trim(), paras: [], items: [], subs: [], meta: {} };
      sub = null; doc.sections.push(sec); continue;
    }
    if ((m = line.match(/^### (.+)/))) {
      if (!sec) continue;
      sub = { name: m[1].trim(), paras: [], items: [] }; sec.subs.push(sub); continue;
    }
    const target = sub || sec;
    if ((m = line.match(/^[-*] (.*)/))) {
      if (target) target.items.push(m[1].split('|').map(x => x.trim()));
      continue;
    }
    if ((m = line.match(/^([a-z_]+):\s*(.*)$/i))) {
      if (!sec) { doc.meta[m[1].toLowerCase()] = m[2].trim(); continue; }
      if (!sub && m[1].toLowerCase() === 'updated') { sec.meta.updated = m[2].trim(); continue; }
    }
    if (target) target.paras.push(line);
  }
  return doc;
}

async function loadReadme() {
  const tries = ['README.md', REPO_RAW];
  for (const u of tries) {
    try {
      const r = await fetch(u, { cache: 'no-cache' });
      if (r.ok) return await r.text();
    } catch (e) { /* try next */ }
  }
  throw new Error('Could not load README.md');
}

const icons = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11.5H3zM9.5 9.75h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.85h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4z"/></svg>',
  twitter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L1.8 2h6.8l4.7 6.2zm-1.2 18h1.8L7.3 3.9H5.4z"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4.5 7v.1L12 12.3 19.5 7.1V7z"/></svg>'
};

const $ = id => document.getElementById(id);
const find = (doc, name) => doc.sections.find(s => s.name.toLowerCase() === name.toLowerCase());
const stamp = s => (s && s.meta.updated ? `<p class="stamp">As of ${esc(s.meta.updated)}</p>` : '');

function slot(id, html) {
  const el = $(id);
  if (!el) return;
  const box = el.querySelector('[data-slot]');
  if (!html) { el.hidden = true; return; }
  box.innerHTML = html;
}

function avatar(name, src, cls) {
  const s = safeImg(src);
  const ini = esc(initials(name));
  if (!s) return `<div class="avatar ${cls || ''}"><span>${ini}</span></div>`;
  return `<div class="avatar ${cls || ''}"><span>${ini}</span><img src="${esc(s)}" alt="${esc(name)}" loading="lazy" onerror="this.remove()"></div>`;
}

function renderHero(doc) {
  const m = doc.meta;
  const btns = [];
  if (m.email) btns.push(`<a class="btn primary" href="mailto:${esc(m.email)}">Say hello</a>`);
  if (safeLink(m.linkedin)) btns.push(`<a class="btn" href="${esc(m.linkedin.startsWith('http') ? m.linkedin : 'https://' + m.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`);
  btns.push('<a class="btn ghost" href="recommendations.html">My recommendations →</a>');
  $('hero-slot').innerHTML = `
    <div class="hero-text">
      <p class="eyebrow">Hi, I'm</p>
      <h1>${esc(doc.title)}</h1>
      <p class="headline">${esc(m.headline || '')}</p>
      <p class="impact">${inline(m.impact || '')}</p>
      <p class="where">${m.location ? '📍 ' + esc(m.location) : ''}</p>
      <div class="btns">${btns.join('')}</div>
    </div>
    ${avatar(doc.title, m.photo, 'hero-photo')}`;
  document.title = `${doc.title} · ${m.headline ? m.headline.split('·')[0].trim() : 'Personal site'}`;
}

function renderHome(doc) {
  renderHero(doc);

  const about = find(doc, 'About');
  slot('about', about && about.paras.length ? about.paras.map(p => `<p>${inline(p)}</p>`).join('') : '');

  const now = find(doc, 'Now');
  slot('now', now && now.items.length
    ? `<ul class="now-list">${now.items.map(i => `<li>${inline(i[0])}</li>`).join('')}</ul>${stamp(now)}` : '');

  const hl = find(doc, 'Highlights');
  slot('highlights', hl && hl.items.length
    ? `<div class="grid three">${hl.items.map((i, n) => `
        <article class="card stat c${n % 3}">
          <p class="big">${esc(i[0])}</p>
          <h3>${esc(i[1] || '')}</h3>
          <p>${inline(i[2] || '')}</p>
        </article>`).join('')}</div>` : '');

  const ex = find(doc, 'Experience');
  let exHtml = '';
  if (ex && ex.subs.length) {
    exHtml = `<div class="timeline">${ex.subs.map(s => {
      const [role, company, dates] = s.name.split('|').map(x => x.trim());
      return `<article class="job">
        <div class="job-head"><h3>${esc(role)} <span class="at">@ ${esc(company || '')}</span></h3><p class="dates">${esc(dates || '')}</p></div>
        ${s.paras.map(p => `<p class="muted">${inline(p)}</p>`).join('')}
        <ul>${s.items.map(i => `<li>${inline(i[0])}</li>`).join('')}</ul>
      </article>`;
    }).join('')}</div>`;
  }
  const sk = find(doc, 'Skills');
  if (sk && sk.items.length) {
    exHtml += `<h3 class="sub">Skills</h3><div class="skills">${sk.items.map(i => `
      <div><p class="skill-label">${esc(i[0])}</p><p class="chips">${(i[1] || '').split(',').map(x => `<span class="chip">${esc(x.trim())}</span>`).join('')}</p></div>`).join('')}</div>`;
  }
  const ed = find(doc, 'Education');
  if (ed && ed.items.length) {
    exHtml += `<h3 class="sub">Education</h3>${ed.items.map(i => `<p class="edu"><strong>${esc(i[0])}</strong><br><span class="muted">${esc(i[1] || '')} · ${esc(i[2] || '')}</span></p>`).join('')}`;
  }
  slot('experience', exHtml);

  const pr = find(doc, 'Side Projects');
  slot('projects', pr && pr.items.length
    ? `<div class="grid three">${pr.items.map(i => {
        const l = safeLink(i[2]);
        const status = i[3] ? `<span class="tag">${esc(i[3])}</span>` : '';
        const title = l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(i[0])}</a>` : esc(i[0]);
        return `<article class="card project ${/soon/i.test(i[3] || '') ? 'soon' : ''}">${status}<h3>${title}</h3><p>${inline(i[1] || '')}</p></article>`;
      }).join('')}
      <article class="card project ghost-card" aria-hidden="true"><p>＋</p></article></div>` : '');

  const sp = find(doc, 'Sports');
  slot('sports', sp && sp.subs.length
    ? `${stamp(sp)}<div class="grid three sports">${sp.subs.map(s => `
        <div class="sport-col"><h3 class="sub">${esc(s.name)}</h3>
          ${s.items.map(i => {
            const line = i.length > 1 ? i[i.length - 1] : '';
            const tag = i.length > 2 ? `<span class="tag">${esc(i[1])}</span>` : '';
            return `<article class="card mini"><div class="row"><h4>${esc(i[0])}</h4>${tag}</div><p>${inline(line)}</p></article>`;
          }).join('')}
        </div>`).join('')}</div>` : '');

  const pe = find(doc, 'People');
  slot('people', pe && pe.items.length
    ? `<div class="grid three">${pe.items.map(i => {
        const l = safeLink(i[2]);
        const inner = `${avatar(i[0], i[3], 'person-photo')}<h3>${esc(i[0])}</h3><p>${inline(i[1] || '')}</p>${l ? `<span class="inlink">${icons.linkedin} LinkedIn</span>` : ''}`;
        return l ? `<a class="card person" href="${esc(l)}" target="_blank" rel="noopener">${inner}</a>` : `<article class="card person">${inner}</article>`;
      }).join('')}</div>` : '');
}

function renderRecs(doc) {
  [['books', 'Books'], ['movies', 'Movies'], ['articles', 'Articles']].forEach(([id, name]) => {
    const s = find(doc, name);
    slot(id, s && s.items.length
      ? `<div class="grid three">${s.items.map(i => {
          const l = safeLink(i[3]);
          const title = l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(i[0])} ↗</a>` : esc(i[0]);
          return `<article class="card rec"><h3>${title}</h3><p class="by">${esc(i[1] || '')}</p><p>${inline(i[2] || '')}</p></article>`;
        }).join('')}</div>`
      : '<p class="muted">Coming soon.</p>');
  });
}

function renderFooter(doc) {
  const m = doc.meta;
  const norm = u => (u ? (/^https?:\/\//i.test(u) ? u : 'https://' + u) : '');
  const links = [
    ['LinkedIn', norm(m.linkedin), icons.linkedin],
    ['X / Twitter', norm(m.twitter), icons.twitter],
    ['GitHub', norm(m.github), icons.github],
    ['Email', m.email ? 'mailto:' + m.email : '', icons.mail]
  ].filter(l => l[1] && safeLink(l[1]));
  $('footer-links').innerHTML = links.map(l => `<a href="${esc(l[1])}" ${l[1].startsWith('http') ? 'target="_blank" rel="noopener"' : ''} aria-label="${l[0]}">${l[2]}<span>${l[0]}</span></a>`).join('');
  $('year').textContent = new Date().getFullYear();
  $('footer-name').textContent = doc.title;
}

function reveal() {
  const els = document.querySelectorAll('.card, .job, .section-head');
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
  els.forEach(e => io.observe(e));
}

async function boot() {
  try {
    const doc = parse(await loadReadme());
    if (document.body.dataset.page === 'recs') renderRecs(doc); else renderHome(doc);
    renderFooter(doc);
    reveal();
  } catch (e) {
    const t = document.getElementById('error');
    if (t) { t.hidden = false; t.textContent = 'Could not load README.md. Check that it exists in the repo and that a .nojekyll file is present.'; }
  }
}

if (typeof module !== 'undefined') module.exports = { parse };
if (typeof document !== 'undefined') boot();
