import {
  inject,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AvatarPinComponent } from './avatar-pin.component';

/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD
 *
 *    0ms   card grows out of the word; the globe comes in from afar:
 *          55% size and faded, 160° east and 24° south of Athens
 *    0ms   it grows to full size (700ms) while it spins west and up,
 *          slowing down onto Athens (spring)
 *  250ms   the caption and the button fade up under it
 *  650ms   the skull pin drops onto Athens, then pulses
 *   drag   turns the globe; let go and it coasts to a stop
 *  share   "How far are you?" asks the browser for a location; the globe
 *          turns to you, then follows the arc as it draws to Athens.
 *          Close by, it stops halfway so both ends show; far away, it rides
 *          all the way, so even the other side of the world works.
 * ───────────────────────────────────────────────────────── */

const GLOBE = {
  size:        232,   // px, CSS
  tilt:         28,   // ° of latitude at the centre at rest, so Europe sits upright
  entrySpin:   160,   // ° east of Athens where the entry spin starts
  entryRise:    24,   // ° south of the rest view it starts, so it comes in on a diagonal
  entryZoom:  0.55,   // size it starts at, as if from far away
  entryMs:     700,   // ms to reach full size
  spring:     0.09,   // share of the remaining turn covered per frame while settling
  coast:      0.93,   // velocity kept per frame after a drag
  dragGain:   0.45,   // ° per px dragged
  keyStep:      15,   // ° per arrow key press
  tripFrames:   50,   // frames for the trip from you to Athens…
  tripPerKm:  1 / 200, // …plus this many per km, so far trips take longer (≈2.5 s at most)
  bothShowKm: 7000,   // closer than this, the trip ends halfway with both ends in view
};

const ATHENS = { lat: 37.9838, lon: 23.7275 };
const EARTH_KM = 6371;
const RAD = Math.PI / 180;

type Mode = 'settle' | 'trip' | 'drag' | 'coast' | 'rest';
type Point = { lat: number; lon: number };

@Component({
  selector: 'app-athens-globe',
  standalone: true,
  imports: [AvatarPinComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './athens-globe.component.html',
  styleUrl: './athens-globe.component.scss',
})
export class AthensGlobeComponent implements OnDestroy {
  /** True while the card is open: the globe only draws then. */
  readonly active = input(false);

  readonly size = GLOBE.size;
  readonly pin = signal({ x: 0, y: 0, front: false });
  readonly status = signal<'idle' | 'asking' | 'denied' | 'done'>('idle');
  private readonly you = signal<{ lat: number; lon: number } | null>(null);

  readonly answer = computed(() => {
    const you = this.you();
    if (!you) return '';
    const km = Math.round(distanceKm(you, ATHENS));
    const far = new Intl.NumberFormat('en-GB').format(Math.round(km / 10) * 10);
    if (km < 30) return "You're in Athens too. Say hi!";
    if (km > 19_500) return "You're about as far from Athens as anyone can be. Hi from the other side!";
    if (km > 15_000) return `You're about ${far} km away, nearly the other side of the world.`;
    return `You're about ${far} km from Athens`;
  });

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private dots: Float32Array | null = null;
  private colour = { land: '#999', edge: '#ddd', you: '#111', line: '#c90' };
  private rot = { lon: ATHENS.lon, lat: GLOBE.tilt };
  private target = { lon: ATHENS.lon, lat: GLOBE.tilt };
  private vel = { lon: 0, lat: 0 };
  private mode: Mode = 'rest';
  private arc = 0;
  /** Where the trip starts: you, nudged a degree if you're exactly opposite Athens. */
  private from: Point | null = null;
  private trip = { t: 0, frames: 1, end: 1 };
  private afterSettle: Mode | null = null;
  private frame = 0;
  private last: { x: number; y: number } | null = null;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    effect(() => {
      const on = this.active();
      untracked(() => (on ? void this.open() : this.close()));
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  private async open(): Promise<void> {
    // Hidden until the dots are in, so a first open never shows an empty globe arriving.
    const stage = this.stage().nativeElement;
    if (!this.still.matches) stage.style.opacity = '0';
    if (!this.dots) {
      const { LAND_DOTS } = await import('./globe-dots');
      this.dots = Float32Array.from(LAND_DOTS);
    }
    if (!this.active()) return;
    this.readColours();
    this.setupCanvas();
    const home = this.homeView();
    this.target = home;
    this.rot = this.still.matches
      ? { ...home }
      : { lon: home.lon + GLOBE.entrySpin, lat: home.lat - GLOBE.entryRise };
    this.arc = this.you() ? 1 : 0;
    this.run('settle');
    this.arrive(stage);
  }

  /** The globe grows in from far away; the words under it follow a beat later. */
  private arrive(stage: HTMLElement): void {
    stage.style.opacity = '';
    if (this.still.matches) return;
    const out = 'cubic-bezier(0.16, 1, 0.3, 1)';
    stage.animate(
      [
        { transform: `scale(${GLOBE.entryZoom})`, opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: GLOBE.entryMs, easing: out },
    );
    for (const el of Array.from(this.host.nativeElement.children)) {
      if (el === stage) continue;
      el.animate(
        [
          { transform: 'translateY(6px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, delay: 250, easing: out, fill: 'backwards' },
      );
    }
  }

  private close(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.mode = 'rest';
    this.pin.update((p) => ({ ...p, front: false }));
  }

  /** Athens in front; once you've shared, the halfway point if both ends fit on one side. */
  private homeView(): Point {
    const from = this.from;
    if (!from || distanceKm(from, ATHENS) > GLOBE.bothShowKm) return { lon: ATHENS.lon, lat: GLOBE.tilt };
    const mid = slerp(from, ATHENS, 0.5);
    return { lon: mid.lon, lat: clamp(mid.lat, -45, 60) };
  }

  /** Turns to you first, then rides the arc to Athens (or halfway, when close). */
  private startTrip(): void {
    const from = this.from!;
    const km = distanceKm(from, ATHENS);
    this.trip = {
      t: 0,
      frames: Math.round(GLOBE.tripFrames + km * GLOBE.tripPerKm),
      end: km > GLOBE.bothShowKm ? 1 : 0.5,
    };
    this.arc = 0;
    this.target = { lon: from.lon, lat: clamp(from.lat, -70, 70) };
    this.afterSettle = 'trip';
    this.run('settle');
  }

  // ── Input ─────────────────────────────────────────────

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.afterSettle = null;
    try {
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    } catch {}
    this.last = { x: event.clientX, y: event.clientY };
    this.vel = { lon: 0, lat: 0 };
    this.run('drag');
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.last) return;
    const dx = event.clientX - this.last.x;
    const dy = event.clientY - this.last.y;
    this.last = { x: event.clientX, y: event.clientY };
    this.vel = { lon: -dx * GLOBE.dragGain, lat: dy * GLOBE.dragGain };
    this.turn(this.vel.lon, this.vel.lat);
  }

  onPointerUp(): void {
    if (!this.last) return;
    this.last = null;
    this.run(this.still.matches ? 'rest' : 'coast');
  }

  onKey(event: KeyboardEvent): void {
    const step = GLOBE.keyStep;
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (event.key === 'Home') {
      event.preventDefault();
      this.target = this.homeView();
      this.run('settle');
      return;
    }
    const t = turns[event.key];
    if (!t) return;
    event.preventDefault();
    this.target = { lon: this.rot.lon + t[0], lat: clamp(this.rot.lat + t[1], -70, 70) };
    this.run('settle');
  }

  /** Asks the browser for a location. It stays in this page; nothing is sent anywhere. */
  findMe(): void {
    if (this.status() === 'asking') return;
    // The button goes away with the answer; keep keyboard focus in the card by moving it to the globe.
    const button = document.activeElement;
    const keepFocus = () => {
      if (document.activeElement === button || document.activeElement === document.body) {
        setTimeout(() => this.canvas().nativeElement.focus({ preventScroll: true }));
      }
    };
    if (!('geolocation' in navigator)) {
      this.status.set('denied');
      return;
    }
    this.status.set('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const you = {
          lat: Math.round(pos.coords.latitude * 10) / 10,
          lon: Math.round(pos.coords.longitude * 10) / 10,
        };
        // Exactly opposite Athens every way round is the shortest; nudging picks one.
        this.from = distanceKm(you, ATHENS) > 19_950 ? { lat: you.lat, lon: you.lon + 1 } : you;
        this.you.set(you);
        keepFocus();
        this.status.set('done');
        if (this.still.matches || !this.active()) {
          this.arc = 1;
          this.target = this.homeView();
          if (this.active()) this.run('settle');
        } else {
          this.startTrip();
        }
      },
      () => {
        keepFocus();
        this.status.set('denied');
      },
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 15_000 },
    );
  }

  // ── Loop ──────────────────────────────────────────────

  private run(mode: Mode): void {
    this.mode = mode;
    if (!this.frame) this.frame = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    this.frame = 0;
    if (!this.active()) return;
    let moving = this.mode === 'drag';
    // A drag mid-trip ends the ride but still finishes the line.
    if (this.mode !== 'trip' && this.mode !== 'settle' && this.from && this.arc < 1) {
      this.arc = Math.min(1, this.arc + 0.03);
      moving = true;
    }

    if (this.mode === 'settle') {
      const dLon = wrap(this.target.lon - this.rot.lon);
      const dLat = this.target.lat - this.rot.lat;
      if (this.still.matches || (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05)) {
        this.rot = { ...this.target };
        this.mode = this.afterSettle ?? 'rest';
        this.afterSettle = null;
        moving = this.mode !== 'rest';
      } else {
        this.turn(dLon * GLOBE.spring, dLat * GLOBE.spring);
        moving = true;
      }
    } else if (this.mode === 'trip' && this.from) {
      // The camera follows the arc's head, so the line never runs off the edge.
      this.trip.t = Math.min(1, this.trip.t + 1 / this.trip.frames);
      const e = easeInOut(this.trip.t);
      this.arc = this.trip.end === 1 ? e : Math.min(1, e * 1.4);
      const cam = slerp(this.from, ATHENS, e * this.trip.end);
      this.rot = { lon: cam.lon, lat: clamp(cam.lat, -70, 70) };
      if (this.trip.t >= 1) {
        this.arc = 1;
        this.target = this.homeView();
        this.mode = 'settle';
      }
      moving = true;
    } else if (this.mode === 'coast') {
      this.vel = { lon: this.vel.lon * GLOBE.coast, lat: this.vel.lat * GLOBE.coast };
      this.turn(this.vel.lon, this.vel.lat);
      if (Math.hypot(this.vel.lon, this.vel.lat) < 0.02) this.mode = 'rest';
      else moving = true;
    }


    this.draw();
    if (moving) this.frame = requestAnimationFrame(() => this.tick());
  }

  private turn(dLon: number, dLat: number): void {
    this.rot = { lon: wrap(this.rot.lon + dLon), lat: clamp(this.rot.lat + dLat, -70, 70) };
  }

  // ── Drawing ───────────────────────────────────────────

  private readColours(): void {
    const style = getComputedStyle(this.canvas().nativeElement);
    this.colour = {
      land: style.color,
      edge: style.getPropertyValue('--color-card-border').trim() || '#ddd',
      you: style.getPropertyValue('--color-text').trim() || '#111',
      line: style.getPropertyValue('--color-gold').trim() || '#c90',
    };
  }

  private setupCanvas(): void {
    const el = this.canvas().nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = GLOBE.size * dpr;
    el.height = GLOBE.size * dpr;
    el.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private draw(): void {
    const ctx = this.canvas().nativeElement.getContext('2d');
    if (!ctx || !this.dots) return;
    const s = GLOBE.size;
    const c = s / 2;
    const r = c - 3;
    const project = projector(this.rot, c, r);
    ctx.clearRect(0, 0, s, s);

    // The rim.
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = this.colour.edge;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Land, fading and shrinking toward the edge so it reads as round.
    ctx.fillStyle = this.colour.land;
    const d = this.dots;
    for (let i = 0; i < d.length; i += 2) {
      const p = project(d[i], d[i + 1]);
      if (p.z <= 0) continue;
      ctx.globalAlpha = 0.25 + 0.75 * p.z;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.6 + 0.8 * p.z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const you = this.you();
    const from = this.from;
    if (you && from) {
      // The arc from you to Athens, drawn over the surface.
      const steps = 72;
      const upto = Math.round(steps * this.arc);
      ctx.strokeStyle = this.colour.line;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      let pen = false;
      for (let k = 0; k <= upto; k++) {
        const q = slerp(from, ATHENS, k / steps);
        const p = project(q.lat, q.lon);
        if (p.z <= 0) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
        pen = true;
      }
      ctx.stroke();

      const p = project(you.lat, you.lon);
      if (p.z > 0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = this.colour.you;
        ctx.fill();
      }
    }

    const a = project(ATHENS.lat, ATHENS.lon);
    const front = a.z > 0.05;
    const x = Math.round(a.x * 10) / 10;
    const y = Math.round(a.y * 10) / 10;
    const now = this.pin();
    if (now.x !== x || now.y !== y || now.front !== front) this.pin.set({ x, y, front });
  }
}

/** Orthographic projection centred on rot; z is how much a point faces you, 0–1. */
function projector(rot: { lon: number; lat: number }, c: number, r: number) {
  const sinT = Math.sin(rot.lat * RAD);
  const cosT = Math.cos(rot.lat * RAD);
  return (lat: number, lon: number) => {
    const phi = lat * RAD;
    const dl = (lon - rot.lon) * RAD;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    const cosD = Math.cos(dl);
    return {
      x: c + r * cosP * Math.sin(dl),
      y: c - r * (cosT * sinP - sinT * cosP * cosD),
      z: sinT * sinP + cosT * cosP * cosD,
    };
  };
}

/** A point part-way along the great circle from a to b. */
function slerp(a: { lat: number; lon: number }, b: { lat: number; lon: number }, t: number) {
  const va = toVec(a);
  const vb = toVec(b);
  const dot = clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1);
  const w = Math.acos(dot);
  if (w < 1e-6) return { ...a };
  const ka = Math.sin((1 - t) * w) / Math.sin(w);
  const kb = Math.sin(t * w) / Math.sin(w);
  const v = [0, 1, 2].map((i) => ka * va[i] + kb * vb[i]);
  return { lat: Math.asin(clamp(v[2], -1, 1)) / RAD, lon: Math.atan2(v[1], v[0]) / RAD };
}

function toVec(p: { lat: number; lon: number }): number[] {
  const phi = p.lat * RAD;
  const lam = p.lon * RAD;
  return [Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)];
}

function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const va = toVec(a);
  const vb = toVec(b);
  return EARTH_KM * Math.acos(clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1));
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function wrap(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}
