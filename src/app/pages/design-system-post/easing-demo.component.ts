import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';

type Curve = { name: string; bezier: string };

const BEFORE: Curve[] = [
  { name: 'ease-out', bezier: '0.23, 1, 0.32, 1' },
  { name: 'ease-out, again', bezier: '0.22, 1, 0.36, 1' },
  { name: 'toast ease-out', bezier: '0.165, 0.84, 0.44, 1' },
  { name: 'another ease-out', bezier: '0.2, 0.8, 0.2, 1' },
  { name: 'one more', bezier: '0.2, 0, 0, 1' },
  { name: 'drawer', bezier: '0.32, 0.72, 0, 1' },
  { name: 'in-out', bezier: '0.65, 0, 0.35, 1' },
  { name: 'ease-in', bezier: '0.55, 0, 1, 0.45' },
  { name: 'ease-in, again', bezier: '0.4, 0, 1, 1' },
  { name: 'bounce 1.4', bezier: '0.34, 1.4, 0.64, 1' },
  { name: 'bounce 1.45', bezier: '0.34, 1.45, 0.64, 1' },
  { name: 'bounce 1.5', bezier: '0.34, 1.5, 0.64, 1' },
  { name: 'bounce 1.56', bezier: '0.34, 1.56, 0.64, 1' },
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
            <span class="track"><span class="dot" [attr.data-i]="$index"></span></span>
          </button>
        }
      </div>
      <span caption>
        Press play, or a single row. Plays even with reduced motion on, since pressing it is asking for it.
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
      grid-template-columns: 9.5rem 1fr;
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
    .track {
      position: relative;
      height: 14px;
      border-radius: 999px;
      background: linear-gradient(var(--line), var(--line)) center / 100% 2px no-repeat;
    }
    @media (max-width: 560px) {
      .row {
        grid-template-columns: 7.25rem 1fr;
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
