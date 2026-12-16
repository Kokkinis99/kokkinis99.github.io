import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LucideAngularModule, Pause, Play, X } from 'lucide-angular';
import { SoundService } from '../../../core/services/sound.service';

export type Song = {
  title: string;
  artist: string;
  imageUrl: string;
  audioUrl: string;
  trackUrl: string;
};

/** A 33⅓ rpm record turns once every 1.8 s, so one turn of the platter is 1.8 s of song. */
const SECONDS_PER_TURN = 1.8;
const RAD_PER_SECOND = (2 * Math.PI) / SECONDS_PER_TURN;
/** How long the motor takes to bring the platter back to speed after you let go, or to stop it. */
const MOTOR_SECONDS = 0.35;
const MOTION_MS = 500;

/**
 * Plays the decoded song at whatever speed and direction the platter turns, so scratching moves
 * through the real track. The rate glides toward its target over a few milliseconds, which keeps
 * the sudden stops and reversals of a scratch free of clicks.
 */
const DECK_WORKLET = `
class Deck extends AudioWorkletProcessor {
  constructor() {
    super();
    this.left = null;
    this.right = null;
    this.pos = 0;
    this.rate = 0;
    this.target = 0;
    this.tick = 0;
    this.port.onmessage = ({ data }) => {
      if (data.left) { this.left = data.left; this.right = data.right || data.left; }
      if (data.target !== undefined) this.target = data.target;
      if (data.seek !== undefined) this.pos = data.seek * sampleRate;
    };
  }
  process(_, outputs) {
    const out = outputs[0];
    const L = out[0];
    const R = out[1] || out[0];
    const a = this.left;
    if (!a) return true;
    const b = this.right;
    const end = a.length - 2;
    for (let i = 0; i < L.length; i++) {
      this.rate += (this.target - this.rate) * 0.003;
      this.pos += this.rate;
      if (this.pos < 0) { this.pos = 0; this.rate = 0; }
      if (this.pos > end) { this.pos = end; this.rate = 0; this.target = 0; this.port.postMessage({ ended: true }); }
      const j = this.pos | 0;
      const f = this.pos - j;
      L[i] = a[j] + (a[j + 1] - a[j]) * f;
      R[i] = b[j] + (b[j + 1] - b[j]) * f;
    }
    if (++this.tick % 16 === 0) this.port.postMessage({ pos: this.pos / sampleRate });
    return true;
  }
}
registerProcessor('deck', Deck);
`;

let songBytes: Promise<ArrayBuffer> | null = null;

/** Starts downloading the song early, on hover, so the player is ready by the time it opens. */
export function prefetchSong(url: string): void {
  songBytes ??= fetch(url).then((r) => r.arrayBuffer());
}

@Component({
  selector: 'app-music-player',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './music-player.component.html',
  styleUrl: './music-player.component.scss',
})
export class MusicPlayerComponent implements OnInit, OnDestroy {
  private readonly soundService = inject(SoundService);

  readonly song = input.required<Song>();
  readonly closed = output<void>();
  readonly closingStarted = output<void>();

  readonly panelReady = signal(false);
  readonly closing = signal(false);
  readonly ready = signal(false);
  readonly playing = signal(false);
  readonly scratching = signal(false);
  readonly elapsed = signal(0);
  readonly duration = signal(0);

  readonly playIcon = Play;
  readonly pauseIcon = Pause;
  readonly closeIcon = X;

  private readonly platter = viewChild.required<ElementRef<HTMLElement>>('platter');

  private ctx: AudioContext | null = null;
  private deck: AudioWorkletNode | null = null;
  private frame = 0;
  private lastTime = 0;
  private angle = 0;
  /** The platter's speed in song-seconds per second: 1 is normal play, negative is backwards. */
  private rate = 0;
  private grabbed = false;
  private grabAngle = 0;
  private dragTurned = 0;

  ngOnInit(): void {
    this.soundService.playOpen();
    requestAnimationFrame(() => {
      this.panelReady.set(true);
      // Focus moves into the player, onto the record: Space plays, arrows skip. (The play button
      // is disabled until the song has loaded, and a disabled button can't take focus.)
      this.platter().nativeElement.parentElement?.focus({ preventScroll: true });
    });
    this.load();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.ctx?.close();
  }

  private async load(): Promise<void> {
    // Created inside the click that opened the player, so the browser lets it make sound.
    const ctx = new AudioContext();
    this.ctx = ctx;
    const url = URL.createObjectURL(new Blob([DECK_WORKLET], { type: 'text/javascript' }));
    prefetchSong(this.song().audioUrl);
    const [bytes] = await Promise.all([songBytes!, ctx.audioWorklet.addModule(url)]);
    URL.revokeObjectURL(url);
    // decodeAudioData takes ownership of the bytes, so hand it a copy and keep the download.
    const buffer = await ctx.decodeAudioData(bytes.slice(0));
    if (this.ctx !== ctx) return;

    const deck = new AudioWorkletNode(ctx, 'deck', { outputChannelCount: [2] });
    deck.connect(ctx.destination);
    deck.port.postMessage({
      left: buffer.getChannelData(0),
      right: buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : undefined,
    });
    deck.port.onmessage = ({ data }) => {
      if (data.pos !== undefined) {
        const s = Math.floor(data.pos);
        if (s !== this.elapsed()) this.elapsed.set(s);
      }
      if (data.ended) {
        this.playing.set(false);
        deck.port.postMessage({ seek: 0 });
      }
    };
    this.deck = deck;
    this.duration.set(Math.floor(buffer.duration));
    this.ready.set(true);
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  private tick(time: number): void {
    const dt = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;

    if (this.grabbed || this.dragTurned) {
      // Under the hand, the platter moves exactly as far as the hand did since the last frame,
      // including a flick that starts and ends between two frames.
      this.rate = dt > 0 ? this.dragTurned / RAD_PER_SECOND / dt : 0;
      this.angle += this.dragTurned;
      this.dragTurned = 0;
    } else {
      const motor = this.playing() ? 1 : 0;
      this.rate += (motor - this.rate) * Math.min(1, dt / MOTOR_SECONDS * 3);
      this.angle += this.rate * RAD_PER_SECOND * dt;
    }

    this.deck?.port.postMessage({ target: this.rate });
    this.platter().nativeElement.style.transform = `rotate(${this.angle}rad)`;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  togglePlay(): void {
    if (!this.ready()) return;
    this.ctx?.resume();
    this.playing.update((p) => !p);
  }

  onGrab(event: PointerEvent): void {
    if (!this.ready() || event.button !== 0) return;
    this.ctx?.resume();
    const el = event.currentTarget as HTMLElement;
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      // A pointer the browser no longer tracks; the drag still works while it stays on the record.
    }
    this.grabbed = true;
    this.scratching.set(true);
    this.grabAngle = this.pointerAngle(event, el);
    this.dragTurned = 0;
  }

  onDrag(event: PointerEvent): void {
    if (!this.grabbed) return;
    const a = this.pointerAngle(event, event.currentTarget as HTMLElement);
    let d = a - this.grabAngle;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    this.dragTurned += d;
    this.grabAngle = a;
  }

  onRelease(): void {
    this.grabbed = false;
    this.scratching.set(false);
  }

  /** Arrow keys move the needle 5 seconds, for people who can't drag. */
  onPlatterKey(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' ? 5 : event.key === 'ArrowLeft' ? -5 : 0;
    if (step) {
      event.preventDefault();
      const to = Math.max(0, Math.min(this.duration(), this.elapsed() + step));
      this.deck?.port.postMessage({ seek: to });
      this.elapsed.set(Math.floor(to));
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.togglePlay();
    }
  }

  time(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  close(): void {
    if (this.closing()) return;
    this.soundService.playClose();
    this.playing.set(false);
    this.closing.set(true);
    this.closingStarted.emit();
    setTimeout(() => this.closed.emit(), MOTION_MS);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  private pointerAngle(event: PointerEvent, el: HTMLElement): number {
    const r = el.getBoundingClientRect();
    return Math.atan2(event.clientY - (r.top + r.height / 2), event.clientX - (r.left + r.width / 2));
  }
}
