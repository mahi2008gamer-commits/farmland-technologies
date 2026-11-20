import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process";
const STATS_URL = "https://sh.dataspace.copernicus.eu/api/v1/statistics";

async function getToken() {
  const id = process.env.COPERNICUS_CLIENT_ID;
  const secret = process.env.COPERNICUS_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Copernicus API credentials are not configured in this Vercel environment. Add COPERNICUS_CLIENT_ID and COPERNICUS_CLIENT_SECRET.");
  const body = new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret });
  const response = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, cache: "no-store" });
  if (!response.ok) throw new Error("Copernicus authentication failed. Check the OAuth client credentials.");
  const data = await response.json();
  return data.access_token as string;
}

const indexEvalscript = `//VERSION=3
function setup(){return {input:[{bands:["B03","B04","B08","dataMask"]}],output:[{id:"indices",bands:3,sampleType:"FLOAT32"}]};}
function evaluatePixel(s){
 const ndvi=(s.B08-s.B04)/(s.B08+s.B04+1e-6);
 const ndwi=(s.B03-s.B08)/(s.B03+s.B08+1e-6);
 return [ndvi,ndwi,s.dataMask];
}`;

const rgbEvalscript = `//VERSION=3
function setup(){return {input:[{bands:["B02","B03","B04","dataMask"]}],output:{bands:4,sampleType:"AUTO"}};}
function evaluatePixel(s){
 if(s.dataMask===0)return [0,0,0,0];
 return [2.5*s.B04,2.5*s.B03,2.5*s.B02,1];
}`;

export async function POST(request: NextRequest) {
 try {
  const body = await request.json();
  const latitude = Number(body.latitude), longitude = Number(body.longitude);
  if (!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude < -90||latitude > 90||longitude < -180||longitude > 180)
   return NextResponse.json({message:"Valid latitude and longitude are required."},{status:400});
  const token = await getToken();
  const delta = 0.0015;
  const bbox = [longitude-delta, latitude-delta, longitude+delta, latitude+delta];
  const from = new Date(Date.now()-45*24*60*60*1000).toISOString();
  const to = new Date().toISOString();
  const headers = { Authorization: "Bearer "+token, "Content-Type":"application/json" };
  const commonData = { type:"sentinel-2-l2a", dataFilter:{timeRange:{from,to},maxCloudCoverage:35,mosaickingOrder:"leastCC"} };
  const [imageResponse, statsResponse] = await Promise.all([
   fetch(PROCESS_URL,{method:"POST",headers,cache:"no-store",body:JSON.stringify({
    input:{bounds:{bbox,properties:{crs:"http://www.opengis.net/def/crs/EPSG/0/4326"}},data:[commonData]},
    output:{width:512,height:512,responses:[{identifier:"default",format:{type:"image/png"}}]},
    evalscript:rgbEvalscript
   })}),
   fetch(STATS_URL,{method:"POST",headers,cache:"no-store",body:JSON.stringify({
    input:{bounds:{bbox,properties:{crs:"http://www.opengis.net/def/crs/EPSG/0/4326"}},data:[commonData]},
    aggregation:{timeRange:{from,to},aggregationInterval:{of:"P1D"},resx:10,resy:10},
    calculations:{indices:{evalscript:indexEvalscript}}
   })})
  ]);
  if(!imageResponse.ok){const t=await imageResponse.text();throw new Error("Sentinel-2 imagery request failed ("+imageResponse.status+"): "+t.slice(0,220));}
  if(!statsResponse.ok){const t=await statsResponse.text();throw new Error("NDVI/NDWI statistics request failed ("+statsResponse.status+"): "+t.slice(0,220));}
  const imageBuffer=Buffer.from(await imageResponse.arrayBuffer());
  const stats=await statsResponse.json();
  const samples=stats.data||[];
  const valid=samples.filter((x:any)=>x.outputs?.indices?.bands?.B0?.stats?.mean!==undefined || x.outputs?.indices?.bands?.B1?.stats?.mean!==undefined);
  const latest=valid[valid.length-1]||samples[samples.length-1];
  const bands=latest?.outputs?.indices?.bands||{};
  const values=Object.values(bands) as any[];
  const ndviValue=values[0]?.stats?.mean;
  const ndwiValue=values[1]?.stats?.mean;
  const date=latest?.interval?.from||latest?.interval?.to||null;
  const cloud=latest?.outputs?.indices?.bands?.B2?.stats?.mean;
  const fmt=(v:any)=>typeof v==="number"&&Number.isFinite(v)?Number(v.toFixed(3)):null;
  return NextResponse.json({
   latitude,longitude,image:"data:image/png;base64,"+imageBuffer.toString("base64"),
   ndvi:fmt(ndviValue),ndwi:fmt(ndwiValue),
   ndviLabel:ndviValue==null?"No valid observation":ndviValue<0.2?"Sparse vegetation":ndviValue<0.5?"Moderate vegetation":"Dense vegetation",
   ndwiLabel:ndwiValue==null?"No valid observation":ndwiValue>0.3?"Water signal detected":ndwiValue>0?"Moisture signal":"Low water signal",
   acquisitionDate:date?new Date(date).toISOString().slice(0,10):"Recent scene (date unavailable)",
   cloudCover:cloud==null?null:fmt(cloud*100),
   source:"Copernicus Data Space Ecosystem · Sentinel-2 L2A",
   note:"Cloud-filtered 45-day search; 10 m statistical aggregation."
  });
 } catch(error) {
  const message=error instanceof Error?error.message:"Satellite service request failed.";
  return NextResponse.json({message},{status:503});
 }
}
