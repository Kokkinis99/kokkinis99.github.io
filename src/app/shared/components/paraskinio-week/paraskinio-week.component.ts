import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChildren,
  afterNextRender,
  Injector,
} from '@angular/core';
import { WeekShow, loadWeekShows, preloadWeekShows } from './paraskinio-week.data';

/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *
 *  open     the tickets are dealt out of the word: each starts small
 *           down by the word, a little turned, and flies up to its
 *           place with a small overshoot; #1 first, then #2 and #3
 *           60ms apart (440ms each)
 *  close    the hand sinks back toward the word and fades (150ms)
 *  hand     a small hand of tickets, one per show, in this week's
 *           order: #1 in front, #2 and #3 peeking out behind it
 *  next     tap the ticket or → : the front ticket is tossed aside,
 *           tilting, then slides back in under the others and goes
 *           to the bottom; the rest step forward one place
 *  back     ← : the bottom ticket comes round to the front
 *  drag     the front ticket follows the finger; let go past the
 *           threshold (or with a flick) and it's tossed that way,
 *           otherwise it springs back
 * ───────────────────────────────────────────────────────── */

const TOSS = {
  duration: 520,  // ms for the ticket to leave and land at the bottom
  away: 112,      // % of its width to the side at the far point
  tilt: 9,        // ° it leans as it goes
};

const DRAG = {
  threshold: 64,  // px past which letting go tosses the ticket
  flick: 0.5,     // px/ms: a faster release tosses it even when short
  tap: 6,         // px of movement still counted as a tap
};

const DEAL = {
  duration: 440,  // ms for each ticket to fly up to its place
  stagger:   60,  // ms between tickets
  from:     150,  // px down, by the word, where each starts
  scale:    0.3,  // how small it starts
  turn:       4,  // ° it is turned at the start, alternating
};

/** Where tickets sit by depth; from the third on they all share the last spot, hidden under it. */
const PLACES = ['none', 'translateY(-10px) scale(0.95)', 'translateY(-20px) scale(0.9)'];

type State = 'idle' | 'loading' | 'ready' | 'error';

/** This week's popular shows on paraskinio, as a hand of tickets you can flip through. */
@Component({
  selector: 'app-paraskinio-week',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './paraskinio-week.component.html',
  styleUrl: './paraskinio-week.component.scss',
})
export class ParaskinioWeekComponent {
  /** True while the popover shows: the first open loads the shows. */
  readonly active = input(false);

  readonly state = signal<State>('idle');
  readonly shows = signal<WeekShow[]>([]);
  readonly front = signal(0);
  readonly current = computed(() => this.shows()[this.front()] ?? null);

  private readonly cards = viewChildren<ElementRef<HTMLElement>>('card');
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private shown = false;
  private drag: { id: number; x: number; t: number; dx: number; v: number; moved: boolean } | null = null;

  constructor() {
    // The shows and their photos load while the page is idle, so the first hover is complete.
    preloadWeekShows();
    effect(() => {
      const active = this.active();
      untracked(() => {
        if (active) this.load();
        if (active !== this.shown) this.appear(active);
        this.shown = active;
      });
    });
  }

  /** How far down the hand a ticket is: 0 is the front, the last one is at the bottom. */
  depth(i: number): number {
    const n = this.shows().length;
    return (i - this.front() + n) % n;
  }

  place(i: number): string {
    return PLACES[Math.min(this.depth(i), PLACES.length - 1)];
  }

  layer(i: number): number {
    return this.shows().length - this.depth(i);
  }

  next(direction: 1 | -1 = -1): void {
    const n = this.shows().length;
    if (n < 2) return;
    const leaving = this.cardEl(this.front());
    // Read where it is now (a dragged ticket is wherever the finger left it) before its
    // place changes under it.
    const from = leaving ? getComputedStyle(leaving).transform : 'none';
    if (leaving) this.holdStill(leaving);
    this.front.update((f) => (f + 1) % n);
    if (leaving) this.toss(leaving, direction, 'out', from);
  }

  previous(): void {
    const n = this.shows().length;
    if (n < 2) return;
    const arriving = this.cardEl((this.front() - 1 + n) % n);
    if (arriving) this.holdStill(arriving);
    this.front.update((f) => (f - 1 + n) % n);
    if (arriving) this.toss(arriving, -1, 'in', 'none');
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') this.next();
    else if (event.key === 'ArrowLeft') this.previous();
    else return;
    event.preventDefault();
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.shows().length < 2) return;
    this.drag = { id: event.pointerId, x: event.clientX, t: event.timeStamp, dx: 0, v: 0, moved: false };
  }

  onPointerMove(event: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dt = Math.max(1, event.timeStamp - d.t);
    d.v = (dx - d.dx) / dt;
    d.dx = dx;
    d.t = event.timeStamp;
    if (!d.moved && Math.abs(dx) <= DRAG.tap) return;
    if (!d.moved) {
      // Capture only once it's a drag: capturing on press would swallow taps on the title link.
      d.moved = true;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    const el = this.cardEl(this.front());
    if (el) {
      el.style.transition = 'none';
      el.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`;
    }
  }

  onPointerUp(event: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== event.pointerId) return;
    this.drag = null;
    if (!d.moved) {
      // A tap on the show's name opens it; a tap anywhere else on the ticket tosses it.
      if (!(event.target as HTMLElement).closest('a')) this.next();
      return;
    }
    const el = this.cardEl(this.front());
    const tossed = Math.abs(d.dx) > DRAG.threshold || Math.abs(d.v) > DRAG.flick;
    if (tossed) {
      this.next(d.dx > 0 ? 1 : -1);
    } else if (el) {
      // Not far enough: it springs back on its CSS transition.
      el.style.transition = '';
      el.style.transform = '';
    }
  }

  onPointerCancel(): void {
    const el = this.cardEl(this.front());
    this.drag = null;
    if (el) {
      el.style.transition = '';
      el.style.transform = '';
    }
  }

  /** A drag that started on the title must not follow the link when it ends. */
  onLinkClick(event: MouseEvent): void {
    if (this.drag?.moved) event.preventDefault();
  }

  retry(): void {
    this.load();
  }

  private load(): void {
    if (this.state() === 'loading' || this.state() === 'ready') return;
    this.state.set('loading');
    loadWeekShows().then(
      (shows) => {
        this.shows.set(shows);
        this.front.set(0);
        this.state.set(shows.length ? 'ready' : 'error');
        // Shows that arrive while the hand is open get dealt too, once they're on the page.
        if (this.shown && shows.length && !this.still.matches) {
          afterNextRender(() => this.deal(), { injector: this.injector });
        }
      },
      () => this.state.set('error'),
    );
  }

  /**
   * The popover is bare, so the hand brings its own way in and out. The popover keeps it
   * on screen for 220ms after closing, long enough for the way out.
   */
  private appear(open: boolean): void {
    const el = this.host.nativeElement;
    el.getAnimations().forEach((a) => a.cancel());
    if (this.still.matches) {
      if (!open) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
      return;
    }
    if (!open) {
      el.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(10px) scale(0.92)' },
        ],
        { duration: 150, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
      );
      return;
    }
    this.deal();
  }

  /** Each visible ticket flies up out of the word to its place, front one first. */
  private deal(): void {
    const n = this.shows().length;
    // Before the shows load, the placeholder tickets get dealt instead.
    const slots = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.ticket-slot'));
    const ordered = n ? slots : slots.slice().reverse();
    ordered.forEach((el, i) => {
      const d = n ? this.depth(i) : i;
      const to = n ? this.place(i) : el.style.transform || 'none';
      if (d > 2) {
        // Under the hand, out of sight: they only need to be there by the end.
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: DEAL.duration, fill: 'backwards' });
        return;
      }
      const turn = DEAL.turn * (d % 2 ? -1 : 1) * (d + 1);
      // One layer for the whole flight: Firefox otherwise repaints the photo, mask and shadow
      // each frame and the text snaps between pixels, which reads as a jitter.
      el.style.willChange = 'transform';
      const flight = el.animate(
        [
          { transform: `translateY(${DEAL.from}px) scale(${DEAL.scale}) rotate(${turn}deg)`, opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { transform: to === 'none' ? 'translateY(0) scale(1) rotate(0deg)' : `${to} rotate(0deg)`, opacity: 1 },
        ],
        {
          duration: DEAL.duration,
          delay: d * DEAL.stagger,
          easing: 'cubic-bezier(0.34, 1.32, 0.5, 1)',
          fill: 'backwards',
        },
      );
      flight.finished.then(() => (el.style.willChange = ''), () => (el.style.willChange = ''));
    });
  }

  private cardEl(i: number): HTMLElement | null {
    return this.cards()[i]?.nativeElement ?? null;
  }

  /**
   * A CSS transition outranks a script animation, so the ticket's own place transition
   * would take over the toss. Switch it off until the toss lands; the place change
   * underneath then happens without one.
   */
  private holdStill(el: HTMLElement): void {
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transition = 'none';
    el.style.transform = '';
  }

  /**
   * The ticket goes out to the side, tilting, and comes back in under the others to the
   * bottom (or the reverse, for ←). It stays on top while it's out, so it never passes
   * through the tickets it is leaving.
   */
  private toss(el: HTMLElement, direction: 1 | -1, way: 'out' | 'in', from: string): void {
    if (this.still.matches) {
      el.style.transition = '';
      return;
    }
    const away = `translateX(${direction * TOSS.away}%) rotate(${direction * TOSS.tilt}deg)`;
    const bottom = PLACES[PLACES.length - 1];
    // Out fast and slowing, then back in on an ease-in-out. Once it's clear of the hand
    // it drops under in one step, so it slides back beneath the tickets, never over them.
    const outward = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
    const inward = 'cubic-bezier(0.65, 0, 0.35, 1)';
    const frames =
      way === 'out'
        ? [
            { transform: from === 'none' ? 'none' : from, zIndex: 20, easing: outward },
            { transform: away, zIndex: 20, offset: 0.42 },
            { transform: away, zIndex: 0, offset: 0.43, easing: inward },
            { transform: bottom, zIndex: 0 },
          ]
        : [
            { transform: bottom, zIndex: 0, easing: outward },
            { transform: away, zIndex: 0, offset: 0.42 },
            { transform: away, zIndex: 20, offset: 0.43, easing: inward },
            { transform: 'none', zIndex: 20 },
          ];
    el.style.willChange = 'transform';
    const toss = el.animate(frames, { duration: TOSS.duration });
    toss.finished.then(
      () => {
        if (el.getAnimations().length) return;
        el.style.transition = '';
        el.style.willChange = '';
      },
      () => undefined,
    );
  }
}
