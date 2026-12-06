"use client";
import { useMemo, useState } from "react";
import { SAMPLE_PARCEL } from "../data/locations";
import { polygonMetrics } from "../utils/geo";
type Point={lat:number;lng:number};
export default function LandMap({onChange}:{onChange?:(points:Point[])=>void}){
 const [points,setPoints]=useState<Point[]>(SAMPLE_PARCEL.coordinates.slice(0,-1).map(([lng,lat])=>({lat,lng})));
 const [base,setBase]=useState<"satellite"|"street">("satellite");
 const metrics=useMemo(()=>polygonMetrics(points),[points]);
 const commit=(next:Point[])=>{setPoints(next);onChange?.(next)};
 const addPoint=()=>{const last=points[points.length-1]??{lat:SAMPLE_PARCEL.center.lat,lng:SAMPLE_PARCEL.center.lon};commit([...points,{lat:last.lat+0.0003,lng:last.lng+0.0003}]);};
 const vertices=points.map((p,i)=>({x:55+(i%2)*290,y:45+Math.floor(i/2)*130}));
 return <section className="land-map-card"><div className="land-map-heading"><div><span className="step-label">WGS84 PARCEL VIEW</span><h3>Boundary workspace</h3></div><div className="map-base-toggle"><button type="button" className={base==="satellite"?"active":""} onClick={()=>setBase("satellite")}>Satellite</button><button type="button" className={base==="street"?"active":""} onClick={()=>setBase("street")}>Street</button></div></div><div className={"land-map-container "+base}><svg viewBox="0 0 400 280" role="img" aria-label="Illustrative parcel polygon map"><path d="M0 70H400M0 140H400M0 210H400M80 0V280M160 0V280M240 0V280M320 0V280" stroke="currentColor" opacity=".12" strokeDasharray="3 5"/><polygon points={vertices.map(v=>v.x+","+v.y).join(" ")} fill="#16653425" stroke="#166534" strokeWidth="3"/>{vertices.map((v,i)=><g key={i}><circle cx={v.x} cy={v.y} r="11" fill="#fff" stroke="#166534" strokeWidth="2"/><text x={v.x} y={v.y+4} textAnchor="middle" fontSize="10" fill="#0F291E">{i+1}</text></g>)}</svg><span className="map-preview-label">SAMPLE PARCEL · NOT A CADASTRAL EXTRACT</span></div><div className="land-map-actions"><button type="button" onClick={addPoint}>Add vertex</button><button type="button" disabled={!points.length} onClick={()=>commit(points.slice(0,-1))}>Undo last point</button><button type="button" onClick={()=>commit([])}>Reset</button><strong className="mono">{metrics.acres.toFixed(3)} acres · {metrics.hectares.toFixed(3)} ha · {metrics.cents.toFixed(1)} cents</strong></div></section>;
}
