import { Component, OnDestroy, computed, signal } from '@angular/core';
import { WordPopoverComponent } from '../word-popover/word-popover.component';
import { AthensGlobeComponent } from './athens-globe.component';

const CLOCK_TICK = 10_000; // ms between clock updates (it shows minutes)

/** "Athens" in the intro: opens a globe with Athens pinned and the time there. */
@Component({
  selector: 'app-athens-map',
  standalone: true,
  imports: [WordPopoverComponent, AthensGlobeComponent],
  template: `
    <app-word-popover #pop label="Athens, Greece" [width]="280" [height]="400" (openChange)="onOpenChange($event)">
      <ng-content />
      <div popoverCard>
        <app-athens-globe [active]="pop.visible()">
          <div class="caption">
            <span class="place heading-sm">Athens, Greece</span>
            <span class="detail body-sm">It's {{ time() }} here</span>
          </div>
        </app-athens-globe>
      </div>
    </app-word-popover>
  `,
  styles: `
    .caption {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 8px;
      text-align: center;
    }

    .place {
      color: var(--color-text);
    }

    .detail {
      color: var(--color-text-secondary);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class AthensMapComponent implements OnDestroy {
  readonly now = signal(new Date());
  readonly time = computed(() =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Athens',
      hour: '2-digit',
      minute: '2-digit',
    }).format(this.now()),
  );

  private clock: ReturnType<typeof setInterval> | null = null;

  onOpenChange(open: boolean): void {
    this.stopClock();
    if (!open) return;
    this.now.set(new Date());
    this.clock = setInterval(() => this.now.set(new Date()), CLOCK_TICK);
  }

  ngOnDestroy(): void {
    this.stopClock();
  }

  private stopClock(): void {
    if (this.clock) clearInterval(this.clock);
    this.clock = null;
  }
}
