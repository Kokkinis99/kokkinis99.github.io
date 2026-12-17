import {
  Component,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  output,
  QueryList,
  signal,
  ViewChild,
  ViewChildren
} from "@angular/core";
import { CAR_CARD_BLOG_POSTS } from "../expanded-card/car-card-blog-posts/car-card-blog-post";
import { SoundService } from "../../../core/services/sound.service";

export interface CarCard {
  title: string;
  description: string;
  content: string;
  image: string;
  image2?: string;
}

/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *
 *  hover   +150ms   the deck rises, then the side cards fan out (CSS)
 *  click      0ms   everything at once:
 *                   - siblings fade out (250ms ease-out)
 *                   - selected card centres + scales up 1.8× (750ms soft spring)
 *           600ms   handoff to the open card (spring is ~96% settled)
 * ───────────────────────────────────────────────────────── */

const FAN = {
  cardWidth:  180,  // px, the middle card
  cardHeight: 220,  // px
  gap:         12,  // px between the word and the deck
  restReach:  190,  // px from the deck's centre to the far edge of a side card at rest (184), plus a little
  overhang:   121,  // px a hovered side card (15°, ×1.05) reaches past its own centre
  spread:  [80, 120] as const,  // px a hovered side card moves out: at rest, and with room to spare
  edgeMargin:  16,  // px kept clear of the window's edge
};

const TIMING = {
  showDelay:        150,  // ms of hover before the deck opens
  hideDelay:        100,  // ms of grace after the pointer leaves
  hoverEnableDelay: 300,  // ms before single cards react, so the fan-out isn't interrupted
  fanSounds: [100, 160, 160],  // ms, one tick per card as it lands
  expand: 600,  // ms, handoff while the spring is settling (visually "there")
};

export type CarCardSelection = { card: CarCard; index: number };

@Component({
  selector: 'app-car-cards',
  templateUrl: './car-cards.component.html',
  styleUrls: ['./car-cards.component.scss'],
})
export class CarCardsComponent implements OnDestroy {
  private readonly elementRef = inject(ElementRef);
  readonly soundService = inject(SoundService);

  @ViewChild('trigger') triggerRef!: ElementRef<HTMLSpanElement>;
  @ViewChildren('item') itemRefs!: QueryList<ElementRef<HTMLElement>>;

  readonly visible = signal(false);
  readonly hoverEnabled = signal(false);
  /** Horizontal nudge that keeps the whole fan inside the window. */
  readonly shift = signal(0);
  /** How far each hovered side card may move out, so it stays on screen too. */
  readonly spreadLeft = signal<number>(FAN.spread[1]);
  readonly spreadRight = signal<number>(FAN.spread[1]);
  /** Open under the word when there isn't room above it. */
  readonly below = signal(false);
  readonly expandingIndex = signal<number | null>(null);
  readonly expanding = signal(false);
  readonly expandTransform = signal('scale(1)');

  readonly cardSelected = output<CarCardSelection>();

  private pointerInside = false;
  private quiet = false;
  private busy = false;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private hoverTimeout: ReturnType<typeof setTimeout> | null = null;

  public carCards = signal<CarCard[]>([
    {
      title: CAR_CARD_BLOG_POSTS[0].title,
      description: CAR_CARD_BLOG_POSTS[0].description,
      content: CAR_CARD_BLOG_POSTS[0].content,
      image: 'assets/images/car-cards/engine-106.png',
      image2: 'assets/images/car-cards/106-interior.JPG',
    },
    {
      title: CAR_CARD_BLOG_POSTS[1].title,
      description: CAR_CARD_BLOG_POSTS[1].description,
      content: CAR_CARD_BLOG_POSTS[1].content,
      image: 'assets/images/car-cards/strada-interior.png',
    },
    {
      title: CAR_CARD_BLOG_POSTS[2].title,
      description: CAR_CARD_BLOG_POSTS[2].description,
      content: CAR_CARD_BLOG_POSTS[2].content,
      image: 'assets/images/car-cards/both-pugs.png',
      image2: 'assets/images/car-cards/new-rad.png',
    },
  ]);

  ngOnDestroy(): void {
    this.clearTimers();
  }

  /** Hover opens after a short delay; keyboard focus opens straight away, so Tab can reach the cards. */
  onMouseEnter(delay = TIMING.showDelay): void {
    if (this.quiet) return;
    this.pointerInside = true;
    if (this.busy) return;
    this.clearTimeout('hide');
    if (this.visible()) return;
    this.showTimeout = setTimeout(() => {
      this.place();
      this.visible.set(true);
      this.soundService.playOpen();
      this.carCards().forEach((_, i) => {
        setTimeout(() => this.soundService.playFan(i), TIMING.fanSounds[i]);
      });
      this.hoverTimeout = setTimeout(() => this.hoverEnabled.set(true), TIMING.hoverEnableDelay);
    }, delay);
  }

  onMouseLeave(): void {
    this.pointerInside = false;
    if (this.busy) return;
    this.clearTimeout('show');
    this.clearTimeout('hide');
    if (!this.visible()) return;
    this.hideTimeout = setTimeout(() => this.fold(), TIMING.hideDelay);
  }

  onCardMouseEnter(): void {
    if (!this.hoverEnabled() || this.busy) return;
    this.soundService.playWoosh();
  }

  select(index: number): void {
    const card = this.carCards()[index];
    if (!card || this.busy || !this.visible()) return;
    this.busy = true;
    this.clearTimers();

    // Every card's untransformed box sits at the deck's top-left (the side cards are placed
    // with transforms), so the flight is measured from there to the window's centre.
    const deck = this.itemRefs.get(0)!.nativeElement.parentElement!.getBoundingClientRect();
    const x = window.innerWidth / 2 - (deck.left + FAN.cardWidth / 2);
    const y = window.innerHeight / 2 - (deck.top + FAN.cardHeight / 2);
    this.expandTransform.set(`translate(${x}px, ${y}px) scale(1.8)`);
    this.expandingIndex.set(index);
    this.expanding.set(true);
    this.hoverEnabled.set(false);

    setTimeout(() => {
      this.visible.set(false);
      requestAnimationFrame(() => this.cardSelected.emit({ card, index }));
    }, TIMING.expand);
  }

  /** The open card has closed: the fan is ready again. */
  resetExpansion(): void {
    this.expandingIndex.set(null);
    this.expanding.set(false);
    this.expandTransform.set('scale(1)');
    this.visible.set(false);
    this.hoverEnabled.set(false);
    this.busy = false;
  }

  focusTrigger(): void {
    this.triggerRef.nativeElement.focus({ preventScroll: true });
  }

  /** Mouse close: focus goes back to the word without opening the fan again. */
  focusTriggerQuietly(): void {
    this.quiet = true;
    this.triggerRef.nativeElement.focus({ preventScroll: true });
    this.quiet = false;
  }

  onEscape(): void {
    if (this.busy || !this.visible()) return;
    this.fold();
    this.focusTriggerQuietly();
  }

  private fold(): void {
    this.visible.set(false);
    this.hoverEnabled.set(false);
    this.clearTimeout('hover');
    this.soundService.playClose();
  }

  /**
   * Centres the fan on the word, sliding it only if a card would leave the window. A
   * hovered side card then spreads as far as its side has room for, so the fan doesn't
   * have to move off the word to make room for a hover that may never come.
   */
  private place(): void {
    if (!this.triggerRef) return;
    const word = this.triggerRef.nativeElement.getBoundingClientRect();
    const centre = word.left + word.width / 2;
    const min = FAN.edgeMargin + FAN.restReach;
    const max = window.innerWidth - FAN.edgeMargin - FAN.restReach;
    const target = min > max ? window.innerWidth / 2 : Math.min(Math.max(centre, min), max);
    this.shift.set(Math.round(target - centre));
    const [least, most] = FAN.spread;
    const spread = (room: number) => Math.round(Math.min(most, Math.max(least, room - FAN.overhang)));
    this.spreadLeft.set(spread(target - FAN.edgeMargin));
    this.spreadRight.set(spread(window.innerWidth - FAN.edgeMargin - target));
    this.below.set(word.top < FAN.cardHeight + FAN.gap + FAN.edgeMargin + 20);
  }

  private clearTimers(): void {
    this.clearTimeout('show');
    this.clearTimeout('hide');
    this.clearTimeout('hover');
  }

  private clearTimeout(which: 'show' | 'hide' | 'hover'): void {
    const key = `${which}Timeout` as const;
    if (this[key]) {
      clearTimeout(this[key]!);
      this[key] = null;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.busy) return;
    if (this.visible() && !this.elementRef.nativeElement.contains(event.target)) this.fold();
  }
}
