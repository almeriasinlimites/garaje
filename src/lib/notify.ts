import type { Alert } from './garage';
import { todayISO } from './dates';

const KEY = 'garaje:lastNotified';

export const notificationsSupported = () => typeof Notification !== 'undefined';

export async function requestNotifications(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return 'denied';
  return Notification.requestPermission();
}

/**
 * Aviso local al abrir la app (una vez al día como mucho). Las notificaciones push
 * con la app cerrada necesitan servidor: llegarán con la sincronización (Supabase).
 */
export async function notifyIfDue(alerts: Alert[]) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const today = todayISO();
  if (localStorage.getItem(KEY) === today) return;
  const urgent = alerts.filter((a) => a.status === 'overdue' || a.status === 'soon');
  if (!urgent.length) return;
  localStorage.setItem(KEY, today);
  const overdue = urgent.filter((a) => a.status === 'overdue').length;
  const title = overdue ? `${overdue} mantenimiento(s) vencido(s)` : `${urgent.length} mantenimiento(s) próximos`;
  const body = urgent
    .slice(0, 4)
    .map((a) => `${a.vehicle.name}: ${a.title}`)
    .join('\n');
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: './icon-192.png', tag: 'garaje-daily' });
    else new Notification(title, { body, icon: './icon-192.png' });
  } catch {
    /* algunos navegadores bloquean notificaciones fuera de un gesto: no es crítico */
  }
}
