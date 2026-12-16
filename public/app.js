const $=s=>document.querySelector(s);
const load=(k,d)=>{try{return JSON.parse(localStorage[k])}catch{return d}};
const put=(k,v)=>localStorage[k]=JSON.stringify(v);
let lang=load('lang','id'),theme=load('theme','light'),auto=load('auto',false),token=load('token','');
const t=(id,en)=>lang==='en'?en:id;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const links=s=>s.match(/https:\/\/[\w.-]*tiktok\.com\/\S+/g)||[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function toast(m){const e=$('#toast');e.textContent=m;e.style.display='block';clearTimeout(e.t);e.t=setTimeout(()=>e.style.display='none',3500)}
const run=fn=>fn().catch(e=>toast(e.message));
async function api(url,method='GET',data){
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token},body:data&&JSON.stringify(data)});
  const j=await r.json();if(!r.ok)throw new Error(j.error);return j;
}
async function download(url,q){
  const v=await api('/api/info?url='+encodeURIComponent(url));
  if(v.images.length&&q!=='mp3')throw new Error(t('Post foto belum didukung','Photo posts are not supported yet'));
  const a=document.createElement('a');
  a.href=`/api/dl?q=${q}&url=${encodeURIComponent(url)}`;a.download='';
  document.body.append(a);a.click();a.remove();
  put('history',[{url,q,title:v.title,author:v.author,cover:v.cover},...load('history',[]).filter(x=>x.url!==url)].slice(0,200));
  return v;
}
const row=(v,extra='')=>`<div class="item"><img class="th" src="${esc(v.cover)}" alt=""><div><p>${esc(v.title)}</p><small>@${esc(v.author)}</small></div>${extra}</div>`;
async function single(text,q){
  const url=links(text)[0];
  if(!url)throw new Error(t('Itu bukan link TikTok','That is not a TikTok link'));
  const out=$('#out');out.textContent=t('Memproses...','Processing...');
  try{out.innerHTML=row(await download(url,q))}catch(e){out.textContent=e.message}
}

const faq=(q,a)=>`<details><summary>${q}</summary><p>${a}</p></details>`;
const help=()=>faq(t('Cara gunakan','How to use'),t('Di TikTok ketuk Bagikan lalu Salin link. Tempel di tab Download dan pilih kualitas. Batch: satu link per baris. Artefak: unduh ulang video lama.','In TikTok tap Share, then Copy link. Paste it on the Download tab and pick a quality. Batch: one link per line. Artifacts: download old videos again.'))
+faq('FAQ',t('<b>Gratis?</b> Ya.<br><b>No watermark?</b> Ya. 1080p dan 720p mengikuti file sumber; video beresolusi rendah tidak diperbesar.<br><b>Data aman?</b> Riwayat ada di browser ini, password disimpan dalam bentuk hash, link yang ditempel dikirim ke tikwm.com.','<b>Free?</b> Yes.<br><b>No watermark?</b> Yes. 1080p and 720p follow the source file; low-resolution videos are not upscaled.<br><b>Is my data safe?</b> History stays in this browser, passwords are hashed, pasted links are sent to tikwm.com.'))
+faq('Troubleshooting',t('<b>Link gagal:</b> pastikan videonya publik, tunggu sebentar, coba lagi.<br><b>Mentok 0%:</b> batalkan, ulangi, ganti jaringan atau pilih 720p.<br><b>Tombol tempel nggak jalan:</b> butuh HTTPS atau localhost, dan izin clipboard. Tempel manual saja.<br><b>Login gagal:</b> username 3-20 karakter diawali huruf, password minimal 6.<br><b>Batch cuma 1 file:</b> izinkan "multiple downloads" di browser.','<b>Link fails:</b> make sure the video is public, wait a moment, retry.<br><b>Stuck at 0%:</b> cancel, retry, switch network or choose 720p.<br><b>Paste button does nothing:</b> it needs HTTPS or localhost and clipboard permission. Paste by hand.<br><b>Login fails:</b> username 3-20 characters starting with a letter, password at least 6.<br><b>Batch saves 1 file only:</b> allow multiple downloads in your browser.'))
+faq('Sponsor',t('Mau jadi sponsor? DM TikTok @liliyana.chan.','Want to sponsor? DM @liliyana.chan on TikTok.'));

const pages={
'':()=>`<h2>${t('Simpan video TikTok','Save TikTok videos')}</h2>
<input id="url" placeholder="${t('Tempel link TikTok di sini','Paste a TikTok link here')}">
<div class="row"><button data-a="paste">${t('Tempel','Paste')}</button><button data-a="auto">Auto Download: ${auto?'ON':'OFF'}</button></div>
<div class="row"><button class="pri" data-a="go" data-q="hd">MP4 1080p</button><button data-a="go" data-q="sd">MP4 720p</button><button data-a="go" data-q="mp3">MP3</button></div><div id="out"></div>`,
batch:()=>`<h2>Batch</h2><textarea id="many" rows="7" placeholder="${t('Satu link per baris','One link per line')}"></textarea><button class="pri" data-a="batch">${t('Download semua','Download all')}</button><div id="out"></div>`,
luxe:()=>`<h2>Luxe</h2><input id="q" placeholder="${t('Nama preset, mis. jedag jedug','Preset name, e.g. slow motion')}"><button class="pri" data-a="find">${t('Cari preset','Search presets')}</button><div id="out"></div>`,
artefak:()=>`<h2>${t('Artefak','Artifacts')}</h2>`+(load('history',[]).map((x,i)=>row(x,`<button data-a="again" data-i="${i}">${t('Unduh lagi','Download again')}</button>`)).join('')||`<p>${t('Belum ada video. Download satu dulu.','No videos yet. Download one first.')}</p>`),
settings:()=>`<h2>${t('Akun','Account')}</h2><div id="acc"></div>
<div class="item"><div><p>@liliyana.chan</p><small>${t('TikTok developer','Developer on TikTok')}</small></div><button data-a="copy">${t('Salin','Copy')}</button></div>
<h2>${t('Tampilan','Appearance')}</h2><div class="row"><button data-a="theme">${theme==='dark'?'Light mode':'Dark mode'}</button><button data-a="lang">${lang==='id'?'English':'Bahasa Indonesia'}</button></div>
<h2>Developer</h2><p>API Keys Downloader</p><button data-a="newkey">${t('Buat kunci API','Create API key')}</button><div id="keys"></div>
<h2>${t('Bantuan','Help')}</h2>${help()}
<h2>${t('Tentang SaveTok','About SaveTok')}</h2><p>${t('SaveTok 1.0, downloader TikTok tanpa watermark lewat tikwm.com. Tidak berafiliasi dengan TikTok. Hargai karya kreator.','SaveTok 1.0, a no-watermark TikTok downloader using tikwm.com. Not affiliated with TikTok. Respect creators’ work.')}</p>`
};
async function account(){
  let me;try{me=token&&await api('/api/me')}catch{}
  const el=$('#acc');if(!el)return;
  if(!me){el.innerHTML=`<input id="user" placeholder="Username" autocomplete="username"><input id="pass" type="password" placeholder="Password"><div class="row"><button class="pri" data-a="auth" data-m="login">${t('Masuk','Log in')}</button><button data-a="auth" data-m="register">${t('Daftar','Sign up')}</button></div>`;return}
  el.innerHTML=`<div class="banner" ${me.banner?`style="background-image:url('${me.banner}')"`:''}></div><h2>@${esc(me.name)}</h2><p>${t('Ganti banner (maks 1 MB)','Change banner (max 1 MB)')}</p><input type="file" id="banner" accept="image/png,image/jpeg,image/webp"><button data-a="logout">${t('Keluar','Log out')}</button>`;
  keys(await api('/api/keys'));
}
function keys(list){const el=$('#keys');if(el)el.innerHTML=list.map(k=>`<div class="item"><div><code>${esc(k.hint)}</code></div><button data-a="delkey" data-i="${k.id}">${t('Hapus','Delete')}</button></div>`).join('')}

const actions={
  go:b=>single($('#url').value,b.dataset.q),
  async paste(){
    let s;try{s=await navigator.clipboard.readText()}catch{throw new Error(t('Tempel manual di kolom link','Paste into the link field by hand'))}
    $('#url').value=s;if(auto)await single(s,'hd');
  },
  auto(b){auto=!auto;put('auto',auto);b.textContent='Auto Download: '+(auto?'ON':'OFF')},
  async batch(b){
    const list=[...new Set(links($('#many').value))],out=$('#out');
    if(!list.length)throw new Error(t('Belum ada link TikTok','No TikTok links yet'));
    b.disabled=true;out.innerHTML='';
    for(const [i,url] of list.entries()){
      const p=document.createElement('p');p.textContent=`${i+1}/${list.length} ...`;out.append(p);
      try{p.textContent='✓ '+(await download(url,'hd')).title}catch(e){p.textContent=`✗ ${url} (${e.message})`}
      await wait(1500);
    }
    b.disabled=false;
  },
  async find(){
    const out=$('#out');out.textContent=t('Mencari...','Searching...');
    const link=(url,label,x='target="_blank" rel="noopener"')=>url?`<a class="btn" href="${esc(url)}" ${x}>${label}</a>`:'';
    try{
      const list=await api('/api/presets?q='+encodeURIComponent($('#q').value));
      out.innerHTML=list.map(p=>`<div class="item"><div><p>${esc(p.name)}</p><small>@${esc(p.by)}</small></div>${link(p.xml,'XML','download target="_blank"')}${link(p.link,'Preset')}${link(p.tiktok,'TikTok')}</div>`).join('')||t('Nggak ketemu, coba kata lain.','Nothing found, try another word.');
    }catch(e){out.textContent=e.message}
  },
  async again(b){const x=load('history',[])[b.dataset.i];await download(x.url,x.q);render()},
  async copy(){
    if(!navigator.clipboard)return prompt(t('Salin:','Copy:'),'@liliyana.chan');
    await navigator.clipboard.writeText('@liliyana.chan');toast(t('Disalin','Copied'));
  },
  theme(){theme=theme==='dark'?'light':'dark';put('theme',theme);render()},
  lang(){lang=lang==='id'?'en':'id';put('lang',lang);render()},
  async auth(b){const r=await api('/api/auth','POST',{mode:b.dataset.m,user:$('#user').value,pass:$('#pass').value});token=r.token;put('token',token);await account()},
  async logout(){await api('/api/me','DELETE');token='';put('token','');render()},
  async newkey(){const {key}=await api('/api/keys','POST');prompt(t('Salin sekarang, kunci cuma muncul sekali:','Copy now, the key is shown only once:'),key);keys(await api('/api/keys'))},
  async delkey(b){keys(await api('/api/keys/'+b.dataset.i,'DELETE'))}
};
function render(){
  const h=location.hash.slice(1),page=Object.hasOwn(pages,h)?h:'';
  document.documentElement.dataset.theme=theme;document.documentElement.lang=lang;
  $('#app').innerHTML=pages[page]();
  $('#nav').innerHTML=[['','Download'],['batch','Batch'],['luxe','Luxe'],['artefak',t('Artefak','Artifacts')],['settings',t('Setelan','Settings')]].map(([k,n])=>`<a href="#${k}" class="${k===page?'on':''}">${n}</a>`).join('');
  if(page==='settings')run(account);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)run(async()=>actions[b.dataset.a](b))});
document.addEventListener('paste',e=>{if(auto&&e.target.id==='url'){const s=e.clipboardData.getData('text');run(()=>single(s,'hd'))}});
document.addEventListener('change',e=>{
  const f=e.target.id==='banner'&&e.target.files[0];if(!f)return;
  if(f.size>1e6)return toast(t('Maksimal 1 MB','Max 1 MB'));
  const r=new FileReader();
  r.onload=()=>run(async()=>{await api('/api/me','PUT',{banner:r.result});await account()});
  r.readAsDataURL(f);
});
addEventListener('hashchange',render);
render();
