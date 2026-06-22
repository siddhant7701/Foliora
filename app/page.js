"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import { buildPortfolioHTML } from "@/lib/buildPortfolio";
import { THEMES, PALETTES, getTheme } from "@/lib/themes";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const SITE_DOMAIN = process.env.NEXT_PUBLIC_SITE_DOMAIN || "";

// pdf.js loaded from CDN on demand (free, no install needed at runtime)
const PDFJS_SRC = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

function loadPdfJs() {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) return resolve(window.pdfjsLib);
    const s = document.createElement("script");
    s.src = PDFJS_SRC;
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      resolve(window.pdfjsLib);
    };
    s.onerror = () => reject(new Error("Failed to load PDF reader"));
    document.body.appendChild(s);
  });
}

async function extractPdfText(file) {
  const pdfjsLib = await loadPdfJs();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => it.str).join(" ") + "\n";
  }
  return text.trim();
}

const STAGES = [
  "Reading your resume & GitHub",
  "Writing your about page",
  "Building project case studies",
  "Designing layout & SEO",
  "Packaging your deployable site",
];

export default function Home() {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [skills, setSkills] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState("");
  const [ghUser, setGhUser] = useState("");
  const [github, setGithub] = useState(null);
  const [ghStatus, setGhStatus] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(-1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    setError("");
    setFileName(file.name);
    try {
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        const text = await extractPdfText(file);
        setResumeText(text);
        if (!text) setError("Couldn't read text from that PDF (it may be a scanned image).");
      } else {
        const text = await file.text();
        setResumeText(text);
      }
    } catch (e) {
      setError(e.message || "Failed to read file");
      setFileName("");
    }
  }, []);

  async function fetchGithub() {
    const u = ghUser.trim();
    if (!u) return;
    setGhStatus("loading");
    setError("");
    try {
      const res = await fetch(`/api/github?u=${encodeURIComponent(u)}`);
      const json = await res.json();
      if (!res.ok) {
        setGhStatus("error");
        setError(json.error || "GitHub fetch failed");
        return;
      }
      setGithub(json);
      setGhStatus("ok");
      if (!name && json.profile?.name) setName(json.profile.name);
      if (!role && json.profile?.bio) setRole(json.profile.bio);
    } catch {
      setGhStatus("error");
      setError("Could not reach GitHub");
    }
  }

  async function generate() {
    setError("");
    if (!name && !resumeText && !github) {
      setError("Add at least your name, a resume, or a GitHub username to start.");
      return;
    }
    setBusy(true);
    setResult(null);
    setStage(0);

    // animate stages while the request runs
    let s = 0;
    const timer = setInterval(() => {
      s = Math.min(s + 1, STAGES.length - 2);
      setStage(s);
    }, 900);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, skills, resumeText, github }),
      });
      const data = await res.json();
      clearInterval(timer);
      setStage(STAGES.length - 1);

      if (!res.ok) {
        setError(data.error || "Generation failed");
        setBusy(false);
        setStage(-1);
        return;
      }

      const finalName = name || github?.profile?.name || "Your Name";
      const finalRole = role || (data.skills?.[0] ? `${data.skills[0]} Developer` : "Software Engineer");

      setTimeout(() => {
        setResult({ name: finalName, role: finalRole, data, github });
        setBusy(false);
        setStage(-1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 600);
    } catch (e) {
      clearInterval(timer);
      setError("Something went wrong generating your portfolio.");
      setBusy(false);
      setStage(-1);
    }
  }

  function reset() {
    setResult(null);
  }

  // ----------- RESULT / EDITOR VIEW -----------
  if (result) {
    return <ResultEditor result={result} onBack={reset} />;
  }

  // ----------- BUILDER VIEW -----------
  return (
    <>
      <div className="glow" />
      <Nav />
      <header>
        <div className="wrap">
          <span className="pill"><span className="dot" /> Real AI · free &amp; keyless · your data stays in your browser</span>
          <h1>
            Your career, turned into a<br />
            <span className="g">stunning portfolio</span> in 2 minutes.
          </h1>
          <p className="sub">
            Upload your resume, pull in your GitHub, and Foliora's AI writes the copy, builds
            real case studies and SEO — then hands you a deployable site you fully own.
          </p>
          <div className="hero-chips">
            <span>🎨 Multiple designs</span>
            <span>☀ Day &amp; 🌙 night</span>
            <span>🌈 Your colors</span>
            <span>🖼 Images &amp; gallery</span>
            <span>⬇ Download &amp; host anywhere</span>
          </div>
        </div>
      </header>

      {/* designs showcase */}
      <section id="designs" className="designs-strip wrap">
        <p className="strip-title">Pick from beautiful designs — click any to preview it live</p>
        <div className="strip-grid">
          {THEMES.map((t) => (
            <a
              className="strip-card"
              key={t.id}
              href={`/preview/${t.id}`}
              target="_blank"
              rel="noopener noreferrer"
              title={`Preview the ${t.name} design`}
            >
              <span className={`theme-prev big tp-${t.custom ? "custom" : t.id}`} />
              <b>{t.name}{t.custom ? <em className="cbadge">custom</em> : null}</b>
              <small>{t.desc}</small>
              <span className="strip-preview">Preview ↗</span>
            </a>
          ))}
        </div>
      </section>

      <div className="builder" id="builder">
        {!busy ? (
          <>
            <h2>⚡ Generate your portfolio</h2>
            <p className="hint">Give it anything you've got — the more you add, the better the result.</p>

            {/* resume upload */}
            <div
              className={`drop ${drag ? "drag" : ""}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}
            >
              <div className="ic">📄</div>
              {fileName ? (
                <p className="ok">✓ {fileName} loaded {resumeText ? `(${resumeText.length.toLocaleString()} chars)` : ""}</p>
              ) : (
                <p>Drop your resume (PDF or .txt) here, or click to browse</p>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md"
                hidden
                onChange={(e) => handleFile(e.target.files[0])}
              />
            </div>

            {/* github */}
            <div className="row" style={{ marginTop: 16 }}>
              <div className="field">
                <label>GitHub username</label>
                <input
                  value={ghUser}
                  onChange={(e) => setGhUser(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchGithub()}
                  placeholder="torvalds"
                />
              </div>
              <button className="btn btn-ghost" onClick={fetchGithub} disabled={ghStatus === "loading"}>
                {ghStatus === "loading" ? "Fetching…" : "Fetch"}
              </button>
            </div>
            {github && (
              <p className="note" style={{ color: "var(--accent2)" }}>
                ✓ {github.profile.name} — {github.repos.length} top repos, {github.profile.followers} followers
              </p>
            )}

            <div className="grid2" style={{ marginTop: 16 }}>
              <div className="field">
                <label>Full name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" />
              </div>
              <div className="field">
                <label>Role / title</label>
                <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Senior Backend Engineer" />
              </div>
            </div>

            <div className="field">
              <label>Top skills (optional — AI will infer the rest)</label>
              <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Go, Kubernetes, PostgreSQL, gRPC" />
            </div>

            <div className="field">
              <label>Paste resume text (optional if you uploaded a file)</label>
              <textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="Paste your resume or a few bullet points about your experience…" />
            </div>

            {error && <p className="err">{error}</p>}

            <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={generate}>
              Build my portfolio →
            </button>
            <p className="note" style={{ textAlign: "center", marginTop: 12 }}>
              Powered by free, keyless AI (Pollinations.ai) + GitHub API. Nothing is stored.
            </p>
          </>
        ) : (
          <>
            <h2>Building {name ? `${name.split(" ")[0]}'s` : "your"} portfolio…</h2>
            <p className="hint">Our AI is writing real copy from your inputs.</p>
            <div className="bar" style={{ marginTop: 18 }}>
              <i style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }} />
            </div>
            <div className="tasklist">
              {STAGES.map((t, i) => (
                <div className={`task ${i <= stage ? "done" : ""}`} key={i}>
                  <span className="mark">{i <= stage ? "✓" : i + 1}</span> {t}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <Footer />
    </>
  );
}

function ResultEditor({ result, onBack }) {
  const [themeId, setThemeId] = useState("aurora");
  const [paletteId, setPaletteId] = useState("violet");
  const [mode, setMode] = useState("dark");
  const [avatar, setAvatar] = useState(null);
  const [gallery, setGallery] = useState([]);

  // when a design is chosen, snap to its natural day/night default
  function chooseTheme(id) {
    setThemeId(id);
    setMode(getTheme(id).defaultMode || "dark");
  }
  const [cases, setCases] = useState(() =>
    (result.data.caseStudies || []).map((c) => ({ ...c, link: c.link || "" }))
  );
  const [tab, setTab] = useState("design"); // design | images | links
  const avatarRef = useRef(null);
  const galleryRef = useRef(null);

  const slug = result.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  // publishing
  const [slugInput, setSlugInput] = useState(slug);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);
  const [pubErr, setPubErr] = useState("");
  const [copied, setCopied] = useState(false);

  // model that feeds BOTH the live preview and the download — guarantees WYSIWYG
  const model = useMemo(
    () => ({
      name: result.name,
      role: result.role,
      github: result.github,
      data: { ...result.data, caseStudies: cases },
      themeId,
      paletteId,
      mode,
      avatar,
      gallery,
    }),
    [result, cases, themeId, paletteId, mode, avatar, gallery]
  );

  const html = useMemo(() => buildPortfolioHTML(model), [model]);

  async function onAvatar(file) {
    if (file) setAvatar(await fileToDataUrl(file));
  }
  async function onGallery(files) {
    const arr = await Promise.all(Array.from(files || []).map(fileToDataUrl));
    setGallery((g) => [...g, ...arr].slice(0, 12));
  }
  async function onCaseImg(i, file) {
    if (!file) return;
    const url = await fileToDataUrl(file);
    setCases((cs) => cs.map((c, idx) => (idx === i ? { ...c, image: url } : c)));
  }
  function setCaseLink(i, val) {
    setCases((cs) => cs.map((c, idx) => (idx === i ? { ...c, link: val } : c)));
  }

  function download() {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || "portfolio"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function openLive() {
    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
  }

  async function publish() {
    setPublishing(true);
    setPubErr("");
    setPublished(null);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, slug: slugInput || undefined }),
      });
      const j = await res.json();
      if (!res.ok) setPubErr(j.error || "Publish failed");
      else setPublished(j);
    } catch {
      setPubErr("Could not reach the server.");
    }
    setPublishing(false);
  }

  function copyLink() {
    const link = published?.subdomainUrl || published?.url;
    if (link) navigator.clipboard?.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <div className="glow" />
      <Nav />
      <main className="editor wrap">
        <div className="resbar">
          <div>
            <h2>🎉 Your portfolio is ready</h2>
            <div className="url">
              {slug || "you"}.foliora.in
              {result.data.provider ? ` · written by ${result.data.provider}` : ""}
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-ghost" onClick={onBack}>↺ Edit inputs</button>
            <button className="btn btn-ghost" onClick={openLive}>👁 Preview</button>
            <button className="btn btn-ghost" onClick={download}>⬇ Download</button>
          </div>
        </div>

        {/* publish panel */}
        <div className="publish">
          {!published ? (
            <>
              <div className="pub-left">
                <b>🚀 Publish live</b>
                <span>Get a shareable link your client can open right now.</span>
              </div>
              <div className="pub-right">
                <div className="slug-field">
                  <input
                    value={slugInput}
                    onChange={(e) => setSlugInput(e.target.value)}
                    placeholder="your-name"
                    aria-label="Custom URL"
                  />
                  <span>.{SITE_DOMAIN || "…"}</span>
                </div>
                <button className="btn btn-primary" onClick={publish} disabled={publishing}>
                  {publishing ? <><span className="spin" /> Publishing…</> : "Publish →"}
                </button>
              </div>
              {pubErr && <p className="err" style={{ width: "100%" }}>{pubErr}</p>}
              {!SITE_DOMAIN && (
                <p className="note" style={{ width: "100%", margin: 0 }}>
                  No domain configured yet — your site still goes live at a <code>/p/…</code> link.
                </p>
              )}
            </>
          ) : (
            <div className="pub-done">
              <div>
                <b>✅ Live now</b>
                <a href={published.subdomainUrl || published.url} target="_blank" rel="noopener noreferrer">
                  {published.subdomainUrl || published.url} ↗
                </a>
                {published.subdomainUrl && (
                  <small>Also at <a href={published.url} target="_blank" rel="noopener noreferrer">{published.url}</a></small>
                )}
                <small>
                  {published.retentionDays > 0
                    ? `Auto-deletes on ${new Date(published.expiresAt).toLocaleDateString()} (${published.retentionDays} days).`
                    : "No expiry."}
                </small>
              </div>
              <div className="pub-actions">
                <button className="btn btn-ghost btn-sm" onClick={copyLink}>{copied ? "✓ Copied" : "Copy link"}</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setPublished(null)}>Publish another URL</button>
              </div>
            </div>
          )}
        </div>

        <div className="editor-grid">
          {/* ---- controls ---- */}
          <aside className="controls">
            <div className="tabs">
              <button className={tab === "design" ? "on" : ""} onClick={() => setTab("design")}>🎨 Design</button>
              <button className={tab === "images" ? "on" : ""} onClick={() => setTab("images")}>🖼 Images</button>
              <button className={tab === "links" ? "on" : ""} onClick={() => setTab("links")}>🔗 Projects</button>
            </div>

            {tab === "design" && (
              <>
                <div className="ctl-row">
                  <p className="ctl-label" style={{ margin: 0 }}>Choose a design</p>
                  <div className="mode-toggle" role="group" aria-label="Day or night mode">
                    <button className={mode === "light" ? "on" : ""} onClick={() => setMode("light")}>☀ Day</button>
                    <button className={mode === "dark" ? "on" : ""} onClick={() => setMode("dark")}>🌙 Night</button>
                  </div>
                </div>
                <div className="theme-list">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      className={`theme-card ${themeId === t.id ? "on" : ""}`}
                      onClick={() => chooseTheme(t.id)}
                    >
                      <span className={`theme-prev tp-${t.custom ? "custom" : t.id}`} />
                      <span className="theme-meta">
                        <b>{t.name}{t.custom ? <em className="cbadge">custom</em> : null}</b>
                        <small>{t.desc}</small>
                      </span>
                    </button>
                  ))}
                </div>

                <p className="ctl-label" style={{ marginTop: 22 }}>Color palette</p>
                <div className="swatches">
                  {PALETTES.map((p) => (
                    <button
                      key={p.id}
                      title={p.name}
                      className={`swatch ${paletteId === p.id ? "on" : ""}`}
                      style={{ background: `linear-gradient(110deg, ${p.accent}, ${p.accent2})` }}
                      onClick={() => setPaletteId(p.id)}
                    />
                  ))}
                </div>
              </>
            )}

            {tab === "images" && (
              <>
                <p className="ctl-label">Profile photo</p>
                <div className="img-row">
                  <div className="img-thumb" onClick={() => avatarRef.current?.click()}>
                    {avatar ? <img src={avatar} alt="avatar" /> : <span>＋</span>}
                  </div>
                  <div>
                    <button className="btn btn-ghost btn-sm" onClick={() => avatarRef.current?.click()}>Upload photo</button>
                    {avatar && <button className="btn btn-ghost btn-sm" onClick={() => setAvatar(null)}>Remove</button>}
                  </div>
                  <input ref={avatarRef} type="file" accept="image/*" hidden onChange={(e) => onAvatar(e.target.files[0])} />
                </div>

                <p className="ctl-label" style={{ marginTop: 22 }}>Gallery</p>
                <p className="ctl-hint">Add screenshots, photos, designs — shown in a grid with a lightbox.</p>
                <div className="gallery-edit">
                  {gallery.map((g, i) => (
                    <div className="g-thumb" key={i}>
                      <img src={g} alt="" />
                      <button onClick={() => setGallery((arr) => arr.filter((_, idx) => idx !== i))}>✕</button>
                    </div>
                  ))}
                  <div className="g-thumb add" onClick={() => galleryRef.current?.click()}>＋</div>
                </div>
                <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => onGallery(e.target.files)} />
              </>
            )}

            {tab === "links" && (
              <>
                <p className="ctl-label">Project links &amp; images</p>
                <p className="ctl-hint">Add a live demo URL and image to each project. Any URL inside the AI text is auto-linked too.</p>
                {cases.map((c, i) => (
                  <div className="proj-edit" key={i}>
                    <div className="pe-head">
                      <b>{c.title}</b>
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer">code ↗</a>}
                    </div>
                    <input
                      placeholder="https://your-live-demo.com"
                      value={c.link || ""}
                      onChange={(e) => setCaseLink(i, e.target.value)}
                    />
                    <div className="pe-img">
                      <div className="img-thumb sm" onClick={() => document.getElementById(`ci-${i}`)?.click()}>
                        {c.image ? <img src={c.image} alt="" /> : <span>＋</span>}
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => document.getElementById(`ci-${i}`)?.click()}>
                        {c.image ? "Change image" : "Add image"}
                      </button>
                      {c.image && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setCases((cs) => cs.map((x, idx) => idx === i ? { ...x, image: undefined } : x))}>Remove</button>
                      )}
                      <input id={`ci-${i}`} type="file" accept="image/*" hidden onChange={(e) => onCaseImg(i, e.target.files[0])} />
                    </div>
                  </div>
                ))}
              </>
            )}
          </aside>

          {/* ---- live preview ---- */}
          <div className="preview-pane">
            <div className="preview-bar">
              <span className="dots"><i /><i /><i /></span>
              <span className="purl">{slug || "you"}.foliora.in</span>
            </div>
            <iframe className="preview-frame" title="Live portfolio preview" srcDoc={html} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Nav() {
  return (
    <nav>
      <div className="wrap">
        <a className="brand" href="/"><span className="logo">F</span> Foliora</a>
        <div className="navlinks">
          <a href="#builder">Generate</a>
          <a href="#designs">Designs</a>
          <a href="https://pollinations.ai" target="_blank" rel="noopener noreferrer">Free AI</a>
        </div>
        <a className="btn btn-primary" href="#builder">Try it free</a>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="brand" style={{ justifyContent: "center", marginBottom: 10 }}>
          <span className="logo">F</span> Foliora
        </div>
        <p>Resume → GitHub → deployable portfolio. Built with free APIs. © 2026 Foliora · foliora.in</p>
      </div>
    </footer>
  );
}
