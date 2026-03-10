// Simple Node/Express proxy to create XUMM payloads server-side
// Usage: set environment variables XUMM_API_KEY and optionally XUMM_API_SECRET
// Run: node xumm-backend.js

// Converted to ESM imports for Node ESM mode
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dotenvResult = dotenv.config({ path: path.join(__dirname, '.env') });
if (dotenvResult.error) {
  console.warn('dotenv: no .env loaded from server/, falling back to process.env');
} else {
  console.log('dotenv: loaded .env from', path.join(__dirname, '.env'));
}

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Update CORS middleware to restrict allowed origins and add simple caching for /api/astro
// Replace previous app.use CORS block with restricted origins and caching support
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:8080',
  'http://127.0.0.1:5500',
  'https://astr0rac1e.netlify.app'
];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin) {
    // non-browser (curl, server-to-server) - allow
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    // Deny unknown origins by setting null - browsers will block
    res.setHeader('Access-Control-Allow-Origin', 'null');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Simple in-memory cache for astro endpoint (TTL ms)
const astroCache = { ts: 0, data: null };
const ASTRO_TTL = (process.env.ASTRO_TTL_SEC ? parseInt(process.env.ASTRO_TTL_SEC) : 60) * 1000;

const XUMM_API_URL = 'https://xumm.app/api/v1/platform/payload';
const XUMM_API_KEY = process.env.XUMM_API_KEY;
const XUMM_API_SECRET = process.env.XUMM_API_SECRET; // optional

if (!XUMM_API_KEY) {
  console.warn('Warning: XUMM_API_KEY is not set. Set process.env.XUMM_API_KEY to use this proxy securely.');
}

app.post('/api/xumm/payload', async (req, res) => {
  try {
    const { tx, memo } = req.body || {};
    if (!tx) return res.status(400).json({ error: 'Missing tx in body' });

    const headers = { 'Content-Type': 'application/json' };
    if (XUMM_API_KEY) headers['x-api-key'] = XUMM_API_KEY;
    if (XUMM_API_SECRET) headers['x-api-secret'] = XUMM_API_SECRET; // only if you know what you are doing

    const payload = { txjson: tx };
    if (memo) payload['memo'] = memo;

    const r = await axios.post(XUMM_API_URL, payload, { headers, timeout: 10000 });
    return res.json(r.data);
  } catch (e) {
    console.error('XUMM proxy error', e?.response?.data || e.message || e);
    const status = e?.response?.status || 500;
    return res.status(status).json({ error: 'XUMM proxy error', detail: e?.response?.data || e.message });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Minimal Ephemeris API for ASTRO front-end
// Adds GET /api/astro returning planets, moonData, aspects, events and signals
(function(){
  const RAD=Math.PI/180, DEG=180/Math.PI;
  function norm360(x){return ((x%360)+360)%360}
  function norm180(x){x=norm360(x);return x>180?x-360:x}
  function jd(d){
    const y=d.getUTCFullYear(),m=d.getUTCMonth()+1,day=d.getUTCDate();
    const h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
    let Y=y,M=m; if(M<=2){Y--;M+=12}
    const A=Math.floor(Y/100),B=2-A+Math.floor(A/4);
    return Math.floor(365.25*(Y+4716))+Math.floor(30.6001*(M+1))+day+h/24+B-1524.5;
  }
  function T(date){return (jd(date)-2451545.0)/36525}
  function sunLon(t){
    const L0=norm360(280.46646+36000.76983*t);
    const M=norm360(357.52911+35999.05029*t-0.0001537*t*t)*RAD;
    const C=(1.914602-0.004817*t-0.000014*t*t)*Math.sin(M)
           +(0.019993-0.000101*t)*Math.sin(2*M)
           +0.000289*Math.sin(3*M);
    return norm360(L0+C);
  }
  function moonLon(t){
    const L=norm360(218.3165+481267.8813*t);
    const M=norm360(357.5291+35999.0503*t)*RAD;
    const Mm=norm360(134.9634+477198.8676*t)*RAD;
    const D=norm360(297.8502+445267.1115*t)*RAD;
    const F=norm360(93.2720+483202.0175*t)*RAD;
    let lon=L;
    lon+= 6.2888*Math.sin(Mm);
    lon+= 1.2740*Math.sin(2*D-Mm);
    lon+= 0.6583*Math.sin(2*D);
    lon+= 0.2136*Math.sin(2*Mm);
    lon-= 0.1851*Math.sin(M);
    lon-= 0.1143*Math.sin(2*F);
    lon+= 0.0588*Math.sin(2*D-2*Mm);
    lon+= 0.0572*Math.sin(2*D-M-Mm);
    lon+= 0.0533*Math.sin(2*D+Mm);
    return norm360(lon);
  }
  const ORBITS={
    Mercury:{a:0.38710,  e:0.20563, i:7.005,  L0:252.250,  Ldot:149472.675, om:77.457,  Om:48.331},
    Venus:  {a:0.72333,  e:0.00677, i:3.395,  L0:181.980,  Ldot:58517.816,  om:131.563, Om:76.679},
    Mars:   {a:1.52368,  e:0.09341, i:1.850,  L0:355.433,  Ldot:19140.300,  om:336.060, Om:49.558},
    Jupiter:{a:5.20260,  e:0.04849, i:1.303,  L0:34.351,   Ldot:3034.906,   om:14.331,  Om:100.464},
    Saturn: {a:9.55491,  e:0.05551, i:2.489,  L0:50.077,   Ldot:1222.114,   om:93.057,  Om:113.665},
    Uranus: {a:19.2184,  e:0.04630, i:0.773,  L0:314.055,  Ldot:428.379,    om:173.005, Om:74.006},
    Neptune:{a:30.1104,  e:0.00946, i:1.770,  L0:304.348,  Ldot:218.459,    om:48.124,  Om:131.784},
    Pluto:  {a:39.5447,  e:0.24882, i:17.140, L0:238.929,  Ldot:145.181,    om:224.068, Om:110.307},
  };
  function kepler(M,e){let E=M;for(let i=0;i<50;i++){const dE=(M-(E-e*Math.sin(E)))/(1-e*Math.cos(E));E+=dE;if(Math.abs(dE)<1e-10)break}return E}
  function helio(orb,t){
    const M=norm360(orb.L0+orb.Ldot*t-orb.om)*RAD;
    const E=kepler(M,orb.e);
    const v=2*Math.atan2(Math.sqrt(1+orb.e)*Math.sin(E/2),Math.sqrt(1-orb.e)*Math.cos(E/2));
    const r=orb.a*(1-orb.e*Math.cos(E));
    const om=(orb.om-orb.Om)*RAD, Om=orb.Om*RAD, inc=orb.i*RAD;
    const u=v+om;
    const x=r*(Math.cos(Om)*Math.cos(u)-Math.sin(Om)*Math.sin(u)*Math.cos(inc));
    const y=r*(Math.sin(Om)*Math.cos(u)+Math.cos(Om)*Math.sin(u)*Math.cos(inc));
    return {x,y,r};
  }
  function planetLon(name,date){
    const t=T(date);
    if(name==='Sun') return sunLon(t);
    if(name==='Moon') return moonLon(t);
    const orb=ORBITS[name]; if(!orb) return 0;
    const earthOrb={a:1.00000,e:0.01671,i:0,L0:100.460,Ldot:36000.770,om:102.937,Om:0};
    const E=helio(earthOrb,t), P=helio(orb,t);
    const dx=P.x-E.x, dy=P.y-E.y;
    return norm360(Math.atan2(dy,dx)*DEG);
  }
  function isRetrograde(name,date){ if(name==='Sun'||name==='Moon') return false; const t0=planetLon(name,date); const t1=planetLon(name,new Date(date.getTime()+86400000)); let d=norm180(t1-t0); return d<0 }
  const SIGNS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const GLYPHS=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  function lonToSign(lon){const d=norm360(lon), si=Math.floor(d/30), deg=(d%30);return{sign:SIGNS[si],glyph:GLYPHS[si],deg:deg.toFixed(1),sIndex:si,raw:d}};
  const BODIES=[
    {name:'Sun',icon:'☀',color:'#f0d080'},
    {name:'Moon',icon:'☽',color:'#c0d4f0'},
    {name:'Mercury',icon:'☿',color:'#a090c0'},
    {name:'Venus',icon:'♀',color:'#f080a0'},
    {name:'Mars',icon:'♂',color:'#ff5544'},
    {name:'Jupiter',icon:'♃',color:'#e0a060'},
    {name:'Saturn',icon:'♄',color:'#a09060'},
    {name:'Uranus',icon:'♅',color:'#60e0e0'},
    {name:'Neptune',icon:'♆',color:'#4060ff'},
    {name:'Pluto',icon:'♇',color:'#806080'},
  ];
  const ASPECT_DEFS=[
    {name:'Conjunction', angle:0,   orb:8, sym:'☌', sig:'bull'},
    {name:'Sextile',     angle:60,  orb:5, sym:'⚹', sig:'bull'},
    {name:'Square',      angle:90,  orb:7, sym:'□', sig:'bear'},
    {name:'Trine',       angle:120, orb:7, sym:'△', sig:'bull'},
    {name:'Opposition',  angle:180, orb:7, sym:'☍', sig:'bear'},
    {name:'Quincunx',    angle:150, orb:3, sym:'⚻', sig:'neut'},
    {name:'Semi-Sextile',angle:30,  orb:2, sym:'⚺', sig:'neut'},
  ];
  function getAspects(planets){
    const res=[];
    for(let i=0;i<planets.length;i++){
      for(let j=i+1;j<planets.length;j++){
        const a=planets[i],b=planets[j]; let diff=Math.abs(a.raw-b.raw); if(diff>180) diff=360-diff;
        for(const asp of ASPECT_DEFS){ const orb=Math.abs(diff-asp.angle); if(orb<=asp.orb){ res.push({p1:a,p2:b,asp,orb:parseFloat(orb.toFixed(1)),tight:1-orb/asp.orb}); } }
      }
    }
    return res.sort((a,b)=>b.tight-a.tight);
  }
  function moonPhaseAngle(date){ const t=T(date); return norm360(moonLon(t)-sunLon(t)); }
  function getMoonData(angle){ let name,sig,cls,icon; if(angle<5||angle>=355){name='New Moon';icon='🌑';sig='NEUTRAL';cls='neut'} else if(angle<45){name='Waxing Crescent';icon='🌒';sig='BULLISH';cls='bull'} else if(angle<95){name='First Quarter';icon='🌓';sig='BULLISH';cls='bull'} else if(angle<135){name='Waxing Gibbous';icon='🌔';sig='BULLISH';cls='bull'} else if(angle<185){name='Full Moon';icon='🌕';sig='NEUTRAL';cls='neut'} else if(angle<225){name='Waning Gibbous';icon='🌖';sig='BEARISH';cls='bear'} else if(angle<275){name='Last Quarter';icon='🌗';sig='BEARISH';cls='bear'} else {name='Waning Crescent';icon='🌘';sig='BEARISH';cls='bear'} const illum=((1-Math.cos(angle*RAD))/2*100).toFixed(1); return {angle,name,icon,sig,cls,illum}; }
  function computeSignals(planets,moonData,aspects){
    const merc=planets.find(p=>p.name==='Mercury'); const mercSig=merc?.retro?'BEARISH':'BULLISH';
    const jup=planets.find(p=>p.name==='Jupiter'); let jupSig='NEUTRAL'; if(jup){ if(['Sagittarius','Pisces','Cancer','Taurus'].includes(jup.sign)){jupSig='BULLISH'} else if(['Gemini','Virgo','Capricorn'].includes(jup.sign)){jupSig='BEARISH'} }
    let aspSig='NEUTRAL'; if(aspects.length){aspSig=aspects[0].asp.sig.toUpperCase()}
    const bull=(moonData.sig==='BULLISH'?2:0)+(mercSig==='BULLISH'?1:0)+(jupSig==='BULLISH'?2:0)+(aspSig==='BULLISH'?2:0);
    const bear=(moonData.sig==='BEARISH'?2:0)+(mercSig==='BEARISH'?2:0)+(jupSig==='BEARISH'?1:0)+(aspSig==='BEARISH'?2:0);
    let overall='NEUTRAL'; if(bull>bear+1) overall='BULLISH'; else if(bear>bull+1) overall='BEARISH';
    return {overall,moonSig:moonData.sig,mercSig,jupSig,aspSig};
  }
  function getEvents(now){ const events=[]; const used=new Set(); for(let d=1;d<=32;d++){ const t=new Date(now.getTime()+d*86400000); const tp=new Date(now.getTime()+(d-1)*86400000); if(!used.has('fm')){ const a=moonPhaseAngle(t), ap=moonPhaseAngle(tp); if(ap<180&&a>=180){ used.add('fm'); events.push({name:'Full Moon',date:t}) } } if(!used.has('nm')){ const a=moonPhaseAngle(t), ap=moonPhaseAngle(tp); if(ap>350&&a<10||ap>330&&a<ap-200){ used.add('nm'); events.push({name:'New Moon',date:t}) } } if(events.length>=6) break } return events }

  app.get('/api/astro', (req, res) => {
    try{
      const now = new Date();
      // Return cached if fresh
      if (astroCache.data && (Date.now() - astroCache.ts) < ASTRO_TTL) {
        return res.json({ ok: true, cached: true, age_ms: Date.now() - astroCache.ts, ...(astroCache.data) });
      }

      const planets = BODIES.map(b => {
        const lon = planetLon(b.name, now);
        const info = lonToSign(lon);
        const retro = isRetrograde(b.name, now);
        return { ...b, ...info, retro, raw: parseFloat(info.raw) };
      });
      const moonAngle = moonPhaseAngle(now);
      const moonData = getMoonData(moonAngle);
      const aspects = getAspects(planets);
      const sig = computeSignals(planets, moonData, aspects);
      const events = getEvents(now);

      const payload = { now, planets, moonData, aspects, sig, events };
      astroCache.ts = Date.now();
      astroCache.data = payload;
      return res.json({ ok: true, cached: false, age_ms: 0, ...payload });
    }catch(err){
      console.error('astro api err',err);
      return res.status(500).json({ok:false,error:err.message||err});
    }
  });
})();
app.listen(port, () => console.log(`XUMM backend running on http://localhost:${port}`));
