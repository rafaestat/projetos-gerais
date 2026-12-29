/* Service Worker — "rede primeiro": sempre busca a versao mais nova quando
   tem internet, e usa a copia guardada so quando estiver offline. */
const CACHE = "joguinhos-lara-v23-uma-chance";
const ASSETS = [
  "./",
  "./index.html",
  "./menu.js",
  "./cofre.js",
  "./som.js",
  "./copia.js",
  "./nuvem.js",
  "./tempo.js",
  "./ler/",
  "./ler/index.html",
  "./ler/licoes.js",
  "./ler/voz.js",
  "./ler/game.js",
  "./corrida/",
  "./corrida/index.html",
  "./corrida/style.css",
  "./corrida/cenario.js",
  "./corrida/game.js",
  "./voo/",
  "./voo/index.html",
  "./voo/gl.js",
  "./voo/mundo.js",
  "./voo/game.js",
  "./manifest.json",
  "./icon.svg",
  "./hopper/",
  "./hopper/index.html",
  "./hopper/viagem.js",
  "./hopper/barriga.js",
  "./hopper/game.js",
  "./hopper/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== location.origin) return;   // a planilha da família nunca vem da memória
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
