/* global self, clients */

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      title: 'MONA',
      body: event.data ? event.data.text() : 'Lembrete da sua rotina.',
    };
  }

  const notification = payload.notification || payload;
  const data = payload.data || {};
  const title = notification.title || 'MONA';
  const body = notification.body || 'Passando para acompanhar seu dia.';
  const hashTarget = typeof data.hashTarget === 'string' && data.hashTarget.startsWith('#')
    ? data.hashTarget
    : '#inicio';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: 'pwa-192x192.png',
      badge: 'pwa-192x192.png',
      tag: notification.tag || 'mona-proactive',
      data: { hashTarget },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hashTarget =
    event.notification &&
    event.notification.data &&
    typeof event.notification.data.hashTarget === 'string' &&
    event.notification.data.hashTarget.startsWith('#')
      ? event.notification.data.hashTarget
      : '#inicio';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          return client.focus().then(() => {
            if ('navigate' in client && typeof client.navigate === 'function') {
              const targetUrl = new URL(client.url);
              targetUrl.hash = hashTarget;
              return client.navigate(targetUrl.toString());
            }
            return client;
          });
        }
      }
      if (clients.openWindow) {
        const base = self.location.href.replace(/\/[^/]*$/, '/');
        return clients.openWindow(`${base}${hashTarget}`);
      }
      return undefined;
    })
  );
});
