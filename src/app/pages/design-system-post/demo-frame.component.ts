import { Component, effect, inject, input, model } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

export type Era = 'before' | 'after';
export type Mode = 'light' | 'dark';

/**
 * A live demo: the site's own chrome around a stage that runs on paraskinio's tokens.
 * The switches set data-era and data-mode on the stage, and paraskinio.scss does the rest.
 */
@Component({
  selector: 'app-demo-frame',
  standalone: true,
  template: `
    <figure class="demo">
      <div class="bar">
        <span class="heading-tt label">{{ label() }}</span>
        <div class="controls">
          <ng-content select="[controls]" />
          @if (showEra()) {
            <div class="seg" role="group" [attr.aria-label]="label() + ': values'">
              <span class="thumb" aria-hidden="true" [style.translate]="eras.indexOf(era()) * 100 + '%'"></span>
              @for (e of eras; track e) {
                <button type="button" class="body-sm" [attr.aria-pressed]="era() === e" (click)="era.set(e)">
                  {{ e }}
                </button>
              }
            </div>
          }
          @if (showMode()) {
            <div class="seg" role="group" [attr.aria-label]="label() + ': theme'">
              <span class="thumb" aria-hidden="true" [style.translate]="modes.indexOf(mode()) * 100 + '%'"></span>
              @for (m of modes; track m) {
                <button type="button" class="body-sm" [attr.aria-pressed]="mode() === m" (click)="mode.set(m)">
                  {{ m }}
                </button>
              }
            </div>
          }
        </div>
      </div>
      <div class="px stage" [attr.data-era]="era()" [attr.data-mode]="mode()">
        <ng-content />
      </div>
      <figcaption class="body-sm caption"><ng-content select="[caption]" /></figcaption>
    </figure>
  `,
  styles: `
    .demo {
      margin: 2.5rem 0;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 1rem;
      margin-bottom: 0.625rem;
    }
    .label {
      color: var(--color-text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    @media (pointer: coarse) {
      .seg button,
      .controls ::ng-deep .solo {
        min-height: 44px;
      }
    }
    /* Two equal halves and one thumb that slides under the chosen one. */
    .seg {
      position: relative;
      display: inline-grid;
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      padding: 2px;
      border-radius: 8px;
      background: var(--color-hover);
    }
    .thumb {
      position: absolute;
      top: 2px;
      bottom: 2px;
      left: 2px;
      width: calc(50% - 2px);
      border-radius: 6px;
      background: var(--color-bg);
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.12);
      transition: translate 250ms var(--ease-out-quint);
    }
    .seg button {
      position: relative;
    }
    .seg button,
    .controls ::ng-deep .solo {
      min-width: 3.5rem;
      min-height: 32px;
      padding: 0 0.625rem;
      border: 0;
      border-radius: 6px;
      background: none;
      color: var(--color-text-secondary);
      font-family: inherit;
      font-weight: var(--font-weight-medium);
      cursor: pointer;
      transition:
        background-color var(--duration-standard) var(--ease-out-quart),
        color var(--duration-standard) var(--ease-out-quart),
        transform var(--duration-standard) var(--ease-out-quart);
    }
    .controls ::ng-deep .solo {
      border-radius: 8px;
      background: var(--color-hover);
    }
    .seg button[aria-pressed='true'] {
      color: var(--color-text);
    }
    .controls ::ng-deep .solo[aria-pressed='true'] {
      background: var(--color-bg);
      color: var(--color-text);
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.12);
    }
    @media (hover: hover) and (pointer: fine) {
      .seg button:hover,
      .controls ::ng-deep .solo:hover {
        color: var(--color-text);
      }
    }
    .stage {
      border-radius: 12px;
      box-shadow: inset 0 0 0 1px var(--color-card-border, rgb(0 0 0 / 0.08));
      overflow: hidden;
      transition:
        background-color 200ms var(--ease-out-quart),
        color 200ms var(--ease-out-quart);
    }
    .caption {
      margin-top: 0.625rem;
      color: var(--color-text-secondary);
      text-wrap: pretty;
    }
    .caption:empty {
      display: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .seg button,
      .thumb,
      .stage {
        transition: none;
      }
    }
  `,
})
export class DemoFrameComponent {
  readonly label = input.required<string>();
  readonly showMode = input(true);
  readonly showEra = input(true);
  readonly era = model<Era>('before');
  readonly mode = model<Mode>('light');

  protected readonly eras: Era[] = ['before', 'after'];
  protected readonly modes: Mode[] = ['light', 'dark'];

  constructor() {
    // The site's theme sets the demo's theme: on load, and whenever the site's toggle flips.
    // The demo's own light/dark switch still works in between.
    const site = inject(ThemeService).theme;
    effect(() => this.mode.set(site()));
  }
}
