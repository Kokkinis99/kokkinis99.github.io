import { Component, computed, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { LucideAngularModule, Bookmark, Check, ChevronDown } from 'lucide-angular';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';

@Component({
  selector: 'app-menu-demo',
  standalone: true,
  imports: [DemoFrameComponent, LucideAngularModule],
  template: `
    <app-demo-frame label="A menu's corners" [(era)]="era" [(mode)]="mode">
      <button controls type="button" class="body-sm solo" [attr.aria-pressed]="zoom()" (click)="zoom.set(!zoom())">
        zoom in
      </button>
      <div class="page" [class.zoomed]="zoom()" [style.--r.px]="c().r" [style.--p.px]="c().p" [style.--ir.px]="c().ir">
        <!-- The sentence on /shows (word-menu.ts): each blank underlined with a wave in its colour. -->
        <div class="sentence">
          Θέλω να δω
          <span class="blank lime">
            <span class="word">οτιδήποτε</span><i-lucide [img]="ChevronDown" [size]="18" />
            <div class="menu" role="menu" aria-label="Είδος">
              <svg class="guides" aria-hidden="true">
                <circle class="outer" [attr.cx]="c().r" [attr.cy]="c().r" [attr.r]="c().r" />
                <circle class="inner" [attr.cx]="c().p + c().ir" [attr.cy]="c().p + c().ir" [attr.r]="c().ir" />
                <circle class="dot outer" [attr.cx]="c().r" [attr.cy]="c().r" r="0.6" />
                <circle class="dot inner" [attr.cx]="c().p + c().ir" [attr.cy]="c().p + c().ir" r="0.6" />
              </svg>
              <div class="list">
                @for (g of genres; track g.name; let i = $index) {
                  <div role="menuitemradio" tabindex="-1" class="item" [class.on]="active() === i" [attr.aria-checked]="i === 0" (pointerenter)="active.set(i)">
                    <span class="name">{{ g.name }}</span>
                    @if (g.count) {
                      <span class="count">{{ g.count }}</span>
                    }
                    <i-lucide [img]="Check" [size]="16" class="check" [class.hide]="i !== 0" />
                  </div>
                }
              </div>
            </div>
          </span>
          <span class="blank violet"><span class="word">οπουδήποτε</span><i-lucide [img]="ChevronDown" [size]="18" /></span>
          <span class="blank orange"><span class="word">οποτεδήποτε</span><i-lucide [img]="ChevronDown" [size]="18" /></span>.
        </div>
        <!-- show-card.ts, as they stood on 16 December -->
        <div class="cards" aria-hidden="true">
          @for (c of cards; track c.title) {
            <div class="card">
              <span class="image">
                <img [src]="'assets/images/paraskinio/design-system/' + c.img" alt="" width="480" height="300" />
                @if (c.sticker) {
                  <span class="sticker">{{ c.sticker }}</span>
                }
              </span>
              <span class="text">
                <span class="card-title">{{ c.title }}</span>
                <span class="venue">{{ c.venue }}</span>
                <span class="date" [class.urgent]="c.sticker">{{ c.date }}</span>
              </span>
              <span class="save"><i-lucide [img]="Bookmark" [size]="15" /></span>
            </div>
          }
        </div>
      </div>
      <span caption>
        Before: a 14px menu with 6px of padding around 10px items. The two dashed circles are each corner's curve,
        and their centres don't meet. After: 12, 4 and 8, so the inner curve follows the outer one.
      </span>
    </app-demo-frame>
  `,
  styles: `
    .page {
      position: relative;
      height: 470px;
      padding: 20px 24px;
      overflow: hidden;
    }
    .sentence {
      margin: 0;
      font-size: clamp(24px, 3.5vw, 36px);
      font-weight: 800;
      line-height: 1.4;
      letter-spacing: -0.02em;
    }
    .blank {
      --tone: var(--lime);
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-height: 44px;
      margin: 3px 0;
      padding: 0 4px;
      vertical-align: baseline;
    }
    .blank.lime {
      position: relative;
    }
    .blank.violet {
      --tone: var(--violet);
    }
    .blank.orange {
      --tone: var(--orange);
    }
    .word {
      position: relative;
    }
    /* paraskinio's own wave: 24px apart, 3px tall. */
    .word::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 6px;
      background: var(--tone);
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='6'%3E%3Cpath d='M0 3C4 0.6 8 0.6 12 3S20 5.4 24 3' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E")
        0 0 / 24px 6px repeat-x;
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, 210px);
      gap: 10px;
      margin-top: 20px;
    }
    .card {
      position: relative;
      display: flex;
      flex-direction: column;
      border-radius: 12px;
      background: var(--card);
      box-shadow: var(--shadow-1);
    }
    .image {
      position: relative;
      height: 120px;
      border-radius: 12px;
    }
    .image img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: inherit;
    }
    .sticker {
      position: absolute;
      top: 8px;
      left: 8px;
      padding: 3px 9px;
      border: 1.5px solid var(--sticker-edge);
      border-radius: 999px;
      box-shadow: var(--shadow-2);
      transform: rotate(-5deg);
      background: var(--orange);
      color: var(--on-brand);
      font-size: 12px;
      font-weight: 600;
    }
    .save {
      position: absolute;
      top: 6px;
      right: 6px;
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: var(--card);
      color: var(--ink);
      box-shadow: var(--shadow-2);
    }
    .text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 10px;
      line-height: 1.2;
    }
    .card-title,
    .venue {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .card-title {
      font-size: 16px;
      font-weight: 500;
    }
    .venue,
    .date {
      font-size: 13px;
      color: var(--ink-muted);
    }
    .date.urgent {
      color: var(--urgent-text);
      font-weight: 600;
    }
    /* word-menu.ts: hangs 6px under the first blank. */
    .menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      z-index: 10;
      min-width: 220px;
      padding: var(--p);
      border-radius: var(--r);
      background: var(--card);
      box-shadow: var(--shadow-3);
      font-size: 16px;
      font-weight: 500;
      line-height: 1.5;
      letter-spacing: 0;
      transform-origin: 0 0;
      transition:
        transform 420ms var(--ease-out),
        padding 200ms var(--ease-out),
        border-radius 200ms var(--ease-out);
    }
    .list {
      max-height: 348px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--edge) transparent;
    }
    .item {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 0 12px;
      border-radius: var(--ir);
      transition: border-radius 200ms var(--ease-out);
    }
    .item.on {
      background: var(--paper);
    }
    .name {
      flex: 1;
    }
    .count {
      font-size: 13px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }
    .check {
      color: var(--violet-text);
    }
    .check.hide {
      visibility: hidden;
    }
    .zoomed .menu {
      transform: translate(-80px, 0) scale(4.5);
    }
    .guides {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 200ms ease-out;
      z-index: 1;
    }
    .zoomed .guides {
      opacity: 1;
      transition-delay: 300ms;
    }
    .guides {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    circle {
      fill: none;
      stroke-width: 1.5;
      stroke-dasharray: 4 3;
      vector-effect: non-scaling-stroke;
    }
    .outer {
      stroke: var(--violet-text);
    }
    .inner {
      stroke: var(--orange);
    }
    .dot {
      stroke-dasharray: none;
      stroke-width: 6;
    }
    @media (max-width: 560px) {
      .page {
        height: 600px;
        padding: 16px;
      }
      .cards {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .card:nth-child(3) {
        display: none;
      }
      .zoomed .menu {
        transform: translate(10px, 0) scale(4.5);
      }
    }
    /* As on /shows: on a narrow phone the menu hangs from the start of the sentence. */
    @media (max-width: 400px) {
      .sentence {
        position: relative;
      }
      .blank.lime {
        position: static;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .menu,
      .item,
      .guides {
        transition: none;
      }
    }
  `,
})
export class MenuDemoComponent {
  readonly era = signal<Era>('before');
  readonly mode = signal<Mode>(inject(ThemeService).theme());
  protected readonly zoom = signal(false);
  protected readonly active = signal(0);
  /** Menu radius, its padding, and the items' radius. */
  protected readonly c = computed(() =>
    this.era() === 'before' ? { r: 14, p: 6, ir: 10 } : { r: 12, p: 4, ir: 8 },
  );

  protected readonly Check = Check;
  protected readonly ChevronDown = ChevronDown;

  protected readonly Bookmark = Bookmark;

  // The genre menu on /shows, its first eight options.
  protected readonly genres = [
    { name: 'οτιδήποτε', count: 0 },
    { name: 'Κωμωδία', count: 38 },
    { name: 'Δράμα', count: 29 },
    { name: 'Κοινωνικό', count: 26 },
    { name: 'Παραμύθι', count: 17 },
    { name: 'δράμα', count: 16 },
    { name: 'Δραματοποιημένο Μυθιστόρημα', count: 12 },
    { name: 'Μονόλογος', count: 11 },
  ];
  protected readonly cards = [
    { title: 'Η Ανθρώπινη Φωνή', venue: 'Θέατρο Αλκμήνη', date: 'έως 16 Δεκ', sticker: 'τελευταία σήμερα', img: 'i-anthropini-foni-480.jpg' },
    { title: 'Ο κατά φαντασίαν ασθενής', venue: 'Θέατρο Θυμέλη', date: 'έως 2 Ιαν 2027', sticker: null, img: 'o-kata-fantasian-asthenis-480.jpg' },
    { title: 'Εκτός', venue: 'Calderone Art Space', date: 'έως 30 Ιαν 2027', sticker: null, img: 'ektos-480.jpg' },
  ];
}
