// Letras & Vinos · app de las socias (crm-10)
// Guarda solo la «cáscara» de la app (la página, el ícono y las fotos del catálogo) para que abra rápido.
// NUNCA guarda datos de clientes: lo que viene del Apps Script o del bot pasa directo, sin copia.
var CACHE = "lyv-app-crm-10";
var CASCARA = ["crm.html", "crm-manifest.webmanifest", "crm-icono-192.png", "crm-icono-512.png", "crm-icono-180.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CASCARA); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("lyv-app-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;          // Apps Script, bot, Sheets: directo
  var ruta = url.pathname.split("/").pop();
  if (req.mode === "navigate" || ruta === "crm.html") {
    // La página: primero la de internet (para que siempre llegue la versión nueva); sin señal, la guardada.
    e.respondWith(fetch(req).then(function (r) {
      if (r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put("crm.html", copia); }); }
      return r;
    }).catch(function () { return caches.match("crm.html"); }));
    return;
  }
  if (CASCARA.indexOf(ruta) !== -1 || /\.(jpe?g|png|webp|gif)$/i.test(url.pathname)) {
    // Íconos y fotos: lo guardado sale al instante y se renueva por detrás.
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (guardada) {
        var red = fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; }).catch(function () { return guardada; });
        return guardada || red;
      });
    }));
  }
});
