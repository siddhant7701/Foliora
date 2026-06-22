// Structural CSS shared by every portfolio design (built-in and custom).
// Colors come from CSS variables: palette accents are injected per-render, and
// a neutral day/night baseline is defined here so any design works in both modes.

export const SHARED_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
img{max-width:100%;display:block}
a{color:var(--accent2)}
body{font-family:var(--font,'Inter',system-ui,sans-serif);background:var(--bg);color:var(--text);line-height:1.65;-webkit-font-smoothing:antialiased}

/* neutral day/night baseline — designs inherit this and can override */
body[data-mode="dark"]{--bg:#0b0b12;--surface:#15151f;--text:#f5f5fb;--muted:#9aa0b8;--line:#262638}
body[data-mode="light"]{--bg:#ffffff;--surface:#ffffff;--text:#14151c;--muted:#5c6270;--line:#e7e9f0}

.wrap{max-width:920px;margin:0 auto;padding:0 clamp(26px,5vw,48px)}
.section{padding:56px 0}
.label{font-size:12px;text-transform:uppercase;letter-spacing:.16em;color:var(--muted);margin-bottom:18px;font-weight:600}

.hero{position:relative}
.hero-inner{padding:84px 0 58px}
.avatar{width:96px;height:96px;border-radius:50%;overflow:hidden;display:grid;place-items:center;font-size:38px;font-weight:900;margin-bottom:20px;background:var(--surface);color:var(--accent)}
.avatar img{width:100%;height:100%;object-fit:cover}
.name{font-family:var(--fontHead,var(--font,'Inter',sans-serif));font-size:clamp(34px,6vw,56px);font-weight:900;letter-spacing:-.03em;line-height:1.05}
.role{font-size:18px;font-weight:700;color:var(--accent);margin-top:6px}
.tagline{margin-top:14px;font-size:17px;color:var(--muted);max-width:600px}
.social{margin-top:22px;display:flex;gap:12px;flex-wrap:wrap}
.social a{font-size:14px;font-weight:600;padding:9px 18px;border-radius:999px;text-decoration:none;border:1px solid var(--line);color:var(--text);transition:.2s}
.social a:hover{border-color:var(--accent);transform:translateY(-2px)}

.about{font-size:18px;color:var(--text);max-width:660px}
.skills{display:flex;flex-wrap:wrap;gap:9px}
.skills span{background:var(--surface);border:1px solid var(--line);padding:7px 15px;border-radius:999px;font-size:14px}

.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius,14px);overflow:hidden;margin-bottom:18px;transition:.2s}
.card:hover{transform:translateY(-3px);border-color:var(--accent)}
.card-img{aspect-ratio:16/8;overflow:hidden;background:var(--bg)}
.card-img img{width:100%;height:100%;object-fit:cover}
.card-body{padding:22px 26px}
.card-title{font-family:var(--fontHead,var(--font));font-size:20px;font-weight:800;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.star{font-size:13px;color:#fbbf24;font-weight:700}
.tech{font-size:13px;color:var(--accent2);margin-top:5px;font-weight:600}
.cs{margin-top:14px;display:grid;gap:9px}
.cs b{color:var(--accent2)}
.cs p{color:var(--muted);font-size:15px}
.cs a{font-weight:600}
.card-links{margin-top:16px;display:flex;gap:10px;flex-wrap:wrap}
.card-links a{font-size:13px;font-weight:700;padding:8px 15px;border-radius:10px;text-decoration:none;border:1px solid var(--line);color:var(--text);transition:.2s}
.card-links a.primary{background:var(--grad);color:#07070b;border:0}
.card-links a:hover{transform:translateY(-2px)}

.gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
@media(max-width:600px){.gallery{grid-template-columns:repeat(2,1fr)}}
.gitem{border-radius:var(--radius,14px);overflow:hidden;border:1px solid var(--line);cursor:zoom-in;aspect-ratio:1/1}
.gitem img{width:100%;height:100%;object-fit:cover;transition:.3s}
.gitem:hover img{transform:scale(1.06)}

footer{border-top:1px solid var(--line);padding:34px 0;text-align:center;color:var(--muted);font-size:13px}

.lb{position:fixed;inset:0;background:rgba(0,0,0,.92);display:none;align-items:center;justify-content:center;z-index:99;padding:24px;cursor:zoom-out}
.lb.on{display:flex}
.lb img{max-width:92%;max-height:92%;border-radius:10px}
.reveal{opacity:0;transform:translateY(20px);transition:.7s}
.reveal.in{opacity:1;transform:none}
`;
