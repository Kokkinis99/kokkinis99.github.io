import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';

type Curve = { name: string; bezier: string; uses?: number };

// The 13 distinct curves the motion tokens replaced, with how many places used each
// (counted from the paraskinio commit that brought in --ease-*).
const BEFORE: Curve[] = [
  { name: '0.23, 1, 0.32, 1', bezier: '0.23, 1, 0.32, 1', uses: 18 },
  { name: '0.22, 1, 0.36, 1', bezier: '0.22, 1, 0.36, 1', uses: 7 },
  { name: '0.32, 0.72, 0, 1', bezier: '0.32, 0.72, 0, 1', uses: 5 },
  { name: '0.65, 0, 0.35, 1', bezier: '0.65, 0, 0.35, 1', uses: 4 },
  { name: '0.165, 0.84, 0.44, 1', bezier: '0.165, 0.84, 0.44, 1', uses: 4 },
  { name: '0.2, 0.8, 0.2, 1', bezier: '0.2, 0.8, 0.2, 1', uses: 2 },
  { name: '0.2, 0, 0, 1', bezier: '0.2, 0, 0, 1', uses: 1 },
  { name: '0.55, 0, 1, 0.45', bezier: '0.55, 0, 1, 0.45', uses: 1 },
  { name: '0.4, 0, 1, 1', bezier: '0.4, 0, 1, 1', uses: 1 },
  { name: '0.34, 1.4, 0.64, 1', bezier: '0.34, 1.4, 0.64, 1', uses: 1 },
  { name: '0.34, 1.45, 0.64, 1', bezier: '0.34, 1.45, 0.64, 1', uses: 1 },
  { name: '0.34, 1.5, 0.64, 1', bezier: '0.34, 1.5, 0.64, 1', uses: 1 },
  { name: '0.34, 1.56, 0.64, 1', bezier: '0.34, 1.56, 0.64, 1', uses: 2 },
];
const AFTER: Curve[] = [
  { name: '--ease-out', bezier: '0.23, 1, 0.32, 1' },
  { name: '--ease-drawer', bezier: '0.32, 0.72, 0, 1' },
  { name: '--ease-in-out', bezier: '0.65, 0, 0.35, 1' },
  { name: '--ease-in', bezier: '0.55, 0, 1, 0.45' },
  { name: '--ease-bounce', bezier: '0.34, 1.45, 0.64, 1' },
];

@Component({
  selector: 'app-easing-demo',
  standalone: true,
  imports: [DemoFrameComponent],
  template: `
    <app-demo-frame label="Easing curves" [(era)]="era" [(mode)]="mode" [showMode]="false">
      <button controls type="button" class="body-sm solo" (click)="play()">play</button>
      <div class="list">
        @for (c of curves(); track c.name + era()) {
          <button type="button" class="row" (click)="play($index)" [attr.aria-label]="'Play ' + c.name">
            <span class="name">{{ c.name }}</span>
            <span class="uses">{{ c.uses ? '×' + c.uses : '' }}</span>
            <span class="track"><span class="dot" [attr.data-i]="$index"></span></span>
          </button>
        }
      </div>
      <span caption>
        Press play, or a single row. Before, each curve is listed with how many places used it. Plays even with reduced motion on, since pressing it is asking for it.
        Thirteen curves became five; the four bounces and the five ease-outs were each one curve in practice.
      </span>
    </app-demo-frame>
  `,
  styles: `
    .list {
      display: grid;
      padding: 10px 14px;
    }
    .row {
      display: grid;
      grid-template-columns: 10rem 2rem 1fr;
      align-items: center;
      gap: 12px;
      min-height: 32px;
      padding: 0 6px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--ink);
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .row:active {
      transform: none;
    }
    @media (hover: hover) and (pointer: fine) {
      .row:hover {
        background: var(--field);
      }
    }
    .row:focus-visible {
      outline: 3px solid var(--violet-text);
      outline-offset: -1px;
    }
    .name {
      font-family: ui-monospace, 'SF Mono', Menlo, monospace;
      font-size: 12px;
      color: var(--ink-muted);
    }
    .uses {
      font-size: 12px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }
    .track {
      position: relative;
      height: 14px;
      border-radius: 999px;
      background: linear-gradient(var(--line), var(--line)) center / 100% 2px no-repeat;
    }
    @media (max-width: 560px) {
      .row {
        grid-template-columns: 8.75rem 1.75rem 1fr;
        gap: 8px;
      }
      .name {
        font-size: 11px;
      }
    }
    .dot {
      position: absolute;
      top: 0;
      left: 0;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--violet);
    }
  `,
})
export class EasingDemoComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly era = signal<Era>('before');
  readonly mode = signal<Mode>(inject(ThemeService).theme());
  protected readonly curves = computed(() => (this.era() === 'before' ? BEFORE : AFTER));

  /** Every dot, or one row's, from the start of its track to the end, 700ms on its curve. */
  protected play(only?: number): void {
    const curves = this.curves();
    this.host.nativeElement.querySelectorAll<HTMLElement>('.dot').forEach((dot) => {
      const i = Number(dot.dataset['i']);
      if (only !== undefined && i !== only) return;
      const end = dot.parentElement!.clientWidth - dot.offsetWidth;
      dot.getAnimations().forEach((a) => a.cancel());
      dot.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${end}px)` }], {
        duration: 700,
        easing: `cubic-bezier(${curves[i].bezier})`,
        fill: 'forwards',
      });
    });
  }
}
