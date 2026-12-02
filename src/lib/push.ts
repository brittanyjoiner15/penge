import { supabase } from '@/lib/supabase/client';
import { isIOS, isStandalone } from '@/lib/install';

/**
 * Web Push for payment reminders. The service worker side lives in
 * public/push-sw.js; sending happens in the send-payment-reminders Edge
 * Function.
 */

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as
  string | undefined;

export type PushSupport =
  | 'supported'
  // iPhone/iPad Safari only allows push once Penge is added to the Home Screen.
  | 'needs-install'
  | 'unsupported';

export function pushSupport(): PushSupport {
  if (typeof window === 'undefined' || !VAPID_PUBLIC_KEY) return 'unsupported';
  const hasApis =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;
  if (hasApis) return 'supported';
  if (isIOS() && !isStandalone()) return 'needs-install';
  return 'unsupported';
}

/**
 * Ask for notification permission. Call this synchronously inside a click/
 * submit handler (before any await): Safari drops the prompt otherwise.
 */
export function requestPermission(): Promise<NotificationPermission> {
  return Notification.requestPermission();
}

async function readyRegistration(): Promise<ServiceWorkerRegistration> {
  // The service worker only registers in production builds; don't hang
  // forever in dev or if registration failed.
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Service worker not ready')), 10_000),
  );
  return Promise.race([navigator.serviceWorker.ready, timeout]);
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** True if this device has permission and an active subscription. */
export async function isPushEnabledOnThisDevice(): Promise<boolean> {
  if (pushSupport() !== 'supported') return false;
  if (Notification.permission !== 'granted') return false;
  return (await currentSubscription()) != null;
}

/**
 * Subscribe this device and save it so the server can push to it. Pass the
 * promise from requestPermission() if you started it inside a click handler.
 */
export async function enablePushOnThisDevice(
  permission: Promise<NotificationPermission> = requestPermission(),
): Promise<'enabled' | 'denied'> {
  if ((await permission) !== 'granted') return 'denied';

  const reg = await readyRegistration();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!),
    }));

  const { endpoint, keys } = sub.toJSON();
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    throw new Error('Push subscription is missing keys');
  }
  const { error } = await supabase.rpc('save_push_subscription', {
    _endpoint: endpoint,
    _p256dh: keys.p256dh,
    _auth: keys.auth,
    _user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw error;
  return 'enabled';
}

/** Unsubscribe this device only. Other devices keep getting reminders. */
export async function disablePushOnThisDevice(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', sub.endpoint);
  if (error) throw error;
  await sub.unsubscribe();
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
