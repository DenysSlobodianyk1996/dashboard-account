import { Service, signal } from '@angular/core';

export type NotificationKind = 'success' | 'warning' | 'error';

export interface NotificationAction {
  label: string;
  run: () => void;
}

export interface NotificationOptions {
  detail?: string;
  /** Shown as a button. Pressing it closes the notification and then calls `run`. */
  action?: NotificationAction;
  /** Replaces the notification shown earlier with the same key, whatever that one says. */
  key?: string;
}

export interface Notification extends NotificationOptions {
  id: number;
  kind: NotificationKind;
  title: string;
}

@Service()
export class Notifications {
  private readonly shown = signal<readonly Notification[]>([]);
  private lastId = 0;

  /** What is on screen now, oldest first. */
  readonly list = this.shown.asReadonly();

  success(title: string, options: NotificationOptions = {}): void {
    this.show({ ...options, kind: 'success', title });
  }

  warning(title: string, options: NotificationOptions = {}): void {
    this.show({ ...options, kind: 'warning', title });
  }

  error(title: string, options: NotificationOptions = {}): void {
    this.show({ ...options, kind: 'error', title });
  }

  /** For a control that the design draws but the demo has no screen for. */
  notAvailable(label: string): void {
    this.warning('Not available in this demo', { detail: `${label} has no screen yet.` });
  }

  dismiss(id: number): void {
    this.shown.update((shown) => shown.filter((notification) => notification.id !== id));
  }

  private show(content: Omit<Notification, 'id'>): void {
    const notification = { ...content, id: ++this.lastId };
    // A repeat replaces the earlier copy, so several requests failing together give one message.
    this.shown.update((shown) => [
      ...shown.filter((earlier) => !isRepeat(earlier, notification)),
      notification,
    ]);
  }
}

/** Without a key, messages with an action are never repeats: each may do something different. */
function isRepeat(a: Notification, b: Notification): boolean {
  if (a.key || b.key) return a.key === b.key;
  return (
    a.kind === b.kind && a.title === b.title && a.detail === b.detail && !a.action && !b.action
  );
}
