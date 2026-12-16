import { Component, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { LucideAngularModule, Bookmark, CirclePlus, Hourglass, ListPlus, Share } from 'lucide-angular';
import { DemoFrameComponent, Era, Mode } from './demo-frame.component';

@Component({
  selector: 'app-show-demo',
  standalone: true,
  imports: [DemoFrameComponent, LucideAngularModule],
  template: `
    <app-demo-frame label="A show page" [(era)]="era" [(mode)]="mode">
      <div class="page" [attr.data-era]="era()" [attr.data-mode]="mode()">
        <div class="hero">
          <img src="assets/images/paraskinio/design-system/spyridoula.jpg" alt="" width="1024" height="597" />
          <div class="text">
            <h3>Σπυριδούλα</h3>
            <p>Στέβη Λύτρα</p>
            <p>Θέατρο Αλκμήνη · Πέμ. 21:30 · έως 13&nbsp;Ιανουαρίου</p>
            <div class="chips">
              <span class="chip genre">δράμα</span>
              <span class="chip time"><i-lucide [img]="Hourglass" [size]="14" />60 λεπτά</span>
            </div>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="pill primary"><i-lucide [img]="CirclePlus" [size]="18" />το είδα</button>
          <button type="button" class="toggle" [attr.aria-pressed]="wanted()" (click)="wanted.set(!wanted())">
            <i-lucide [img]="Bookmark" [size]="18" />θέλω να το δω
          </button>
          <button type="button" class="pill secondary"><i-lucide [img]="ListPlus" [size]="18" />σε λίστα</button>
          <button type="button" class="pill secondary round" aria-label="Μοιράσου"><i-lucide [img]="Share" [size]="18" /></button>
        </div>
      </div>
      <span caption>
        In dark, the running-time chip used to take the card colour and turn grey. And «θέλω να το δω» (it toggles,
        try it) was a 36px pill with no outline, so next to the buttons it read like a label.
      </span>
    </app-demo-frame>
  `,
  styles: `
    .page {
      padding: 20px;
    }
    .hero {
      position: relative;
      display: grid;
      align-items: end;
      min-height: 320px;
      border-radius: 20px;
      overflow: hidden;
      background: #2a2a2a;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .hero::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgb(0 0 0 / 0.78), rgb(0 0 0 / 0.35) 55%, rgb(0 0 0 / 0.05));
    }
    .text {
      position: relative;
      z-index: 1;
      padding: 24px;
      color: #fff;
    }
    h3 {
      margin: 0 0 6px;
      font-size: clamp(28px, 5vw, 40px);
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.02em;
    }
    .text p {
      margin: 0 0 2px;
      font-size: 15px;
      opacity: 0.92;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 14px;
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
      transition: background-color 200ms var(--ease-out), color 200ms var(--ease-out);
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
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-top: 16px;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: 0;
      font: inherit;
      font-size: 15px;
      cursor: pointer;
      transition:
        scale 120ms ease-out,
        min-height 200ms var(--ease-out),
        background-color 180ms ease-out,
        box-shadow 180ms ease-out,
        color 180ms ease-out;
    }
    button:active {
      transform: none;
      scale: 0.96;
    }
    .pill {
      min-height: 44px;
      padding: 0 20px;
      border-radius: 999px;
      font-weight: 600;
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
    .round {
      width: 44px;
      padding: 0;
    }
    .toggle {
      min-height: 44px;
      padding: 0 16px 0 14px;
      border-radius: 999px;
      background: var(--card);
      box-shadow: var(--pill-edge);
      color: var(--ink-muted);
    }
    .toggle[aria-pressed='true'] {
      background: var(--tint-violet);
      box-shadow: none;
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
      background: var(--tint-violet);
    }
    @media (hover: hover) and (pointer: fine) {
      .page[data-era='after'] .toggle:hover {
        color: var(--ink);
      }
    }
    button:focus-visible {
      outline: 3px solid var(--violet-text);
      outline-offset: 2px;
      border-radius: 999px;
    }
    @media (max-width: 520px) {
      .page {
        padding: 12px;
      }
      .hero {
        min-height: 300px;
      }
      .text {
        padding: 18px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      button,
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

  protected readonly Bookmark = Bookmark;
  protected readonly CirclePlus = CirclePlus;
  protected readonly Hourglass = Hourglass;
  protected readonly ListPlus = ListPlus;
  protected readonly Share = Share;
}
