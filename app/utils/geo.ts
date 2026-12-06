export type GeoPoint={lat:number;lng:number};
export type PolygonMetrics={sqMeters:number;acres:number;hectares:number;cents:number;perimeterMeters:number};
const EARTH_RADIUS_M=6371008.8;
export function polygonMetrics(points:GeoPoint[]):PolygonMetrics{
 if(points.length<3)return{sqMeters:0,acres:0,hectares:0,cents:0,perimeterMeters:0};
 const ring=points.length>2&&points[0].lat===points[points.length-1].lat&&points[0].lng===points[points.length-1].lng?points.slice(0,-1):points;
 if(ring.length<3)return{sqMeters:0,acres:0,hectares:0,cents:0,perimeterMeters:0};
 const lat0=ring.reduce((s,p)=>s+p.lat,0)/ring.length*Math.PI/180;
 const xy=ring.map(p=>({x:EARTH_RADIUS_M*p.lng*Math.PI/180*Math.cos(lat0),y:EARTH_RADIUS_M*p.lat*Math.PI/180}));
 let twiceArea=0,perimeterMeters=0;
 for(let i=0;i<xy.length;i++){const a=xy[i],b=xy[(i+1)%xy.length];twiceArea+=a.x*b.y-b.x*a.y;const dLat=(ring[(i+1)%ring.length].lat-ring[i].lat)*Math.PI/180;const dLng=(ring[(i+1)%ring.length].lng-ring[i].lng)*Math.PI/180;const h=Math.sin(dLat/2)**2+Math.cos(ring[i].lat*Math.PI/180)*Math.cos(ring[(i+1)%ring.length].lat*Math.PI/180)*Math.sin(dLng/2)**2;perimeterMeters+=2*EARTH_RADIUS_M*Math.asin(Math.sqrt(h));}
 const sqMeters=Math.abs(twiceArea)/2;return{sqMeters,acres:sqMeters/4046.8564224,hectares:sqMeters/10000,cents:sqMeters/40.468564224,perimeterMeters};
}
export function polygonAreaSqMeters(coordinates:number[][][]):number{const ring=coordinates?.[0]??[];return polygonMetrics(ring.map(([lng,lat])=>({lat:Number(lat),lng:Number(lng)}))).sqMeters;}
