import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LucideAngularModule, Nfc } from 'lucide-angular';
import { KOKKINIS_QR } from './qr';

/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *
 *  open     the card grows out from behind the word, small as the
 *           word at first, and full size by the top of the jump.
 *           It pops up doing a trick, a different
 *           one each time: kickflip, heelflip, a toss or a shove-it.
 *           Fast pop, slow at the top, lands just past rest and
 *           settles; its shadow shrinks while it's in the air
 *  hover    the card leans toward the pointer, like holding it
 *  close    it shrinks back into the word and is gone
 *  click    it hops up and toward you, turns over, overshoots a
 *           touch and settles on the other side (QR to kokkin.is)
 *           Each click turns it at once, from wherever it is mid-turn
 *  spam     10 clicks inside 2.5s and it stops being polite: it pops
 *           high, does a tre flip (kickflip + 360 shove-it) while it
 *           turns over one and a half times, and lands on the other
 *           side with a little squash. Clicks during it are ignored
 *
 *  Decided 2026-12-17 from a picker of options. Rejected for the
 *  entrance: a tre flip (too much) and one fixed kickflip (same every
 *  time). Rejected for the click: a quick 340ms snap (no fun), a big
 *  toss with 1.5 turns (too loud for every click) and an end-over-end
 *  tumble (too close to the entrance).
 * ───────────────────────────────────────────────────────── */

/** One trick: whole turns around each axis, how high it goes, how much it wobbles, how long. */
interface Trick {
  x: number;       // ° around the long edge (kickflip, heelflip)
  y: number;       // ° around the vertical (toss)
  z: number;       // ° flat, facing you (shove-it)
  rise: number;    // px at the top of the jump
  wobble: number;  // ° of sideways lean
  duration: number;
}

const TRICKS: readonly Trick[] = [
  { x: 360, y: 0, z: 0, rise: 38, wobble: 5, duration: 950 },    // kickflip
  { x: -360, y: 0, z: 0, rise: 38, wobble: -5, duration: 950 },  // heelflip
  { x: 0, y: 360, z: 0, rise: 26, wobble: 3, duration: 820 },    // toss
  { x: 0, y: 0, z: 360, rise: 30, wobble: 0, duration: 850 },    // 360 shove-it
];

const GROW = {
  gap: 12,              // px between the card and the word, as the popover places it
  closeDuration: 200,   // ms to shrink back into the word
};

const FLIP = {
  duration:  720,  // ms
  hop:        14,  // px up at the top of the turn
  toward:     46,  // px toward you halfway through
  overshoot:   7,  // ° past the face before it settles
};

/** The tre flip that fast clicking earns. */
const FRENZY = {
  clicks:     10,     // this many clicks…
  window:   2500,     // …inside this many ms
  duration: 1150,     // ms
  rise:       72,     // px at the top
  turns:     540,     // ° around the vertical: odd half-turns, so it lands on the other side
};

const TILT = {
  x: 9,   // ° at most, leaning up and down
  y: 13,  // ° at most, leaning left and right
  follow: 0.16,  // share of the way to the pointer's lean covered each frame
};

/** Covve's lime, with black type: the card in its primary colour. */
@Component({
  selector: 'app-covve-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './covve-card.component.html',
  styleUrl: './covve-card.component.scss',
})
export class CovveCardComponent {
  /** True while the card is showing: it does a trick in each time this turns on. */
  readonly active = input(false);

  readonly Nfc = Nfc;
  readonly qr = KOKKINIS_QR;
  readonly flipped = signal(false);

  private readonly tilt = viewChild.required<ElementRef<HTMLElement>>('tilt');
  private readonly kick = viewChild.required<ElementRef<HTMLElement>>('kick');
  private readonly flipper = viewChild.required<ElementRef<HTMLElement>>('flipper');
  private readonly shadow = viewChild.required<ElementRef<HTMLElement>>('shadow');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private shown = false;
  private angle = 0;
  private lastTrick = -1;
  /** Where the last turn started, to read the card's angle mid-turn. */
  private from = 0;
  private clicks: number[] = [];
  private tiltTarget = { x: 0, y: 0 };
  private tiltNow = { x: 0, y: 0 };
  private tiltFrame = 0;
  private frenzy = false;

  constructor() {
    effect(() => {
      const active = this.active();
      untracked(() => {
        if (active) this.enter();
        else if (this.shown) this.leave();
        this.shown = active;
      });
    });
  }

  flip(): void {
    if (this.frenzy) return;
    const now = performance.now();
    this.clicks = [...this.clicks.filter((t) => now - t < FRENZY.window), now];
    if (this.clicks.length >= FRENZY.clicks && !this.still.matches) {
      this.clicks = [];
      this.treFlip();
      return;
    }
    const el = this.flipper().nativeElement;
    // Every click turns it right away: a click mid-turn picks the card up where it is
    // and sends it on another half turn, so fast clicks spin it and nothing waits.
    const at = this.pose(el);
    el.getAnimations().forEach((a) => a.cancel());
    const to = this.angle + 180;
    this.from = at.angle;
    this.angle = to;
    this.flipped.update((f) => !f);
    el.style.transform = `rotateY(${to}deg)`;
    if (this.still.matches) return this.settle();

    const timing = { duration: FLIP.duration, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' };
    const mid = at.angle + (to - at.angle) * 0.53;
    this.play(el, 
      [
        { transform: `translateY(${at.y}px) translateZ(${at.z}px) rotateY(${at.angle}deg)` },
        { transform: `translateY(${-FLIP.hop}px) translateZ(${FLIP.toward}px) rotateY(${mid}deg)`, offset: 0.45 },
        { transform: `translateY(1px) translateZ(4px) rotateY(${to + FLIP.overshoot}deg)`, offset: 0.78 },
        { transform: `translateY(0) translateZ(0) rotateY(${to}deg)` },
      ],
      timing,
    );
    const shadow = this.shadow().nativeElement;
    shadow.getAnimations().forEach((a) => a.cancel());
    this.play(shadow, 
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0.82)', opacity: 0.55, offset: 0.45 },
        { transform: 'scale(1)', opacity: 1, offset: 0.78 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      timing,
    );
  }

  /**
   * Where the flipper is right now, read off its rendered transform: the turn (unwrapped
   * to the one between where the last turn started and where it's going), and its hop.
   */
  private pose(el: HTMLElement): { angle: number; y: number; z: number } {
    // At rest it is exactly where the last turn sent it.
    if (!el.getAnimations().some((a) => a.playState === 'running')) return { angle: this.angle, y: 0, z: 0 };
    const m = new DOMMatrix(getComputedStyle(el).transform);
    const raw = (Math.atan2(-m.m13, m.m11) * 180) / Math.PI;
    const centre = (this.from + this.angle) / 2;
    return { angle: raw + 360 * Math.round((centre - raw) / 360), y: m.m42, z: m.m43 };
  }

  /** Too many clicks too fast: a tre flip, high, landing on the other side. */
  private treFlip(): void {
    this.frenzy = true;
    const flipper = this.flipper().nativeElement;
    const kick = this.kick().nativeElement;
    // Start from wherever a running flip has got to, so nothing jumps.
    const from = this.pose(flipper).angle;
    this.from = from;
    flipper.getAnimations().forEach((a) => a.cancel());
    this.shadow().nativeElement.getAnimations().forEach((a) => a.cancel());
    kick.getAnimations().forEach((a) => a.cancel());
    const to = this.angle + FRENZY.turns;
    this.angle = to;
    this.flipped.update((f) => !f);
    flipper.style.transform = `rotateY(${to}deg)`;

    const timing = { duration: FRENZY.duration };
    const spin = this.play(flipper, 
      [
        { transform: `rotateY(${from}deg)`, easing: 'cubic-bezier(0.25, 0.6, 0.4, 1)' },
        { transform: `rotateY(${to + 8}deg)`, offset: 0.78, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
        { transform: `rotateY(${to}deg)` },
      ],
      timing,
    );
    const pose = (lift: number, k: number, squash = 1) =>
      `translateY(${lift}px) rotateZ(${360 * k}deg) rotateX(${360 * k}deg) scale(${1 / squash}, ${squash})`;
    this.play(kick, 
      [
        // Crouch, pop, hang at the top, drop, squash on landing, settle.
        { transform: pose(0, 0), easing: 'ease-out' },
        { transform: pose(6, 0, 0.94), offset: 0.08, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { transform: pose(-FRENZY.rise, 0.55), offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)' },
        { transform: pose(3, 1, 0.93), offset: 0.78, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
        { transform: pose(-2, 1, 1.02), offset: 0.9 },
        { transform: pose(0, 1) },
      ],
      timing,
    );
    this.play(this.shadow().nativeElement, 
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(1.05)', opacity: 1, offset: 0.08 },
        { transform: 'scale(0.55)', opacity: 0.25, offset: 0.45 },
        { transform: 'scale(1.08)', opacity: 1, offset: 0.78 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      timing,
    );
    spin.finished
      .catch(() => undefined)
      .then(() => {
        this.frenzy = false;
        // The trick spans 1.5 turns; the next click reads its angle against a half turn again.
        this.from = this.angle;
      });
  }

  /** The card leans toward a mouse pointer. Touch gets no tilt: there's nothing to follow. */
  onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || this.still.matches) return;
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const nx = ((event.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((event.clientY - r.top) / r.height) * 2 - 1;
    this.tiltTarget = { x: -ny * TILT.x, y: nx * TILT.y };
    this.followTilt();
  }

  onPointerLeave(): void {
    this.tiltTarget = { x: 0, y: 0 };
    this.followTilt();
  }

  /**
   * Eases the lean toward the pointer once per frame. A CSS transition restarted on every
   * pointermove stutters in Firefox; following in a frame loop stays smooth everywhere.
   */
  private followTilt(): void {
    if (this.tiltFrame) return;
    this.unrest();
    const el = this.tilt().nativeElement;
    const step = () => {
      const t = this.tiltTarget;
      const n = this.tiltNow;
      n.x += (t.x - n.x) * TILT.follow;
      n.y += (t.y - n.y) * TILT.follow;
      const done = Math.abs(t.x - n.x) < 0.02 && Math.abs(t.y - n.y) < 0.02;
      if (done) this.tiltNow = { ...t };
      const flat = done && !t.x && !t.y;
      el.style.transform = flat
        ? ''
        : `rotateX(${this.tiltNow.x.toFixed(3)}deg) rotateY(${this.tiltNow.y.toFixed(3)}deg)`;
      if (!done) {
        this.tiltFrame = requestAnimationFrame(step);
        return;
      }
      this.tiltFrame = 0;
      if (flat) this.settle();
    };
    this.tiltFrame = requestAnimationFrame(step);
  }

  /** Every card animation goes through here: the card leaves its flat rest pose while it moves. */
  private play(el: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation {
    this.unrest();
    const animation = el.animate(keyframes, options);
    animation.finished.then(() => this.settle(), () => undefined);
    return animation;
  }

  /**
   * At rest the card leaves 3D (see .rest in the styles): Firefox draws a 3D scene as a
   * picture and scales it into place, which blurs the text and the QR even when flat.
   */
  private settle(): void {
    const moving = [this.flipper(), this.kick(), this.stage(), this.shadow()]
      .flatMap((r) => r.nativeElement.getAnimations())
      .some((a) => a.playState === 'running' || a.pending);
    if (moving || this.tiltFrame || this.tiltNow.x || this.tiltNow.y) return;
    this.stage().nativeElement.classList.add('rest');
  }

  private unrest(): void {
    this.stage().nativeElement.classList.remove('rest');
  }

  /** Shrinks back into the word. The popover keeps the card visible until this ends. */
  private leave(): void {
    if (this.still.matches) return;
    const stage = this.stage().nativeElement;
    this.kick().nativeElement.getAnimations().forEach((a) => a.cancel());
    stage.getAnimations().forEach((a) => a.cancel());
    const word = this.wordBox();
    stage.style.transformOrigin = word.origin;
    this.play(stage, 
      [
        { transform: 'scale(1)', opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { transform: `scale(${word.scale})`, opacity: 0 },
      ],
      { duration: GROW.closeDuration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
    );
  }

  /**
   * Where the word sits, as a transform origin on the stage, and how small the card has
   * to be to match it. Falls back to just under the card when there is no word around it.
   * Call it with the stage's own animations stopped, so its box is the real one.
   */
  private wordBox(): { origin: string; scale: number } {
    const stage = this.stage().nativeElement;
    const trigger = this.host.nativeElement.closest('app-word-popover')?.querySelector('.trigger');
    const cardWidth = this.kick().nativeElement.offsetWidth;
    if (!trigger || !cardWidth) return { origin: `50% calc(100% + ${GROW.gap}px)`, scale: 0.2 };
    const s = stage.getBoundingClientRect();
    const w = trigger.getBoundingClientRect();
    const x = w.left + w.width / 2 - s.left;
    const y = w.top + w.height / 2 - s.top;
    return {
      origin: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
      scale: Math.min(0.4, Math.max(0.12, w.width / cardWidth)),
    };
  }

  /** Every open starts on the front, with a trick it didn't do last time. */
  private enter(): void {
    this.angle = 0;
    this.from = 0;
    this.flipped.set(false);
    this.frenzy = false;
    this.clicks = [];
    const flipper = this.flipper().nativeElement;
    flipper.getAnimations().forEach((a) => a.cancel());
    flipper.style.transform = '';
    this.tilt().nativeElement.style.transform = '';
    cancelAnimationFrame(this.tiltFrame);
    this.tiltFrame = 0;
    this.tiltNow = { x: 0, y: 0 };
    this.tiltTarget = { x: 0, y: 0 };
    if (this.still.matches) return this.settle();

    const stage = this.stage().nativeElement;
    stage.getAnimations().forEach((a) => a.cancel());
    const word = this.wordBox();
    let pick = Math.floor(Math.random() * (TRICKS.length - 1));
    if (pick >= this.lastTrick && this.lastTrick >= 0) pick++;
    this.lastTrick = pick;
    const t = TRICKS[pick];
    const pose = (k: number, lift: number, wobble: number, scale: number) =>
      `translateY(${lift}px) rotateZ(${t.z * k + wobble}deg) rotateY(${t.y * k}deg) rotateX(${t.x * k}deg) scale(${scale})`;

    this.play(this.kick().nativeElement, 
      [
        { transform: pose(0, 16, -2 * t.wobble, 1), easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
        { transform: pose(0.53, -t.rise, t.wobble, 1), offset: 0.5, easing: 'cubic-bezier(0.45, 0, 0.7, 0.4)' },
        { transform: pose(1, 5, -0.4 * t.wobble, 1), offset: 0.8, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
        { transform: pose(1, 0, 0, 1) },
      ],
      { duration: t.duration, fill: 'backwards' },
    );
    // Growing and fading go on the stage, outside the 3D card: opacity on the card itself
    // would flatten it, and the front would show through mirrored instead of the QR side.
    stage.style.transformOrigin = word.origin;
    this.play(stage, 
      [
        // Grows as it rises, so it's still small while it clears the word.
        { transform: `scale(${word.scale})`, opacity: 0, easing: 'cubic-bezier(0.33, 0.4, 0.4, 1)' },
        { opacity: 1, offset: 0.08 },
        { transform: 'scale(1)', opacity: 1, offset: 0.55 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: t.duration, fill: 'backwards' },
    );
    this.play(this.shadow().nativeElement, 
      [
        { transform: 'scale(0.7)', opacity: 0 },
        { transform: 'scale(0.6)', opacity: 0.35, offset: 0.5 },
        { transform: 'scale(1.04)', opacity: 1, offset: 0.8 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: t.duration, fill: 'backwards' },
    );
  }
}
