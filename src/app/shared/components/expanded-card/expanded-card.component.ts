import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LucideAngularModule, X } from 'lucide-angular';
import { CarCard } from '../car-cards/car-cards.component';
import { SoundService } from '../../../core/services/sound.service';

/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *
 *    0ms   a view transition morphs the fan card into this card (page)
 *  550ms   the second photo slides out from under the first
 *
 *  RESIZE  grab the corner → card swells to 1.03; drag → it grows
 *          from its centre, rubber-banding past its limits; let go →
 *          it springs back to 1 and inside its limits
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  secondPhoto: 550, // ms after opening, matches the CSS transition-delay
};

const RESIZE = {
  minWidth:  420,  // px, below 560 the card stacks (container query)
  minHeight: 360,  // px
  margin:     32,  // px the card keeps from the window's edges
  stretch:  0.25,  // how far past a limit the card follows the hand
};

@Component({
  selector: 'app-expanded-card',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './expanded-card.component.html',
  styleUrls: ['./expanded-card.component.scss'],
})
export class ExpandedCardComponent implements OnInit {
  private readonly soundService = inject(SoundService);

  readonly card = input.required<CarCard>();
  /** true when closed from the keyboard, so focus can go back to the card. */
  readonly closeRequested = output<boolean>();

  readonly closeIcon = X;
  /** Set once the card has been resized; until then CSS sizes it. */
  readonly size = signal<{ w: number; h: number } | null>(null);
  readonly grabbing = signal(false);
  readonly releasing = signal(false);

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private start = { x: 0, y: 0, w: 0, h: 0 };

  ngOnInit(): void {
    this.soundService.playOpen();
    // Focus moves into the dialog; the panel itself, so no focus ring flashes on open.
    requestAnimationFrame(() => this.panel().nativeElement.focus({ preventScroll: true }));
    if (this.card().image2) {
      setTimeout(() => this.soundService.playSlide(), TIMING.secondPhoto);
    }
  }

  close(viaKeyboard = false): void {
    this.soundService.playClose();
    this.closeRequested.emit(viaKeyboard);
  }

  onGrip(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const r = this.panel().nativeElement.getBoundingClientRect();
    // getBoundingClientRect includes the 1.03 swell; undo it to get the layout size.
    const s = this.grabbing() ? 1.03 : 1;
    this.start = { x: event.clientX, y: event.clientY, w: r.width / s, h: r.height / s };
    this.releasing.set(false);
    this.grabbing.set(true);
    this.soundService.playPress();
  }

  onGripMove(event: PointerEvent): void {
    if (!this.grabbing()) return;
    // The card is centred, so it grows on both sides: twice the hand's travel keeps the
    // corner under the pointer.
    const w = this.start.w + 2 * (event.clientX - this.start.x);
    const h = this.start.h + 2 * (event.clientY - this.start.y);
    this.size.set({ w: this.band(w, ...this.limits('w')), h: this.band(h, ...this.limits('h')) });
  }

  onGripRelease(): void {
    if (!this.grabbing()) return;
    this.grabbing.set(false);
    this.releasing.set(true);
    const s = this.size();
    if (s) {
      const [minW, maxW] = this.limits('w');
      const [minH, maxH] = this.limits('h');
      this.size.set({ w: clamp(s.w, minW, maxW), h: clamp(s.h, minH, maxH) });
    }
    this.soundService.playRelease();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close(true);
  }

  private limits(axis: 'w' | 'h'): [number, number] {
    const room = (axis === 'w' ? window.innerWidth : window.innerHeight) - RESIZE.margin;
    const min = axis === 'w' ? RESIZE.minWidth : RESIZE.minHeight;
    return [Math.min(min, room), room];
  }

  /** Follows the hand inside the limits, and only a quarter as far past them. */
  private band(value: number, min: number, max: number): number {
    if (value < min) return min - (min - value) * RESIZE.stretch;
    if (value > max) return max + (value - max) * RESIZE.stretch;
    return value;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}
