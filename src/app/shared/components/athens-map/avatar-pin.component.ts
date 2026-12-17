import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A rounded-square map pin with the skull doodle in it. The host is a zero-size point:
 * place it with left/top and the tail's tip lands exactly there.
 */
@Component({
  selector: 'app-avatar-pin',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="pin" [class.dropped]="dropped()" aria-hidden="true">
      <span class="pulse"></span>
      <span class="badge">
        <img class="light" src="assets/images/skull/Skull_1.svg" alt="" />
        <img class="dark" src="assets/images/skull/Skull_1_dark.svg" alt="" />
      </span>
    </span>
  `,
  styles: `
    :host {
      position: absolute;
      width: 0;
      height: 0;
      pointer-events: none;
    }

    .pin {
      position: absolute;
      left: 0;
      top: 0;
    }

    // The badge sits on a short tail whose tip is the host's point.
    .badge {
      position: absolute;
      left: -16px;
      bottom: 7px;
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      background: var(--color-card-bg);
      border: 1.5px solid var(--color-text);
      border-radius: 10px;
      box-shadow: 0 4px 10px rgb(0 0 0 / 0.18);
      transform-origin: 50% calc(100% + 7px);
      opacity: 0;
      transform: translateY(-14px) scale(0.6);

      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: -5px;
        width: 7px;
        height: 7px;
        background: var(--color-card-bg);
        border-right: 1.5px solid var(--color-text);
        border-bottom: 1.5px solid var(--color-text);
        transform: translateX(-50%) rotate(45deg);
      }

      img {
        width: 24px;
        height: 24px;
      }
    }

    .dark {
      display: none;
    }

    :host-context([data-theme='dark']) {
      .light { display: none; }
      .dark { display: block; }
    }

    // The ring on the ground under the pin.
    .pulse {
      position: absolute;
      left: -4px;
      top: -4px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--color-gold);
      opacity: 0;
    }

    .dropped {
      .badge {
        opacity: 1;
        transform: none;
        transition:
          transform var(--ease-duration) var(--ease-spring) var(--pin-delay, 450ms),
          opacity var(--duration-micro) var(--ease-out-quart) var(--pin-delay, 450ms);
      }

      .pulse {
        animation: pulse 2s var(--ease-out-quart) calc(var(--pin-delay, 450ms) + 350ms) infinite;
      }
    }

    @keyframes pulse {
      from { opacity: 0.5; scale: 1; }
      to { opacity: 0; scale: 3.5; }
    }

    @media (prefers-reduced-motion: reduce) {
      .dropped .badge { transition: none; }
      .dropped .pulse { animation: none; opacity: 0.6; }
    }
  `,
})
export class AvatarPinComponent {
  /** Drops the pin in; false hides it again. */
  readonly dropped = input(false);
}
