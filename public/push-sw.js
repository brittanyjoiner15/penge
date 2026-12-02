/* global self, clients */
// Push handlers, pulled into the Workbox-generated service worker via
// `workbox.importScripts` in vite.config.ts. Payload comes from the
// send-payment-reminders Edge Function: { title, body, url }.

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Penge', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      // Same tag = a newer reminder replaces an old one instead of stacking.
      tag: 'payment-reminder',
      data: { url: data.url || '/home' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(
    (event.notification.data && event.notification.data.url) || '/home',
    self.location.origin,
  ).href;

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        // Reuse an open Penge window if there is one.
        for (const win of windows) {
          if ('focus' in win) {
            return win
              .focus()
              .then((w) => w.navigate(url))
              .catch(() => clients.openWindow(url));
          }
        }
        return clients.openWindow(url);
      }),
  );
});
