import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { SoundService } from '../../../core/services/sound.service';

const TIMING = {
  showDelay: 150, // ms of hover before the card opens
  hideDelay: 100, // ms of grace after the pointer leaves
};

const PLACE = {
  gap:         12, // px between the word and the card
  edgeMargin:  16, // px kept clear of the window's edge
};

let nextId = 0;

/**
 * A word in running text that opens a card: on hover after a short delay, on keyboard
 * focus at once. The card rises above the word, or drops below it when there isn't room,
 * and slides sideways to stay on screen. Escape folds it and leaves focus on the word.
 *
 *   <app-word-popover label="…" [width]="280" [height]="300" href="https://…">
 *     word
 *     <div popoverCard>…card content…</div>
 *   </app-word-popover>
 *
 * With href the word stays a link; without it, it's a focusable span.
 */
@Component({
  selector: 'app-word-popover',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './word-popover.component.html',
  styleUrl: './word-popover.component.scss',
  host: { '[class.open]': 'visible()' },
})
export class WordPopoverComponent implements OnDestroy {
  private readonly soundService = inject(SoundService);

  /** What the card is, for screen readers. */
  readonly label = input.required<string>();
  /** The card's width, and about how tall it gets, in px: used to place it. */
  readonly width = input(280);
  readonly height = input(320);
  readonly href = input<string | null>(null);
  /** No box around the content: for something that is its own object, like the business card. */
  readonly bare = input(false);
  /** 'above' keeps it above the word even near the top of the window. */
  readonly placement = input<'auto' | 'above'>('auto');
  /** A link word whose card says enough can drop the underline. */
  readonly underline = input(true);
  readonly openChange = output<boolean>();

  readonly id = `word-popover-${nextId++}`;
  readonly visible = signal(false);
  readonly shift = signal(0);
  /** Nudge, under a pixel, that puts the card's top or bottom on a whole pixel. */
  readonly snapY = signal(0);
  readonly below = signal(false);

  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private quiet = false;
  /** The pointer is over the word or the card: focus moving about must not fold it then. */
  private hovering = false;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    this.clearShow();
    this.clearHide();
  }

  open(delay = TIMING.showDelay): void {
    if (this.quiet) return;
    this.clearHide();
    if (this.visible() || this.showTimeout) return;
    this.showTimeout = setTimeout(() => {
      this.showTimeout = null;
      this.place();
      this.visible.set(true);
      this.openChange.emit(true);
      this.soundService.playOpen();
    }, delay);
  }

  onPointerEnter(): void {
    this.hovering = true;
    this.open();
  }

  onPointerLeave(): void {
    this.hovering = false;
    this.leave();
  }

  /** Folds when focus leaves the word and the card, unless the pointer is still on them. */
  onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    const inside =
      to && (this.card().nativeElement.contains(to) || this.trigger().nativeElement.contains(to));
    if (inside || this.hovering) return;
    this.leave();
  }

  onEscape(): void {
    if (!this.visible()) return;
    this.clearShow();
    this.clearHide();
    this.fold();
    this.quiet = true;
    this.trigger().nativeElement.focus({ preventScroll: true });
    this.quiet = false;
  }

  private leave(): void {
    this.clearShow();
    this.clearHide();
    if (!this.visible()) return;
    this.hideTimeout = setTimeout(() => this.fold(), TIMING.hideDelay);
  }

  private fold(): void {
    this.visible.set(false);
    this.openChange.emit(false);
    this.soundService.playClose();
  }

  /** Centres the card on the word, then slides it just enough to stay on screen. */
  private place(): void {
    const word = this.trigger().nativeElement.getBoundingClientRect();
    const centre = word.left + word.width / 2;
    const half = this.width() / 2;
    const min = PLACE.edgeMargin + half;
    const max = window.innerWidth - PLACE.edgeMargin - half;
    const target = min > max ? window.innerWidth / 2 : Math.min(Math.max(centre, min), max);
    const below = this.placement() === 'auto' && word.top < this.height() + PLACE.gap + PLACE.edgeMargin;
    // The card lands on whole pixels: Firefox draws a card at x.17 soft, text and all.
    this.shift.set(Math.round(target - half) + half - centre);
    const edge = below ? word.bottom : word.top;
    this.snapY.set(Math.round(edge) - edge);
    this.below.set(below);
  }

  private clearShow(): void {
    if (this.showTimeout) clearTimeout(this.showTimeout);
    this.showTimeout = null;
  }

  private clearHide(): void {
    if (this.hideTimeout) clearTimeout(this.hideTimeout);
    this.hideTimeout = null;
  }
}
