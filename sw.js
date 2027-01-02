const C='nile-1798883011';
const F=['./','./index.html','./styles.css','./app.js','./engine.js','./data.js','./data2.js','./data3.js','./countries.js','./wb.js','./content-pack.js','./events-clean.js','./art-map.js','./crest-map.min.js','./crest-sprite.svg','./worldfx.css','./a11y.css','./theme.css','./worldfx.js','./art/maps/world.svg','./gen.js','./adapter.js','./bias.js','./packloader.js','./maps.js','./events.js','./manifest.webmanifest','./icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const url=new URL(r.url);
  const fresh=/\/(index\.html)?$|\/(balance|pack32|nile-audio|app|engine|data|data2|data3|countries|wb|gen|events|adapter|content-pack|maps|nile-audio)\.js$|\/pack\/[A-Z]{2}\.json$|\/styles\.css$|\/theme\.css$|\/sw\.js$/.test(url.pathname);
  if(r.mode==='navigate'||fresh){
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(r,cl));return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('./index.html',{ignoreSearch:true}))));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(r,cl));return res;}).catch(()=>hit)));
});
