const CACHE_VERSION = 'natationap-11/12/2026-1';
const SHELL_URLS = [
  './NatationAP.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './vendor/xlsx.full.min.js'
];

self.addEventListener('install', function(event){
  // Mise en cache fichier par fichier : un échec ponctuel (CDN GitHub Pages
  // temporairement indisponible) sur un fichier ne doit pas empêcher la mise
  // en cache des autres (contrairement à cache.addAll, qui est tout-ou-rien
  // et aurait laissé l'application sans aucun cache hors ligne).
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function(cache){
      return Promise.all(SHELL_URLS.map(function(url){
        return fetch(url, { cache: 'reload' }).then(function(res){
          if(res && res.ok) return cache.put(url, res);
        }).catch(function(){});
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k.indexOf('natationap-') === 0 && k !== CACHE_VERSION; }).map(function(k){ return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;

  if(req.mode === 'navigate'){
    event.respondWith(
      fetch(req).catch(function(){
        return caches.match('./NatationAP.html');
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_VERSION).then(function(cache){
      return cache.match(req).then(function(cached){
        var network = fetch(req).then(function(resp){
          if(resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        }).catch(function(){ return cached; });
        return cached || network;
      });
    })
  );
});
