import { computed, Service, Signal, signal } from '@angular/core';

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
  /** The places that can show them, the newest last. */
  private readonly outlets = signal<readonly object[]>([]);
  private lastId = 0;

  /** What is on screen now, oldest first. */
  readonly list = this.shown.asReadonly();

  /**
   * Adds a place that shows the notifications until it is removed. Only the newest shows them, so
   * that a dialog can take them over from the page behind it.
   */
  addOutlet(outlet: object): { isCurrent: Signal<boolean>; remove: () => void } {
    this.outlets.update((outlets) => [...outlets, outlet]);
    return {
      isCurrent: computed(() => this.outlets().at(-1) === outlet),
      remove: () => this.outlets.update((outlets) => outlets.filter((other) => other !== outlet)),
    };
  }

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

  /** Closes the notification with this key, because what it says is no longer true. */
  withdraw(key: string): void {
    this.shown.update((shown) => shown.filter((notification) => notification.key !== key));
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
