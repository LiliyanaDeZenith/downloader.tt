const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Readable}=require('stream');
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public'),DB=path.join(__dirname,'data','db.json');
let db={users:{},sessions:{},keys:{}};
if(fs.existsSync(DB))db=JSON.parse(fs.readFileSync(DB));
const save=()=>fs.writeFileSync(DB,JSON.stringify(db));
const rnd=n=>crypto.randomBytes(n).toString('hex');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const UA={'User-Agent':'Mozilla/5.0 (Linux; Android 10) Chrome/116 Mobile Safari/537.36'};

// antrean tikwm: kira-kira 1 request per detik
let chain=Promise.resolve();const cache=new Map();
function tikwm(ep,params){
  const run=chain.then(async()=>{
    const r=await fetch('https://www.tikwm.com/api/'+ep,{method:'POST',headers:UA,body:new URLSearchParams(params),signal:AbortSignal.timeout(20000)});
    const j=await r.json();
    if(j.code!==0)throw new Error(j.msg||'tikwm error');
    return j.data;
  });
  chain=run.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,1100)));
  return run;
}
const abs=u=>u&&new URL(u,'https://www.tikwm.com').href;
async function info(url){
  if(!/^https:\/\/([\w-]+\.)?tiktok\.com\//.test(url))throw new Error('Link TikTok tidak valid');
  const c=cache.get(url);if(c&&Date.now()-c.t<300000)return c.v;
  const d=await tikwm('',{url,hd:1});
  const v={id:d.id,title:d.title||'TikTok',cover:abs(d.cover),author:d.author?.unique_id||'',sd:abs(d.play),hd:abs(d.hdplay||d.play),mp3:abs(d.music),images:d.images||[]};
  if(cache.size>500)cache.clear();
  cache.set(url,{t:Date.now(),v});return v;
}
async function presets(q){
  const local=JSON.parse(fs.readFileSync(path.join(__dirname,'data','presets.json'))).filter(p=>(p.name+p.by).toLowerCase().includes(q.toLowerCase()));
  try{
    const d=await tikwm('feed/search',{keywords:'preset alight motion '+q,count:20,cursor:0});
    return local.concat((d.videos||[]).map(v=>{
      const l=(v.title||'').match(/https?:\/\/\S+/g)||[],by=v.author?.unique_id||'';
      return {name:v.title||'Preset',by,xml:l.find(x=>/\.xml/i.test(x)),link:l.find(x=>/alight/i.test(x)),tiktok:`https://www.tiktok.com/@${by}/video/${v.video_id}`};
    }));
  }catch(e){if(local.length)return local;throw e}
}
const send=(res,code,o)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const body=async req=>{let s='';for await(const c of req){s+=c;if(s.length>2e6)throw new Error('File terlalu besar')}return JSON.parse(s||'{}')};
const profile=n=>({name:n,banner:db.users[n].banner||''});

http.createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://x'),p=u.pathname,m=req.method,arg=k=>u.searchParams.get(k)||'';
  const token=(req.headers.authorization||'').slice(7);
  const me=Object.hasOwn(db.sessions,token)?db.sessions[token]:null;

  if(p==='/api/auth'&&m==='POST'){
    const {mode,user='',pass=''}=await body(req),n=String(user).toLowerCase();
    if(!/^[a-z][a-z0-9_.]{2,19}$/.test(n)||String(pass).length<6)throw new Error('Username 3-20 karakter, password minimal 6');
    const has=Object.hasOwn(db.users,n);
    if(mode==='register'){
      if(has)throw new Error('Username sudah dipakai');
      const salt=rnd(16);db.users[n]={salt,pass:hash(String(pass),salt)};
    }else if(!has||hash(String(pass),db.users[n].salt)!==db.users[n].pass)throw new Error('Username atau password salah');
    const t=rnd(32);db.sessions[t]=n;save();
    return send(res,200,{token:t,...profile(n)});
  }
  if(p.startsWith('/api/me')||p.startsWith('/api/keys')){
    if(!me)return send(res,401,{error:'Masuk dulu'});
    if(p==='/api/me'){
      if(m==='PUT'){
        const {banner=''}=await body(req);
        if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(banner))throw new Error('Gambar tidak valid');
        db.users[me].banner=banner;save();
      }
      if(m==='DELETE'){delete db.sessions[token];save();return send(res,200,{})}
      return send(res,200,profile(me));
    }
    const mine=()=>Object.entries(db.keys).filter(([,k])=>k.user===me).map(([id,k])=>({id,hint:k.hint}));
    if(m==='POST'){
      if(mine().length>=5)throw new Error('Maksimal 5 kunci');
      const key='stk_'+rnd(20);db.keys[sha(key)]={user:me,hint:key.slice(0,10)+'...'};save();
      return send(res,200,{key});
    }
    const id=p.split('/')[3];
    if(m==='DELETE'&&Object.hasOwn(db.keys,id)&&db.keys[id].user===me){delete db.keys[id];save()}
    return send(res,200,mine());
  }
  if(p==='/api/info')return send(res,200,await info(arg('url')));
  if(p==='/api/presets')return send(res,200,await presets(arg('q')));
  if(p==='/api/v1/download'){
    if(!Object.hasOwn(db.keys,sha(req.headers['x-api-key']||'')))return send(res,401,{error:'API key salah'});
    return send(res,200,await info(arg('url')));
  }
  if(p==='/api/dl'){
    const v=await info(arg('url')),q=['sd','mp3'].includes(arg('q'))?arg('q'):'hd';
    if(v.images.length&&q!=='mp3')throw new Error('Post foto belum didukung');
    const r=await fetch(v[q],{headers:UA});
    if(!r.ok)throw new Error('Gagal mengambil file');
    const h={'Content-Type':q==='mp3'?'audio/mpeg':'video/mp4','Content-Disposition':`attachment; filename="savetok-${v.id}-${q}.${q==='mp3'?'mp3':'mp4'}"`};
    if(r.headers.get('content-length'))h['Content-Length']=r.headers.get('content-length');
    res.writeHead(200,h);
    return Readable.fromWeb(r.body).on('error',()=>res.destroy()).pipe(res);
  }
  const f=path.join(PUB,decodeURIComponent(p==='/'?'/index.html':p));
  if(!f.startsWith(PUB+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return send(res,404,{error:'Tidak ditemukan'});
  const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.xml':'application/xml'};
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
}catch(e){res.headersSent?res.destroy():send(res,400,{error:e.message})}
}).listen(PORT,()=>console.log('SaveTok jalan di http://localhost:'+PORT));
