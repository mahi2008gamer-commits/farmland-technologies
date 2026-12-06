"use client";
import { useState } from "react";
export default function HeroSection(){
 const [tab,setTab]=useState<"satellite"|"records">("satellite");
 return <section className="hero" id="home"><div className="hero-grid">
  <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> AGRICULTURAL CREDIT &amp; LAND VERIFICATION</div>
   <h1>Better land review.<br/><em>Clearer</em> credit decisions.</h1>
   <p className="hero-lede">A practical workspace for parcel mapping, revenue-record cross-checks and satellite observations. Each item is labelled by source and verification status.</p>
   <div className="hero-actions"><a className="button button-light" href="#land-search">Start Parcel Review <span aria-hidden="true">↗</span></a><a className="text-link" href="#banking">View Sample Dossier <span>↘</span></a></div>
   <div className="hero-proof"><span className="proof-icon">✓</span><span><strong>Source-aware by design</strong><small>Distinguish mapped evidence from official records that still require confirmation.</small></span></div>
  </div>
  <div className="hero-visual sample-verification-card"><div className="visual-topline"><span>SAMPLE VERIFICATION DOSSIER</span><span>AP · INDIA</span></div>
   <div className="sample-dossier-heading"><div><small>VILLAGE · DISTRICT</small><strong>Pedakakani · Guntur</strong></div><div><small>SURVEY SUB-DIVISION</small><strong className="mono">142/2A</strong></div></div>
   <div className="sample-dossier-grid"><div><small>EXTENT</small><strong>4.20 Acres</strong></div><div><small>REFERENCE</small><strong>FT-AP-1422A</strong></div></div>
   <div className="sample-tabs" role="tablist" aria-label="Sample dossier detail"><button type="button" role="tab" aria-selected={tab==="satellite"} className={tab==="satellite"?"active":""} onClick={()=>setTab("satellite")}>Satellite Summary</button><button type="button" role="tab" aria-selected={tab==="records"} className={tab==="records"?"active":""} onClick={()=>setTab("records")}>Record Checklist</button></div>
   {tab==="satellite"?<div className="sample-metrics"><div><small>NDVI</small><strong className="mono">0.68</strong><span className="metric-track"><i style={{width:"68%"}}/></span></div><div><small>NDWI</small><strong className="mono">0.12</strong><span className="metric-track amber"><i style={{width:"12%"}}/></span></div><p>Illustrative Sentinel-2 L2A indicators. Not a live scene or a crop-yield assessment.</p></div>:<div className="sample-checklist"><p><span className="pending-dot"/> 1-B / Khata · pending source review</p><p><span className="pending-dot"/> Adangal / Pahani · pending source review</p><p><span className="pending-dot"/> FMB boundary · field confirmation required</p></div>}
   <div className="sample-card-foot"><span>ILLUSTRATIVE SAMPLE · NOT A GOVERNMENT EXTRACT</span><span>01 / 01</span></div>
  </div>
 </div><div className="hero-bottom"><span>REVENUE RECORDS</span><span>CADASTRAL ALIGNMENT</span><span>EARTH OBSERVATION</span><span>LENDER AUDIT TRAILS</span></div></section>;
}
