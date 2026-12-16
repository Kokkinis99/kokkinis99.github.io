import { Component, inject, signal } from "@angular/core";
import { SoundService } from "../../../core/services/sound.service";

/**
 * The song on the «music» card, picked by hand. It used to come live from Last.fm, which since
 * December 2026 refuses every API call unless the key's owner pays for Pro. Change it here.
 */
const SONG = {
  title: 'Στη πόλη',
  artist: 'Psychobreak Punk',
  lastPlayed: 'On repeat lately',
  imageUrl: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e029c7bc3de221321843b41fb0e',
  trackUrl: 'https://open.spotify.com/track/2hkg7wC1SHbQ97tsRJuXne',
};

@Component({
  selector: 'app-music-card',
  templateUrl: './music-card.component.html',
  styleUrls: ['./music-card.component.scss'],
})
export class MusicCardComponent {
  readonly soundService = inject(SoundService);

  readonly song = signal(SONG);

  readonly visible = signal(false);
  readonly hoverEnabled = signal(false);

  private readonly showDelay = 150;
  private readonly hideDelay = 100;
  private readonly hoverEnableDelay = 300;
  private readonly pressDuration = 100;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private hoverTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    this.clearShowTimeout();
    this.clearHideTimeout();
    this.clearHoverTimeout();
  }

  onMouseEnter(): void {
    this.clearHideTimeout();
    if (this.visible()) return;
    this.showTimeout = setTimeout(() => {
      this.visible.set(true);
      this.soundService.playOpen();
      this.hoverTimeout = setTimeout(() => {
        this.hoverEnabled.set(true);
      }, this.hoverEnableDelay);
    }, this.showDelay);
  }

  onMouseLeave(): void {
    this.clearShowTimeout();
    this.clearHideTimeout();
    if (!this.visible()) return;
    this.hideTimeout = setTimeout(() => {
      this.visible.set(false);
      this.hoverEnabled.set(false);
      this.clearHoverTimeout();
      this.soundService.playClose();
    }, this.hideDelay);
  }

  private clearShowTimeout(): void {
    if (this.showTimeout) {
      clearTimeout(this.showTimeout);
      this.showTimeout = null;
    }
  }

  private clearHideTimeout(): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  private clearHoverTimeout(): void {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
  }

  onCardClick(): void {
    setTimeout(() => {
      window.open(this.song().trackUrl, '_blank');
    }, this.pressDuration);
  }
}