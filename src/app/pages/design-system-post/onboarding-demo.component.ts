import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { LucideAngularModule, Check } from 'lucide-angular';
import { DemoFrameComponent, Mode } from './demo-frame.component';

type Pick = { id: string; title: string; venue: string; years: string; img: string };

/**
 * paraskinio's «ποιες έχεις δει;» page (pages/welcome/seen-page), in its 420px column: pick shows,
 * each gets an «είδα» sticker in the next brand colour, then «πρόσθεσε» plays the curtain call.
 * Timings, curves and sizes are copied from seen-page.css.
 */
@Component({
  selector: 'app-onboarding-demo',
  standalone: true,
  imports: [DemoFrameComponent, LucideAngularModule],
  template: `
    <app-demo-frame label="Adding the shows you've seen" [(mode)]="mode" [showEra]="false">
      <div class="col">
        @if (!done()) {
          <h3 class="ask">ποιες έχεις δει;</h3>
          <p class="lede">Πάτα όσες θυμάσαι, φετινές ή παλιότερες. Μπαίνουν στο ημερολόγιό σου, χωρίς μέρα.</p>
          <ul class="grid">
            @for (s of shows; track s.id) {
              <li>
                <button
                  type="button"
                  class="tile"
                  [class]="'tone-' + (picked().get(s.id) ?? 0)"
                  [attr.aria-pressed]="picked().has(s.id)"
                  (click)="toggle(s.id)"
                >
                  <span class="frame">
                    <img [src]="'assets/images/paraskinio/design-system/' + s.img" alt="" width="200" height="150" />
                    @if (picked().has(s.id)) {
                      <span class="seen"><i-lucide [img]="Check" [size]="14" [strokeWidth]="2.5" />είδα</span>
                    }
                  </span>
                  <span class="name">{{ s.title }}</span>
                  <span class="meta"><span class="venue">{{ s.venue }}</span><span class="years">· {{ s.years }}</span></span>
                </button>
              </li>
            }
          </ul>
          <div class="bar">
            <button type="button" class="btn primary" [disabled]="!picked().size" (click)="add()">{{ addLabel() }}</button>
            <button type="button" class="btn later">αργότερα</button>
          </div>
        } @else {
          <div class="done">
            <div class="stack" aria-hidden="true" [style.--n]="stack().length">
              @for (s of stack(); track s.id; let i = $index) {
                <span class="card" [style.--i]="i">
                  <img [src]="'assets/images/paraskinio/design-system/' + s.img" alt="" />
                </span>
              }
              @for (k of sparks; track k) {
                <span class="spark s{{ k }}"></span>
              }
              <span class="seen stamp tone-0"><i-lucide [img]="Check" [size]="14" [strokeWidth]="2.5" />είδα</span>
            </div>
            <h3 class="ready" tabindex="-1" #ready>έτοιμο.</h3>
            <p class="added">
              {{ added() === 1 ? 'Μπήκε 1 παράσταση' : 'Μπήκαν ' + added() + ' παραστάσεις' }} στο ημερολόγιό σου, χωρίς
              μέρα. Πότε τις είδες και τι σου άφησαν, τα συμπληρώνεις όποτε θες από το προφίλ σου.
            </p>
            <button type="button" class="btn primary" (click)="reset()">συνέχεια</button>
          </div>
        }
      </div>
      <span caption>
        Pick a few, then add them. Each sticker takes the next brand colour, and «συνέχεια» starts over here.
      </span>
    </app-demo-frame>
  `,
  styles: `
    /* form-page.css and seen-page.css */
    .col {
      max-width: 420px;
      margin: 0 auto;
      padding: 40px 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .ask,
    .ready {
      margin: 0;
      font-size: 44px;
      font-weight: 800;
      line-height: 1.05;
      letter-spacing: -0.03em;
      text-wrap: balance;
    }
    /* The ticks after the last word, turned to face it. */
    .ask::after {
      content: '';
      display: inline-block;
      width: 34px;
      height: 28px;
      margin-left: 4px;
      vertical-align: 0.4em;
      rotate: 55deg;
      background-color: var(--ink);
      mask: url('/paraskinio/marks/ticks.svg') center / contain no-repeat;
    }
    .lede {
      margin: 0;
      font-size: 16px;
      color: var(--ink-muted);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tile {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 100%;
      padding: 0;
      border: 0;
      border-radius: 12px;
      background: none;
      color: var(--ink);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .tile:focus-visible {
      outline: 3px solid var(--violet-text);
      outline-offset: 2px;
    }
    .frame {
      position: relative;
      display: block;
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: var(--field);
    }
    .frame img,
    .card img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    /* The ring, on a layer over the photo. */
    .frame::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      box-shadow: inset 0 0 0 3px var(--tone, var(--pink));
      opacity: 0;
      transition: opacity 120ms ease-out;
      pointer-events: none;
    }
    .tile[aria-pressed='true'] .frame::after {
      opacity: 1;
    }
    .name {
      display: -webkit-box;
      overflow: hidden;
      font-size: 16px;
      font-weight: 500;
      line-height: 1.25;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .meta {
      display: flex;
      gap: 4px;
      min-width: 0;
      font-size: 13px;
      color: var(--ink-muted);
      white-space: nowrap;
    }
    .venue {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .years {
      flex: none;
    }

    /* «είδα»: pink on the brand board, stuck on by hand, a little crooked. */
    .seen {
      position: absolute;
      top: 8px;
      left: 8px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px 4px 8px;
      border-radius: 999px;
      background: var(--tone, var(--pink));
      color: var(--tone-ink, var(--on-brand));
      box-shadow: 0 0 0 2px var(--sticker-edge), var(--shadow-2);
      font-size: 12px;
      font-weight: 600;
      rotate: -4deg;
      transform-origin: 30% 60%;
    }
    .tone-0 { --tone: var(--pink); }
    .tone-1 { --tone: var(--lime); }
    .tone-2 { --tone: var(--violet); --tone-ink: var(--on-violet); }
    .tone-3 { --tone: var(--orange); }
    .frame .seen {
      animation: slap 220ms linear(0, 0.5 15%, 0.95 35%, 1.04 55%, 1) both;
    }
    @keyframes slap {
      from {
        scale: 0.8;
        rotate: -8deg;
        opacity: 0;
      }
      30% {
        opacity: 1;
      }
    }

    .bar {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 8px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 22px;
      border: 0;
      border-radius: 999px;
      font: inherit;
      font-weight: 600;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      transition:
        scale 120ms ease-out,
        background-color 150ms ease-out;
    }
    .btn:active:not(:disabled) {
      scale: 0.96;
    }
    .primary {
      background: var(--violet);
      color: var(--on-violet);
    }
    .primary:disabled {
      background: var(--disabled-bg);
      color: var(--disabled-fg);
      cursor: not-allowed;
    }
    .later {
      background: none;
      color: var(--ink-muted);
      font-weight: 500;
    }

    /*
     * «έτοιμο»: a curtain call. The last three picked are dealt like cards, take a bow one after
     * another, the «είδα» stamp lands, the crown drops on, and the brand marks pop out.
     *     0ms  cards dealt (60ms apart)
     *   380ms  cards bow (70ms apart)
     *   640ms  stamp slaps on
     *   760ms  crown drops
     *   820ms  marks pop out (40ms apart)
     */
    .done {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .stack {
      position: relative;
      height: 192px;
      margin-top: 16px;
    }
    .stack::before {
      content: '';
      position: absolute;
      z-index: 2;
      width: 40px;
      height: 30px;
      top: -14px;
      left: calc(50% - 20px);
      rotate: -6deg;
      background-color: var(--pink);
      mask: url('/paraskinio/marks/crown.svg') center / contain no-repeat;
      animation: crown 320ms var(--ease-bounce) 760ms backwards;
    }
    @keyframes crown {
      from {
        opacity: 0;
        translate: 0 -18px;
        rotate: -20deg;
      }
    }
    .spark {
      position: absolute;
      z-index: 0;
      left: calc(50% + var(--x) - 13px);
      top: var(--y);
      width: 26px;
      height: 26px;
      rotate: var(--r);
      background-color: var(--c);
      mask: var(--m) center / contain no-repeat;
      animation: spark 340ms var(--ease-bounce) backwards;
      animation-delay: calc(820ms + var(--k) * 40ms);
    }
    @keyframes spark {
      from {
        opacity: 0;
        scale: 0.2;
        translate: calc(var(--x) * -0.7) calc(96px - var(--y));
      }
    }
    .s0 { --x: -150px; --y: 34px; --r: -70deg; --k: 0; --c: var(--ink); --m: url('/paraskinio/marks/ticks.svg'); }
    .s1 { --x: -138px; --y: 150px; --r: 12deg; --k: 1; --c: var(--lime); --m: url('/paraskinio/marks/asterisk.svg'); }
    .s2 { --x: 150px; --y: 128px; --r: -10deg; --k: 2; --c: var(--violet-text); --m: url('/paraskinio/marks/twirl.svg'); }
    .s3 { --x: 144px; --y: 6px; --r: 18deg; --k: 3; --c: var(--orange); --m: url('/paraskinio/marks/burst.svg'); }
    .s4 { --x: -66px; --y: -6px; --r: -14deg; --k: 4; --c: var(--pink); --m: url('/paraskinio/marks/dots.svg'); }
    .card {
      position: absolute;
      z-index: 1;
      left: calc(50% - 64px + (var(--i) - (var(--n) - 1) / 2) * 56px);
      top: 12px;
      width: 128px;
      aspect-ratio: 3 / 4;
      border-radius: 12px;
      overflow: hidden;
      background: var(--field);
      box-shadow: 0 0 0 3px var(--card), 0 6px 16px rgb(var(--shade) / 0.14);
      rotate: calc((var(--i) - (var(--n) - 1) / 2) * 7deg);
      animation:
        deal 260ms var(--ease-out) backwards,
        bow 360ms ease-in-out;
      animation-delay: calc(var(--i) * 60ms), calc(380ms + var(--i) * 70ms);
    }
    @keyframes deal {
      from {
        opacity: 0;
        translate: 0 12px;
      }
    }
    @keyframes bow {
      45% {
        translate: 0 10px;
        scale: 0.97;
      }
    }
    .stamp {
      z-index: 2;
      left: auto;
      top: 24px;
      right: calc(50% - 64px - (var(--n) - 1) * 28px - 24px);
      rotate: 8deg;
      padding: 6px 14px 6px 10px;
      font-size: 14px;
      animation: slap 220ms linear(0, 0.5 15%, 0.95 35%, 1.04 55%, 1) 640ms both;
    }
    .ready {
      text-align: center;
    }
    .ready:focus {
      outline: none;
    }
    .added {
      max-width: 34ch;
      margin: -4px auto 8px;
      color: var(--ink-muted);
      text-align: center;
      text-wrap: pretty;
    }
    @media (max-width: 420px) {
      .col {
        padding: 28px 16px 20px;
      }
      .ask,
      .ready {
        font-size: 36px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .frame::after {
        transition: none;
      }
      .card,
      .stack::before,
      .stamp,
      .spark,
      .frame .seen {
        animation: none;
      }
    }
  `,
})
export class OnboardingDemoComponent {
  readonly mode = signal<Mode>(inject(ThemeService).theme());
  private readonly readyEl = viewChild<ElementRef<HTMLElement>>('ready');

  protected readonly Check = Check;
  protected readonly sparks = [0, 1, 2, 3, 4];
  protected readonly shows: Pick[] = [
    { id: 'spyridoula', title: 'Σπυριδούλα', venue: 'Θέατρο Αλκμήνη', years: '2026–2027', img: 'spyridoula-480.jpg' },
    { id: 'foni', title: 'Η Ανθρώπινη Φωνή', venue: 'Θέατρο Αλκμήνη', years: '2026', img: 'i-anthropini-foni-480.jpg' },
    { id: 'asthenis', title: 'Ο κατά φαντασίαν ασθενής', venue: 'Θέατρο Θυμέλη', years: '2026–2027', img: 'o-kata-fantasian-asthenis-480.jpg' },
    { id: 'ektos', title: 'Εκτός', venue: 'Calderone Art Space', years: '2026–2027', img: 'ektos-480.jpg' },
  ];

  /** Picked shows in the order they were picked, each with its colour (0 to 3). */
  protected readonly picked = signal(new Map<string, number>());
  private nextTone = 0;
  protected readonly done = signal(false);
  protected readonly added = signal(0);
  protected readonly stack = computed(() =>
    [...this.picked().keys()].slice(-3).map((id) => this.shows.find((s) => s.id === id)!),
  );
  protected readonly addLabel = computed(() => {
    const n = this.picked().size;
    return n === 1 ? 'πρόσθεσε 1 παράσταση' : n ? `πρόσθεσε ${n} παραστάσεις` : 'πρόσθεσε παραστάσεις';
  });

  protected toggle(id: string): void {
    const next = new Map(this.picked());
    if (next.has(id)) next.delete(id);
    else next.set(id, this.nextTone++ % 4);
    this.picked.set(next);
  }

  protected add(): void {
    this.added.set(this.picked().size);
    this.done.set(true);
    setTimeout(() => this.readyEl()?.nativeElement.focus({ preventScroll: true }));
  }

  protected reset(): void {
    this.picked.set(new Map());
    this.nextTone = 0;
    this.done.set(false);
  }
}
