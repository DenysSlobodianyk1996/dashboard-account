import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  contentChild,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

/** The chosen one of the first radio buttons, or else the first control. */
function firstControl(panel: HTMLElement): HTMLElement | null {
  const group = panel.querySelector('fieldset') ?? panel;
  return (
    group.querySelector<HTMLElement>('input[type="radio"]:checked') ??
    group.querySelector<HTMLElement>('input, button')
  );
}

/**
 * A button that opens a panel with form controls. The content is the content of the button, and an
 * `ng-template` the content of the panel, which starts anew each time it opens.
 *
 * The panel is a non-modal dialog, not an ARIA menu: a menu closes on each choice and may contain
 * only menu items.
 */
@Component({
  selector: 'app-popup',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, NgTemplateOutlet],
  templateUrl: './popup.html',
  styleUrl: './popup.scss',
})
export class Popup {
  private readonly document = inject(DOCUMENT);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  /** Names the panel, such as "Filter accounts". */
  readonly panelLabel = input.required<string>();
  /** Names the button when its content does not. */
  readonly triggerLabel = input<string>();
  readonly triggerClass = input('button');
  /** The edge of the button that the panel lines up with, if there is room. */
  readonly edge = input<'start' | 'end'>('start');

  protected readonly content = contentChild.required(TemplateRef);
  protected readonly open = signal(false);
  protected readonly positions = computed(() => {
    const edges = this.edge() === 'start' ? (['start', 'end'] as const) : (['end'] as const);
    return edges.flatMap((edge): ConnectedPosition[] => [
      { originX: edge, overlayX: edge, originY: 'bottom', overlayY: 'top', offsetY: 8 },
      { originX: edge, overlayX: edge, originY: 'top', overlayY: 'bottom', offsetY: -8 },
    ]);
  });

  constructor() {
    afterRenderEffect(() => {
      const panel = this.panel()?.nativeElement;
      if (panel) firstControl(panel)?.focus();
    });
  }

  /** Focuses the button. */
  focus(): void {
    this.trigger().nativeElement.focus();
  }

  close(): void {
    this.open.set(false);
  }

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected closeWhenFocusLeaves({ relatedTarget }: FocusEvent): void {
    // Without a target the focus went nowhere: the window lost it, or plain text was clicked.
    if (!(relatedTarget instanceof Node)) return;
    const stays = [this.panel(), this.trigger()].some((part) =>
      part?.nativeElement.contains(relatedTarget),
    );
    if (!stays) this.close();
  }

  protected closed(): void {
    this.close();
    // The focus was inside the removed panel, unless the user has already moved it elsewhere.
    if (this.document.activeElement === this.document.body) this.focus();
  }
}
