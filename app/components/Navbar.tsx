"use client";
export default function Navbar(){
  return <nav className="site-nav" aria-label="Primary navigation">
    <a className="wordmark" href="#home" aria-label="Farmland Technologies home"><span className="mark">F</span><span className="wordmark-copy"><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span></a>
    <div className="nav-links"><a href="#land-search">Workspace</a><a href="#workflow">Methodology</a><a href="#sources">Record Portals</a><a href="#banking">For Lenders</a></div>
    <span className="nav-status">Field Preview · Sentinel-2 L2A</span>
    <a className="nav-cta" href="#land-search">Open Workspace <span aria-hidden="true">↗</span></a>
  </nav>;
}
