// Push-Benachrichtigungen — Dandelion Shop
// VAPID-Key: in Firebase Console → Projekteinstellungen → Cloud Messaging → Web-Push-Zertifikate
const VAPID_PUBLIC_KEY = 'DEIN_VAPID_PUBLIC_KEY_HIER'; // Ersetzen!

const FB_API_KEY = 'AIzaSyAgTZyCOj8iGztcVlvrfH1bMCT4bMeeLeg';
const FB_PROJECT = 'dandelion1111-5cff0';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}

async function saveTokenToFirestore(token, orderId) {
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/pushTokens/${token}`;
  await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': FB_API_KEY },
    body: JSON.stringify({
      fields: {
        token: { stringValue: token },
        orderId: { stringValue: orderId || '' },
        createdAt: { timestampValue: new Date().toISOString() },
        active: { booleanValue: true }
      }
    })
  });
}

export async function subscribeToPush(orderId) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  if (VAPID_PUBLIC_KEY === 'DEIN_VAPID_PUBLIC_KEY_HIER') {
    console.warn('VAPID-Key nicht konfiguriert');
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return null;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });
    const token = btoa(JSON.stringify(sub));
    await saveTokenToFirestore(token, orderId);
    return sub;
  } catch (err) {
    console.error('Push-Abonnement fehlgeschlagen:', err);
    return null;
  }
}

export async function unsubscribeFromPush() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) await sub.unsubscribe();
}
