import { Component, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import {
  LucideAngularModule,
  Calendar,
  CalendarOff,
  Check,
  ChevronDown,
  CirclePlus,
  Hourglass,
  ListPlus,
  Plus,
  Share,
} from 'lucide-angular';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';

/**
 * The top of paraskinio's show page (production-hero.ts, log-panel) and the «Πότε το είδες» row of
 * its log form, with the live show's data. Values are copied from those components, not guessed.
 */
@Component({
  selector: 'app-show-demo',
  standalone: true,
  imports: [DemoFrameComponent, LucideAngularModule],
  template: `
    <app-demo-frame label="A show page" [(era)]="era" [(mode)]="mode">
      <div class="page" [attr.data-era]="era()" [attr.data-mode]="mode()">
        <div class="hero">
          <img src="assets/images/paraskinio/design-system/spyridoula.jpg" alt="" width="1024" height="597" />
          <span class="shade" aria-hidden="true"></span>
          <div class="bottom">
            <div class="text">
              <h3>Σπυριδούλα</h3>
              <p class="where"><span class="venue">Θέατρο Αλκμήνη</span> · 8 Οκτωβρίου – 13 Ιανουαρίου 2027 · παίζεται τώρα</p>
            </div>
            <ul class="chips">
              <li class="chip genre">δράμα</li>
              <li class="chip time"><i-lucide [img]="Hourglass" [size]="14" />1 ώρα</li>
            </ul>
          </div>
        </div>

        <div class="actions">
          <button type="button" class="btn primary"><i-lucide [img]="CirclePlus" [size]="18" />το είδα</button>
          <button type="button" class="btn secondary watch" [attr.aria-pressed]="wanted()" (click)="wanted.set(!wanted())">
            <i-lucide [img]="wanted() ? Check : Plus" [size]="18" />
            @if (wanted()) {
              <span class="wide">στη λίστα παρακολούθησης</span><span class="narrow">θέλω να το δω</span>
            } @else {
              θέλω να το δω
            }
          </button>
          <button type="button" class="btn secondary"><i-lucide [img]="ListPlus" [size]="18" />σε λίστα</button>
          <button type="button" class="btn secondary share"><i-lucide [img]="Share" [size]="18" />μοιράσου</button>
        </div>

        <div class="log">
          <fieldset>
            <legend>Πότε το είδες</legend>
            <button type="button" class="date" [disabled]="noDate()">
              <i-lucide [img]="Calendar" [size]="18" />σήμερα<i-lucide class="chevron" [img]="ChevronDown" [size]="14" />
            </button>
            <button type="button" class="toggle" [attr.aria-pressed]="noDate()" (click)="noDate.set(!noDate())">
              <i-lucide [img]="CalendarOff" [size]="18" />δεν θυμάμαι πότε
            </button>
          </fieldset>
        </div>
      </div>
      <span caption>
        In dark, the running-time chip used to take the card colour and turn grey. In the log form, «δεν θυμάμαι πότε»
        was a 36px pill with no outline, so next to the date field it read like a label. Both toggles work.
      </span>
    </app-demo-frame>
  `,
  styles: `
    .page {
      padding: 20px;
    }

    /* production-hero.ts */
    .hero {
      position: relative;
      height: 440px;
      border-radius: 20px;
      overflow: hidden;
      color: #fff;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .shade {
      position: absolute;
      inset: 0;
      background: linear-gradient(to bottom, rgb(var(--shade) / 0.05) 30%, rgb(var(--shade) / 0.8));
    }
    .bottom {
      position: absolute;
      left: 32px;
      right: 32px;
      bottom: 28px;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
    }
    .text {
      min-width: 0;
    }
    h3 {
      margin: 0;
      font-size: clamp(32px, 4.6vw, 56px);
      font-weight: 800;
      line-height: 1.02;
      letter-spacing: -0.03em;
    }
    .where {
      margin: 4px 0 0;
      font-size: 16px;
      opacity: 0.85;
    }
    .venue {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 3px;
      text-decoration-color: color-mix(in oklab, currentColor 50%, transparent);
    }
    .chips {
      flex: 0 1 auto;
      max-width: 50%;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border: 1.5px solid var(--sticker-edge);
      border-radius: 999px;
      box-shadow: var(--shadow-2);
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
      transition:
        background-color 200ms var(--ease-out),
        color 200ms var(--ease-out);
    }
    .genre {
      background: var(--lime);
      color: var(--on-brand);
    }
    .time {
      background: var(--sticker-white);
      color: var(--on-brand);
    }
    .page[data-era='before'][data-mode='dark'] .time {
      color: var(--ink);
    }

    /* ui/button.ts, and the row in log-panel.css */
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 18px;
    }
    button {
      font: inherit;
      cursor: pointer;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 0 22px;
      border: 0;
      border-radius: 999px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      transition:
        scale 120ms ease-out,
        background-color 150ms ease-out,
        color 150ms ease-out;
    }
    .btn:active {
      scale: 0.96;
    }
    .primary {
      background: var(--violet);
      color: var(--on-violet);
    }
    .secondary {
      background: var(--card);
      color: var(--ink);
      box-shadow: var(--pill-edge);
    }
    .watch[aria-pressed='true'] {
      background: var(--lime);
      color: var(--on-brand);
    }
    .share {
      gap: 6px;
      padding: 0 20px;
    }
    .narrow {
      display: none;
    }
    @media (hover: hover) {
      .primary:hover {
        background: color-mix(in oklab, var(--violet) 88%, black);
      }
      .secondary:not([aria-pressed='true']):hover {
        background: var(--field);
      }
    }

    /* The «Πότε το είδες» row of the log form: ui/date-picker.ts and ui/toggle-pill.ts */
    .log {
      margin-top: 12px;
      padding: 22px;
      border-radius: 20px;
      background: var(--card);
    }
    fieldset {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 8px;
      padding: 0;
      font-weight: 600;
    }
    .date {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 44px;
      padding: 0 12px;
      border: 0;
      border-radius: 12px;
      background: var(--card);
      box-shadow: inset 0 0 0 1px var(--edge);
      color: var(--ink);
    }
    .date:disabled {
      background: var(--disabled-bg);
      box-shadow: none;
      color: var(--disabled-fg);
      cursor: not-allowed;
    }
    .chevron {
      opacity: 0.6;
    }
    .toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 0 16px 0 14px;
      border: 0;
      border-radius: 999px;
      background: var(--card);
      box-shadow: var(--pill-edge);
      color: var(--ink-muted);
      font-size: 15px;
      transition:
        scale 120ms ease-out,
        background-color 180ms ease-out,
        color 180ms ease-out;
    }
    .toggle:active {
      scale: 0.96;
    }
    .toggle[aria-pressed='true'] {
      background: color-mix(in oklab, var(--violet) 22%, var(--card));
      color: var(--ink);
    }
    .toggle[aria-pressed='true'] i-lucide {
      color: var(--violet-text);
    }
    .page[data-era='before'] .toggle {
      min-height: 36px;
      padding: 0 14px 0 12px;
      background: var(--paper);
      box-shadow: none;
    }
    .page[data-era='before'] .toggle[aria-pressed='true'] {
      background: color-mix(in oklab, var(--violet) 22%, var(--card));
    }

    button:focus-visible {
      outline: 3px solid var(--violet-text);
      outline-offset: 2px;
    }

    @media (max-width: 760px) {
      .page {
        padding: 12px;
      }
      .hero {
        height: auto;
        min-height: 340px;
        border-radius: 12px;
      }
      .bottom {
        left: 18px;
        right: 18px;
        bottom: 18px;
        flex-direction: column;
        align-items: flex-start;
        gap: 14px;
      }
      h3 {
        font-size: 30px;
      }
      .chips {
        max-width: none;
        justify-content: flex-start;
      }
      .actions {
        gap: 8px;
      }
      .btn {
        padding: 0 14px;
      }
      .wide {
        display: none;
      }
      .narrow {
        display: inline;
      }
      .log {
        padding: 16px;
      }
      fieldset {
        column-gap: 8px;
      }
      .page[data-era='after'] .toggle {
        padding: 0 10px 0 9px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .btn,
      .toggle,
      .chip {
        transition: none;
      }
    }
  `,
})
export class ShowDemoComponent {
  readonly era = signal<Era>('before');
  readonly mode = signal<Mode>(inject(ThemeService).theme());
  protected readonly wanted = signal(false);
  protected readonly noDate = signal(false);

  protected readonly Calendar = Calendar;
  protected readonly CalendarOff = CalendarOff;
  protected readonly Check = Check;
  protected readonly ChevronDown = ChevronDown;
  protected readonly CirclePlus = CirclePlus;
  protected readonly Hourglass = Hourglass;
  protected readonly ListPlus = ListPlus;
  protected readonly Plus = Plus;
  protected readonly Share = Share;
}
