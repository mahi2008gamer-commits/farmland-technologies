"use client";

import { useEffect, useState } from "react";

const features = [
  { number: "01", title: "Land intelligence", copy: "Bring parcel context, terrain signals and field information into one clear view.", tag: "PARCEL CONTEXT", icon: "⌁" },
  { number: "02", title: "Satellite insights", copy: "Turn earth-observation indicators into a more useful picture of changing farmland.", tag: "EARTH OBSERVATION", icon: "◉" },
  { number: "03", title: "Decision-ready reports", copy: "Make complex land information easier to understand, review and share.", tag: "CLEAR REPORTING", icon: "▤" }
];

const steps = [
  { n: "01", title: "Map the parcel", copy: "Start with a land parcel and its available location and boundary information." },
  { n: "02", title: "Read the signals", copy: "Bring together relevant land, vegetation and water indicators as data becomes available." },
  { n: "03", title: "Understand the picture", copy: "Review a structured summary that helps people ask better questions and plan next steps." }
];

export default function Home() {
  const [flight, setFlight] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min((now - start) / 14500, 1);
      setFlight(elapsed);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <main className="site-shell" style={{ "--flight": flight } as React.CSSProperties}>
      <nav className="nav-wrap">
        <a className="brand-lockup" href="#top" aria-label="Farmland Technologies home">
          <span className="brand-symbol"><span /></span>
          <span className="brand-name">farmland<span>technologies</span></span>
        </a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button>
        <div className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          <a href="#platform" onClick={() => setMenuOpen(false)}>Platform</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#insights" onClick={() => setMenuOpen(false)}>Insights</a>
          <a className="nav-cta" href="#contact" onClick={() => setMenuOpen(false)}>Explore the platform <span>↗</span></a>
        </div>
      </nav>

      <section className="hero section-pad" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> AGRICULTURE, SEEN DIFFERENTLY</div>
          <h1>Better land<br/>decisions start<br/>with <em>better insight.</em></h1>
          <p className="hero-lede">A clearer view of agricultural land. Farmland Technologies brings land context, satellite signals and structured reporting together to support more informed decisions.</p>
          <div className="hero-actions">
            <a className="button button-dark" href="#platform">Discover the platform <span>↗</span></a>
            <a className="text-link" href="#how-it-works">See how it works <span>↓</span></a>
          </div>
          <div className="hero-proof"><div className="proof-avatars"><i>F</i><i>+</i><i>◎</i></div><span>Land intelligence for a changing world</span></div>
        </div>

        <div className="hero-scene" data-layer="hero-visual">
          <div className="scene-glow" />
          <div className="scene-image" />
          <div className="scene-grid" />
          <div className="map-card float-card" data-layer="parcel-card">
            <div className="map-card-top"><span>PARCEL OVERVIEW</span><span className="live-label"><i /> SAMPLE</span></div>
            <div className="parcel-map">
              <svg viewBox="0 0 440 270" role="img" aria-label="Illustrative agricultural parcel map">
                <defs><pattern id="fieldGrid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="#d5e2d1" strokeWidth="1"/></pattern></defs>
                <rect width="440" height="270" fill="#e8eee1"/><rect width="440" height="270" fill="url(#fieldGrid)"/>
                <path d="M-10 200 C90 165 125 245 220 200 S350 175 460 125" stroke="#fff" strokeWidth="15" fill="none"/>
                <path d="M54 42 L174 25 L215 105 L182 218 L64 204 L28 116Z" fill="#b5d39a" stroke="#fff" strokeWidth="5"/>
                <path d="M218 34 L360 48 L415 142 L332 230 L195 204 L215 105Z" fill="#92bd79" stroke="#fff" strokeWidth="5"/>
                <path d="M54 42 L174 25 L215 105 L182 218 L64 204 L28 116Z" fill="none" stroke="#315f3e" strokeWidth="2" strokeDasharray="6 5"/>
                <path d="M218 34 L360 48 L415 142 L332 230 L195 204 L215 105Z" fill="none" stroke="#315f3e" strokeWidth="2" strokeDasharray="6 5"/>
                <circle cx="220" cy="132" r="8" fill="#f9fbf7" stroke="#315f3e" strokeWidth="3"/>
                <text x="220" y="157" textAnchor="middle" fill="#294a31" fontSize="11" fontWeight="700">SAMPLE PARCEL</text>
              </svg>
              <span className="map-coordinate">16°18' N&nbsp; · &nbsp;80°26' E</span>
            </div>
            <div className="map-card-bottom"><div><small>LAND COVER</small><strong>Mixed cropland</strong></div><div><small>DATA STATUS</small><strong><b className="status-dot" /> Illustrative</strong></div></div>
          </div>
          <div className="insight-chip chip-top" data-layer="hero-chip"><span className="chip-icon">◌</span><div><small>EARTH OBSERVATION</small><strong>Vegetation signals</strong></div><span className="chip-arrow">↗</span></div>
          <div className="insight-chip chip-bottom" data-layer="hero-chip"><span className="chip-icon">⌖</span><div><small>LAND CONTEXT</small><strong>Parcel-level view</strong></div><span className="chip-arrow">↗</span></div>
          <div className="hero-stamp" data-layer="hero-stamp"><span>F</span><small>INSIGHT<br/>INTO ACTION</small></div>
        </div>
        <div className="hero-bottomline"><span>01 / LAND INTELLIGENCE</span><span>BUILT FOR THE PEOPLE WHO WORK WITH LAND</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>

      <section className="intro-band section-pad" id="platform">
        <div className="section-kicker">A NEW PERSPECTIVE</div>
        <div className="intro-grid">
          <h2>Land is more than<br/>a boundary. It’s a <em>living system.</em></h2>
          <div><p>Understanding farmland means looking beyond a single data point. Location, land characteristics, vegetation and water signals all contribute to a richer picture.</p><p>Our platform is being shaped to make those layers easier to explore — with clarity, context and responsible use of data at its core.</p><a className="underlined-link" href="#how-it-works">Explore our approach <span>↗</span></a></div>
        </div>
      </section>

      <section className="platform-section section-pad" id="insights">
        <div className="section-head">
          <div><div className="section-kicker">THE PLATFORM</div><h2>From scattered signals<br/>to a <em>clearer picture.</em></h2></div>
          <p>One connected experience for exploring agricultural land — designed to make complex information feel more approachable.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => <article className="feature-card" data-layer="feature-card" key={feature.number}>
            <div className="feature-top"><span>{feature.number} / 03</span><span className="feature-icon">{feature.icon}</span></div>
            <div className="feature-art">
              {feature.number === "01" ? <div className="art-parcel"><span/><span/><span/><i/></div> : feature.number === "02" ? <div className="art-satellite"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="earth-disc">F</div><i/></div> : <div className="art-report"><div/><div/><div/><div/><b>FT.</b></div>}
            </div>
            <div className="feature-tag">{feature.tag}</div><h3>{feature.title}</h3><p>{feature.copy}</p><a href="#how-it-works" aria-label={`Learn about ${feature.title}`}>↗</a>
          </article>)}
        </div>
      </section>

      <section className="landscape-section">
        <div className="landscape-photo" data-layer="landscape-photo" />
        <div className="landscape-overlay" />
        <div className="landscape-content section-pad"><div className="section-kicker light-kicker">THE BIGGER PICTURE</div><h2>Grounded in the land.<br/><em>Guided by insight.</em></h2><p>Technology should help people see the bigger picture — not add another layer of complexity.</p><a className="button button-light" href="#contact">Our vision <span>↗</span></a></div>
        <div className="landscape-caption">AGRICULTURAL LANDSCAPES · VISUAL FOR REPRESENTATION</div>
      </section>

      <section className="workflow-section section-pad" id="how-it-works">
        <div className="section-head workflow-head"><div><div className="section-kicker">A SIMPLE FLOW</div><h2>Clarity, at every<br/><em>step of the journey.</em></h2></div><p>Designed around a straightforward workflow that keeps the land parcel at the centre.</p></div>
        <div className="steps-list">{steps.map((step) => <article className="step-row" data-layer="workflow-step" key={step.n}><span className="step-number">{step.n}</span><h3>{step.title}</h3><p>{step.copy}</p><span className="step-mark">↗</span></article>)}</div>
      </section>

      <section className="responsibility-section section-pad">
        <div className="responsibility-card">
          <div className="responsibility-visual"><div className="ring ring-one"/><div className="ring ring-two"/><div className="ring-core"><span>F</span></div><div className="ring-caption">DATA WITH CONTEXT</div></div>
          <div className="responsibility-copy"><div className="section-kicker">BUILT WITH RESPONSIBILITY</div><h2>Useful insight.<br/><em>Honest about the data.</em></h2><p>Trust starts with transparency. This prototype uses illustrative sample information and is not connected to live government land records, bank databases or satellite processing services.</p><div className="responsibility-points"><span><i>✓</i> Clear data provenance</span><span><i>✓</i> No invented verification</span><span><i>✓</i> Human-led decisions</span></div></div>
        </div>
      </section>

      <section className="contact-section section-pad" id="contact">
        <div className="contact-orb orb-one"/><div className="contact-orb orb-two"/>
        <div className="section-kicker light-kicker">FARMLAND TECHNOLOGIES</div>
        <h2>See the land.<br/><em>Understand the opportunity.</em></h2>
        <p>We’re building a more thoughtful way to explore agricultural land intelligence.</p>
        <a className="button button-light" href="mailto:hello@farmlandtechnologies.in">Start a conversation <span>↗</span></a>
        <div className="closing-line"><span>Growing smarter. Building a more resilient agricultural future.</span><em>Rooted in innovation.</em></div>
      </section>

      <footer className="footer section-pad">
        <a className="brand-lockup footer-brand" href="#top"><span className="brand-symbol"><span/></span><span className="brand-name">farmland<span>technologies</span></span></a>
        <p>Land intelligence for a more informed tomorrow.</p>
        <span>© 2026 Farmland Technologies. Prototype experience.</span>
      </footer>
    </main>
  );
}
