// 更新のたびに CACHE_NAME の番号を上げる（上げないと端末に古い版が残ることがある）
const CACHE_NAME='mnp-manager-v7';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./apple-touch-icon.png','./icon-192.png','./icon-512.png'];
const WAIT_MS=4000; // 通信がこの時間より遅いときは、保存済みの画面を出す

self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE_NAME)
    .then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'}))))
    .then(()=>self.skipWaiting())
));

// 'mnp-' で始まる古いキャッシュをすべて消す（最初の版の 'mnp-pwa-v1' を含む）
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith('mnp-')&&k!==CACHE_NAME).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));

// つながるときは最新版、つながらない・遅いときは保存済みの版を使う
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  const fromCache=()=>caches.open(CACHE_NAME).then(async c=>
    await c.match(req,{ignoreSearch:true})||(req.mode==='navigate'?c.match('./index.html'):undefined));
  const net=fetch(req,{cache:'no-cache'}).then(async res=>{
    if(res.ok){const c=await caches.open(CACHE_NAME);await c.put(req,res.clone())}
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const slow=new Promise(r=>setTimeout(r,WAIT_MS));
    try{const res=await Promise.race([net,slow]);if(res&&res.status<500)return res}catch(err){}
    return await fromCache()||net;
  })());
});
