const CACHE = 'agrotrace-v1';
const FIXOS = ['/manifest.webmanifest', '/logo/folha.svg', '/icons/icone-192.png', '/icons/icone-512.png'];
const GUARDADOS = ['/assets/', '/logo/', '/icons/', '/manifest.webmanifest'];

async function guardarPagina(resposta) {
  const html = await resposta.clone().text();
  const arquivos = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((achado) => achado[1]);
  if (arquivos.length === 0) {
    return;
  }

  const cache = await caches.open(CACHE);
  const caminhos = (await cache.keys()).map((pedido) => new URL(pedido.url).pathname);
  await cache.addAll(arquivos.filter((arquivo) => !caminhos.includes(arquivo)));
  await cache.put('/', resposta);

  const antigos = caminhos.filter((caminho) => caminho.startsWith('/assets/') && !arquivos.includes(caminho));
  await Promise.all(antigos.map((caminho) => cache.delete(caminho)));
}

async function abrirPagina(evento) {
  try {
    const resposta = await fetch(evento.request, { signal: AbortSignal.timeout(4000) });
    if (resposta.ok) {
      evento.waitUntil(guardarPagina(resposta.clone()).catch(() => undefined));
    }
    return resposta;
  } catch {
    return (await caches.match('/', { ignoreVary: true })) ?? Response.error();
  }
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FIXOS);
      await guardarPagina(await fetch('/', { cache: 'no-store' }));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate') {
    evento.respondWith(abrirPagina(evento));
  } else if (GUARDADOS.some((inicio) => url.pathname.startsWith(inicio))) {
    evento.respondWith(caches.match(request, { ignoreVary: true }).then((guardado) => guardado ?? fetch(request)));
  }
});
