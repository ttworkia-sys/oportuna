/*
 * Service worker da Oportuna: só mostra as notificações push dos lembretes.
 * Não guarda páginas em cache (o site continua sempre atualizado).
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', (evento) => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = { title: evento.data ? evento.data.text() : '' };
  }
  const titulo = dados.title || 'Lembrete da Oportuna';
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.body || '',
      icon: 'icone-192.png',
      badge: 'icone-192.png',
      lang: 'pt-BR',
      tag: titulo,
      data: { url: dados.url || './#/calendario' },
    }),
  );
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.url || './#/calendario', self.registration.scope);
  // Só abre páginas do próprio site.
  const url = destino.origin === self.location.origin ? destino.href : self.registration.scope;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const j of janelas) {
        if (j.url.startsWith(self.registration.scope) && 'focus' in j) {
          j.navigate(url);
          return j.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
