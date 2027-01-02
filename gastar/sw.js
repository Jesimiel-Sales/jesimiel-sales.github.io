importScripts('comum.js');
const V='gastar-5',ARQ=['./','estilo.css','comum.js','calc.js','app.js','manifest.webmanifest','icones/192.png','fontes/sofia.woff2','fontes/instrument.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gastar-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
self.addEventListener('periodicsync',e=>{if(e.tag==='numeros')e.waitUntil((async()=>{if(await ler('token'))await buscar(await ler('dados'))})())});
// A notificação chega vazia: nenhum valor passa pelo Google. O texto vem do servidor, com o login do aparelho.
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let a=[];try{a=(await chamar('avisos')).avisos}catch{}
 if(!a?.length)a=[{titulo:'Posso gastar?',texto:'Há um aviso novo. Toque para ver.',id:'geral'}];
 for(const x of a)await self.registration.showNotification(x.titulo,{body:x.texto,tag:x.id,icon:'icones/192.png',badge:'icones/selo.png'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./')))});
