// Generates a single self-contained, deployable HTML portfolio.
// Supports built-in + owner-added designs, day/night mode, 6 color palettes,
// embedded images (avatar / per-project / gallery), a gallery lightbox, and
// auto-linkified descriptions. Zero dependencies — host the file anywhere.

import { getTheme, getPalette, isCustomTheme, getCustomCss } from "./themes.js";
import { SHARED_CSS } from "./sharedCss.js";

function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function linkify(text = "") {
  const parts = String(text).split(/(https?:\/\/[^\s<)]+)/g);
  return parts
    .map((p, i) =>
      i % 2
        ? `<a href="${esc(p)}" target="_blank" rel="noopener">${esc(
            p.replace(/^https?:\/\//, "").replace(/\/$/, "")
          )}</a>`
        : esc(p)
    )
    .join("");
}

function normUrl(u) {
  if (!u) return "";
  return /^https?:\/\//i.test(u) ? u : "https://" + u;
}

/* ---------- built-in design blocks (day/night aware) ---------- */
const THEME_BLOCKS = {
  aurora: `
body[data-theme="aurora"]{--radius:16px;--font:'Inter',system-ui,sans-serif;--fontHead:'Inter',sans-serif}
body[data-theme="aurora"][data-mode="dark"]{--bg:#07070b;--surface:#12121d;--line:#23233a}
body[data-theme="aurora"][data-mode="light"]{--bg:#f7f7fb;--surface:#ffffff;--line:#e7e7f0}
body[data-theme="aurora"] .hero{background:var(--grad)}
body[data-theme="aurora"] .hero-inner{color:#07070b}
body[data-theme="aurora"] .name,body[data-theme="aurora"] .role,body[data-theme="aurora"] .tagline{color:#07070b}
body[data-theme="aurora"] .role,body[data-theme="aurora"] .tagline{opacity:.82}
body[data-theme="aurora"] .avatar{background:#07070b;color:#fff}
body[data-theme="aurora"] .social a{background:#07070b;color:#fff;border:0}
`,
  minimal: `
body[data-theme="minimal"]{--radius:14px;--font:'Inter',system-ui,sans-serif;--fontHead:'Inter',sans-serif}
body[data-theme="minimal"] .hero-inner{padding:96px 0 40px;text-align:center}
body[data-theme="minimal"] .avatar{margin-left:auto;margin-right:auto;box-shadow:0 0 0 3px var(--accent)}
body[data-theme="minimal"] .tagline{margin-left:auto;margin-right:auto}
body[data-theme="minimal"] .social{justify-content:center}
body[data-theme="minimal"] .label{text-align:center}
body[data-theme="minimal"] .about{margin:0 auto;text-align:center}
body[data-theme="minimal"] .skills{justify-content:center}
body[data-theme="minimal"][data-mode="dark"]{--surface:#101019}
`,
  terminal: `
body[data-theme="terminal"]{--radius:8px;--font:'JetBrains Mono',ui-monospace,monospace;--fontHead:'JetBrains Mono',monospace}
body[data-theme="terminal"][data-mode="dark"]{--bg:#0a0e14;--surface:#0d1117;--line:#1f2630;--text:#c9d1d9;--muted:#8b949e}
body[data-theme="terminal"][data-mode="light"]{--bg:#f6f8fa;--surface:#ffffff;--line:#d0d7de;--text:#1f2328;--muted:#656d76}
body[data-theme="terminal"] .name{font-weight:800}
body[data-theme="terminal"] .role::before{content:"// "}
body[data-theme="terminal"] .label::before{content:"$ ";color:var(--accent)}
body[data-theme="terminal"] .avatar{border-radius:8px;border:1px solid var(--line)}
body[data-theme="terminal"] .card{position:relative}
body[data-theme="terminal"] .card-body{padding-top:42px}
body[data-theme="terminal"] .card::before{content:"";position:absolute;top:15px;left:18px;width:10px;height:10px;border-radius:50%;background:#ff5f56;box-shadow:18px 0 #ffbd2e,36px 0 #27c93f;z-index:2}
body[data-theme="terminal"] .card-img{margin-top:32px}
body[data-theme="terminal"] .card-title::before{content:"> ";color:var(--accent)}
`,
  editorial: `
body[data-theme="editorial"]{--radius:4px;--font:'Inter',system-ui,sans-serif;--fontHead:'Fraunces','Georgia',serif}
body[data-theme="editorial"][data-mode="light"]{--bg:#faf7f1;--surface:#ffffff;--line:#e7ddcf;--text:#1d1a16;--muted:#6f655a}
body[data-theme="editorial"][data-mode="dark"]{--bg:#17140f;--surface:#221e16;--line:#3a3327;--text:#f3ecdf;--muted:#b3a895}
body[data-theme="editorial"] .hero-inner{border-bottom:2px solid var(--text);padding-bottom:38px}
body[data-theme="editorial"] .name{font-weight:900;letter-spacing:-.02em}
body[data-theme="editorial"] .role{font-style:italic;font-family:var(--fontHead);color:var(--text)}
body[data-theme="editorial"] .label{border-top:2px solid var(--accent);display:inline-block;padding-top:8px}
body[data-theme="editorial"] .about{font-family:var(--fontHead);font-size:21px}
`,
};

function buildCss(themeId, pal) {
  const grad = `linear-gradient(110deg, ${pal.accent}, ${pal.accent2})`;
  const palette = `:root{ --accent:${pal.accent}; --accent2:${pal.accent2}; --grad:${grad}; }`;
  const designBlock = isCustomTheme(themeId)
    ? getCustomCss(themeId)
    : THEME_BLOCKS[themeId] || THEME_BLOCKS.aurora;
  return `${palette}\n${SHARED_CSS}\n${designBlock}`;
}

/* --------------------------- BODY HTML --------------------------- */
function bodyHTML({ name, role, data, github, avatar, gallery }) {
  const initial = esc((name || "A").trim().charAt(0).toUpperCase());
  const avatarHTML = avatar ? `<img src="${avatar}" alt="${esc(name)}" />` : initial;

  const skills = (data.skills || []).map((s) => `<span>${esc(s)}</span>`).join("");

  const cards = (data.caseStudies || [])
    .map((c) => {
      const img = c.image ? `<div class="card-img"><img src="${c.image}" alt="${esc(c.title)}" /></div>` : "";
      const stars = c.stars ? `<span class="star">★ ${esc(c.stars)}</span>` : "";
      const links = [];
      if (c.link) links.push(`<a class="primary" href="${esc(normUrl(c.link))}" target="_blank" rel="noopener">Live demo ↗</a>`);
      if (c.url) links.push(`<a href="${esc(c.url)}" target="_blank" rel="noopener">View code ↗</a>`);
      const linksHTML = links.length ? `<div class="card-links">${links.join("")}</div>` : "";
      return `
      <article class="card reveal">
        ${img}
        <div class="card-body">
          <h3 class="card-title">${esc(c.title)} ${stars}</h3>
          ${c.tech ? `<div class="tech">${esc(c.tech)}</div>` : ""}
          <div class="cs">
            ${c.problem ? `<p><b>Problem.</b> ${linkify(c.problem)}</p>` : ""}
            ${c.approach ? `<p><b>Approach.</b> ${linkify(c.approach)}</p>` : ""}
            ${c.result ? `<p><b>Result.</b> ${linkify(c.result)}</p>` : ""}
          </div>
          ${linksHTML}
        </div>
      </article>`;
    })
    .join("");

  const gal = (gallery || []).filter(Boolean);
  const gallerySection = gal.length
    ? `<section class="section wrap">
        <div class="label">Gallery</div>
        <div class="gallery">
          ${gal.map((g) => `<a class="gitem" data-full="${g}"><img src="${g}" alt="gallery image" /></a>`).join("")}
        </div>
      </section>`
    : "";

  const social = [];
  if (github?.profile?.url) social.push(`<a href="${esc(github.profile.url)}" target="_blank" rel="noopener">GitHub</a>`);
  if (github?.profile?.blog) social.push(`<a href="${esc(normUrl(github.profile.blog))}" target="_blank" rel="noopener">Website</a>`);

  return `
<header class="hero">
  <div class="hero-inner wrap">
    <div class="avatar">${avatarHTML}</div>
    <h1 class="name">${esc(name)}</h1>
    <div class="role">${esc(role)}</div>
    ${data.tagline ? `<p class="tagline">${esc(data.tagline)}</p>` : ""}
    ${social.length ? `<div class="social">${social.join("")}</div>` : ""}
  </div>
</header>

<section class="section wrap">
  <div class="label">About</div>
  <p class="about reveal">${linkify(data.about || "")}</p>
</section>

<section class="section wrap" style="padding-top:0">
  <div class="label">Skills</div>
  <div class="skills reveal">${skills}</div>
</section>

<section class="section wrap" style="padding-top:0">
  <div class="label">Selected work</div>
  ${cards}
</section>

${gallerySection}

<footer><div class="wrap">Built with Foliora · © ${esc(name)}</div></footer>

<div class="lb" id="lb"><img id="lbimg" alt="" /></div>`;
}

/* --------------------------- ENTRY --------------------------- */
export function buildPortfolioHTML(model) {
  const theme = getTheme(model.themeId);
  const pal = getPalette(model.paletteId);
  const mode = model.mode || theme.defaultMode || "dark";
  const name = model.name || "Your Name";
  const role = model.role || "Software Engineer";
  const data = model.data || {};

  const desc = esc((data.tagline || `${name} — ${role}`).slice(0, 155));
  const title = `${esc(name)} — ${esc(role)}`;

  const fonts =
    "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Fraunces:ital,wght@0,600;0,900;1,500&family=JetBrains+Mono:wght@400;600;800&display=swap";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<meta name="description" content="${desc}" />
<meta property="og:type" content="profile" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">
${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Person",
  name,
  jobTitle: role,
  description: data.tagline || "",
  knowsAbout: data.skills || [],
  url: model.github?.profile?.url || "",
})}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="${fonts}" rel="stylesheet" />
<style>${buildCss(theme.id, pal)}</style>
</head>
<body data-theme="${esc(theme.id)}" data-mode="${esc(mode)}">
${bodyHTML({ name, role, data, github: model.github, avatar: model.avatar, gallery: model.gallery })}
<script>
(function(){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
  document.querySelectorAll('.reveal').forEach(function(el,i){el.style.transitionDelay=(i*50)+'ms';io.observe(el);});
  var lb=document.getElementById('lb'),lbimg=document.getElementById('lbimg');
  document.querySelectorAll('.gitem').forEach(function(g){g.addEventListener('click',function(){lbimg.src=g.getAttribute('data-full');lb.classList.add('on');});});
  if(lb)lb.addEventListener('click',function(){lb.classList.remove('on');});
})();
</script>
</body>
</html>`;
}
