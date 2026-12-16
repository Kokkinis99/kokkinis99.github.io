import { Component, computed, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { LucideAngularModule, Check, ChevronDown } from 'lucide-angular';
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
        <p class="sentence">Θέλω να δω <span class="word">οτιδήποτε <i-lucide [img]="ChevronDown" [size]="20" /></span></p>
        <div class="cards" aria-hidden="true">
          @for (c of cards; track c.title) {
            <div class="card">
              <img [src]="'assets/images/paraskinio/design-system/' + c.img" alt="" width="480" height="300" />
              <span class="title">{{ c.title }}</span>
              <span class="venue">{{ c.venue }}</span>
            </div>
          }
        </div>
        <div class="menu" role="menu" aria-label="Είδος">
          <svg class="guides" aria-hidden="true">
            <circle class="outer" [attr.cx]="c().r" [attr.cy]="c().r" [attr.r]="c().r" />
            <circle class="inner" [attr.cx]="c().p + c().ir" [attr.cy]="c().p + c().ir" [attr.r]="c().ir" />
            <circle class="dot outer" [attr.cx]="c().r" [attr.cy]="c().r" r="0.6" />
            <circle class="dot inner" [attr.cx]="c().p + c().ir" [attr.cy]="c().p + c().ir" r="0.6" />
          </svg>
          @for (g of genres; track g.name; let i = $index) {
            <div role="menuitemradio" tabindex="-1" class="item" [class.on]="active() === i" [attr.aria-checked]="i === 0" (pointerenter)="active.set(i)">
              <span>{{ g.name }}</span>
              @if (g.count) {
                <span class="count">{{ g.count }}</span>
              } @else {
                <i-lucide [img]="Check" [size]="18" class="check" />
              }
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
      height: 380px;
      padding: 20px 24px;
      overflow: hidden;
    }
    .sentence {
      margin: 0;
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }
    .word {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      text-decoration: underline wavy var(--lime) 2px;
      text-underline-offset: 6px;
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, minmax(150px, 1fr));
      gap: 14px;
      margin-top: 22px;
    }
    .card {
      display: grid;
      gap: 2px;
      padding-bottom: 12px;
      border-radius: 12px;
      background: var(--card);
      overflow: hidden;
      box-shadow: var(--shadow-2);
    }
    .card img {
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      margin-bottom: 8px;
    }
    .title,
    .venue {
      padding: 0 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .title {
      font-size: 16px;
    }
    .venue {
      font-size: 14px;
      color: var(--ink-muted);
    }
    .menu {
      position: absolute;
      top: 68px;
      left: 150px;
      width: 230px;
      padding: var(--p);
      border-radius: var(--r);
      background: var(--card);
      box-shadow: var(--shadow-3);
      font-size: 16px;
      transform-origin: 0 0;
      transition:
        transform 420ms var(--ease-out),
        padding 200ms var(--ease-out),
        border-radius 200ms var(--ease-out);
    }
    .item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 44px;
      padding: 0 12px;
      border-radius: var(--ir);
      transition: border-radius 200ms var(--ease-out);
    }
    .item.on {
      background: var(--field);
    }
    .count {
      font-size: 14px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }
    .check {
      color: var(--violet-text);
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
        height: 330px;
        padding: 16px;
      }
      .sentence {
        font-size: 22px;
      }
      .cards {
        grid-template-columns: repeat(2, minmax(140px, 1fr));
      }
      .card:nth-child(3) {
        display: none;
      }
      .menu {
        left: 60px;
      }
      .zoomed .menu {
        transform: translate(10px, 0) scale(4.5);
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

  protected readonly genres = [
    { name: 'οτιδήποτε', count: 0 },
    { name: 'Κωμωδία', count: 38 },
    { name: 'Δράμα', count: 29 },
    { name: 'Κοινωνικό', count: 26 },
    { name: 'Παραμύθι', count: 17 },
  ];
  protected readonly cards = [
    { title: 'Η Ανθρώπινη Φωνή', venue: 'Θέατρο Αλκμήνη', img: 'i-anthropini-foni-480.jpg' },
    { title: 'Ο κατά φαντασίαν ασθενής', venue: 'Θέατρο Θυμέλη', img: 'o-kata-fantasian-asthenis-480.jpg' },
    { title: 'Εκτός', venue: 'Calderone Art Space', img: 'ektos-480.jpg' },
  ];
}
