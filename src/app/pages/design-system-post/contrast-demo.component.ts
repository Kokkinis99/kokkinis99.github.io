import { Component, ElementRef, effect, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { LucideAngularModule, Search } from 'lucide-angular';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';
import { fmt, ratio, textRatio } from './contrast';

type Row = { token: string; role: string; sample: string; weight: number };

@Component({
  selector: 'app-contrast-demo',
  standalone: true,
  imports: [DemoFrameComponent, LucideAngularModule],
  template: `
    <app-demo-frame label="Text on every surface" [(era)]="era" [(mode)]="mode">
      <div class="scroll" tabindex="0" role="region" aria-label="Contrast table, scrolls sideways">
        <table>
          <thead>
            <tr>
              <th scope="col"><span class="sr">text role</span></th>
              @for (s of surfaces; track s) {
                <th scope="col" class="mono">{{ s }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (r of rows; track r.token) {
              <tr>
                <th scope="row">
                  <span class="mono">{{ r.token }}</span>
                  <span class="role">{{ r.role }}</span>
                </th>
                @for (s of surfaces; track s) {
                  <td [style.background]="'var(--' + s + ')'">
                    <span class="sample" [attr.data-key]="r.token + '|' + s" [style.color]="'var(--' + r.token + ')'" [style.font-weight]="r.weight">
                      {{ r.sample }}
                    </span>
                    <span class="ratio mono" [class.low]="low(r.token + '|' + s)">{{ show(r.token + '|' + s) }}</span>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div class="pair">
        <span class="field" #field><i-lucide [img]="Search" [size]="18" class="icon" />ψάξε παραστάσεις, θέατρα, θεατές…</span>
        <span class="disabled" #disabled>αποθήκευση</span>
        <span class="ratio mono" [class.low]="same()">
          field vs disabled button {{ pair() }}@if (same()) { · the same grey }
        </span>
      </div>
      <span caption>
        Measured live in your browser, with the same maths the kitchen sink uses. Red is under 4.5:1.
        Switch to dark for the other two.
      </span>
    </app-demo-frame>
  `,
  styles: `
    .scroll {
      overflow-x: auto;
      overscroll-behavior-x: contain;
    }
    .scroll:focus-visible {
      outline-offset: -2px;
    }
    table {
      width: 100%;
      /* Below this the bold «αποθηκεύτηκε.» spills out of its cell: scroll instead. */
      min-width: 820px;
      border-collapse: collapse;
      table-layout: fixed;
    }
    th,
    td {
      padding: 12px 14px;
      text-align: start;
      vertical-align: top;
      font-weight: 400;
    }
    thead th {
      padding-block: 10px;
      font-size: 11px;
      color: var(--ink-muted);
      border-bottom: 1px solid var(--line);
    }
    tbody th {
      width: 128px;
    }
    tbody tr + tr > * {
      border-top: 1px solid var(--line);
    }
    .mono {
      font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    }
    th .mono {
      display: block;
      font-size: 11px;
    }
    .role {
      display: block;
      margin-top: 2px;
      font-size: 13px;
      color: var(--ink-muted);
    }
    .sample {
      display: block;
      font-size: 15px;
      line-height: 1.35;
    }
    .ratio {
      display: block;
      margin-top: 6px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--ink-muted);
    }
    .ratio.low {
      color: var(--error);
      font-weight: 700;
    }
    .pair {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 12px;
      padding: 14px;
      border-top: 1px solid var(--line);
      background: var(--card);
    }
    .pair .ratio {
      margin: 0;
    }
    /* ui/search-box.ts: the header search, a pill with the icon inside. */
    .field {
      position: relative;
      display: inline-flex;
      align-items: center;
      height: 40px;
      padding: 0 16px 0 40px;
      border-radius: 999px;
      background: var(--field);
      color: var(--placeholder);
      font-size: 14px;
      white-space: nowrap;
    }
    .icon {
      position: absolute;
      left: 14px;
      color: var(--ink-soft);
    }
    @media (pointer: coarse) {
      .field {
        height: 44px;
        font-size: 16px;
      }
    }
    /* appButton, disabled */
    .disabled {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 22px;
      border-radius: 999px;
      background: var(--disabled-bg);
      color: var(--disabled-fg);
      font-size: 16px;
      font-weight: 600;
      line-height: 1.2;
    }
    @media (max-width: 560px) {
      table {
        min-width: 680px;
      }
      th,
      td {
        padding: 10px;
      }
      tbody th {
        width: 96px;
      }
      .role {
        display: none;
      }
      .sample {
        font-size: 13px;
      }
      .pair {
        padding: 12px;
      }
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `,
})
export class ContrastDemoComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly Search = Search;

  readonly era = signal<Era>('before');
  readonly mode = signal<Mode>(inject(ThemeService).theme());

  protected readonly surfaces = ['paper', 'card', 'field', 'stripe-lime', 'stripe-lavender'];
  protected readonly rows: Row[] = [
    { token: 'ink-muted', role: 'secondary text', sample: 'Θέατρο Αλκμήνη · έως 13 Ιαν', weight: 400 },
    { token: 'placeholder', role: 'placeholder', sample: 'ψάξε παραστάσεις, θέατρα', weight: 400 },
    { token: 'urgent-text', role: 'urgent dates', sample: 'τελευταία αύριο', weight: 600 },
    { token: 'error', role: 'errors', sample: 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.', weight: 500 },
  ];

  private readonly ratios = signal<Record<string, number>>({});
  protected readonly pair = signal('');
  protected readonly same = signal(false);

  constructor() {
    effect(() => {
      this.era();
      this.mode();
      // After this change detection pass has put the new data-* attributes on the stage.
      // getComputedStyle then recalculates styles itself, no frame needed (and frames don't run
      // in a background tab).
      setTimeout(() => this.measure());
    });
  }

  protected show(key: string): string {
    const r = this.ratios()[key];
    return r ? fmt(r) : ' ';
  }

  protected low(key: string): boolean {
    const r = this.ratios()[key];
    return !!r && r < 4.5;
  }

  private measure(): void {
    const root = this.host.nativeElement;
    const next: Record<string, number> = {};
    root.querySelectorAll<HTMLElement>('.sample').forEach((el) => {
      next[el.dataset['key']!] = textRatio(el);
    });
    this.ratios.set(next);
    const field = root.querySelector<HTMLElement>('.field');
    const disabled = root.querySelector<HTMLElement>('.disabled');
    if (field && disabled) {
      const r = ratio(getComputedStyle(field).backgroundColor, getComputedStyle(disabled).backgroundColor);
      this.pair.set(fmt(r));
      this.same.set(r < 1.02);
    }
  }
}
