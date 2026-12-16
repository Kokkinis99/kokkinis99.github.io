import { Component, ElementRef, inject, output, signal, viewChild } from "@angular/core";
import { SoundService } from "../../../core/services/sound.service";
import { Song, prefetchSong } from "../music-player/music-player.component";

/**
 * The song on the «music» card, picked by hand. It used to come live from Last.fm, which since
 * December 2026 refuses every API call unless the key's owner pays for Pro. Change it here, and
 * put the audio file in public/music.
 */
export const SONG: Song & { lastPlayed: string } = {
  title: 'Στη πόλη',
  artist: 'Psychobreak Punk',
  lastPlayed: 'On repeat lately',
  imageUrl: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e029c7bc3de221321843b41fb0e',
  audioUrl: '/music/sti-poli.mp3',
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
  readonly playerRequested = output<void>();
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>("trigger");

  readonly visible = signal(false);
  readonly hoverEnabled = signal(false);

  private readonly showDelay = 150;
  private readonly hideDelay = 100;
  private readonly hoverEnableDelay = 300;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private hoverTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    this.clearShowTimeout();
    this.clearHideTimeout();
    this.clearHoverTimeout();
  }

  private quiet = false;

  /** After the player closes: focus back on the word, without opening the card again. */
  focusQuietly(): void {
    this.quiet = true;
    this.trigger().nativeElement.focus({ preventScroll: true });
    this.quiet = false;
  }

  /** Hover opens after a short delay; keyboard focus opens straight away, so Tab can reach the card. */
  onMouseEnter(delay = this.showDelay): void {
    if (this.quiet) return;
    this.clearHideTimeout();
    if (this.visible()) return;
    this.showTimeout = setTimeout(() => {
      this.visible.set(true);
      this.soundService.playOpen();
      prefetchSong(SONG.audioUrl);
      this.hoverTimeout = setTimeout(() => {
        this.hoverEnabled.set(true);
      }, this.hoverEnableDelay);
    }, delay);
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

  /** Escape folds the card away and leaves focus on the word. */
  onEscape(): void {
    if (!this.visible()) return;
    this.clearShowTimeout();
    this.clearHideTimeout();
    this.clearHoverTimeout();
    this.visible.set(false);
    this.hoverEnabled.set(false);
    this.soundService.playClose();
    this.focusQuietly();
  }

  onCardClick(): void {
    // Opened straight from the click, so the player's audio counts as started by the visitor.
    this.clearShowTimeout();
    this.clearHoverTimeout();
    this.visible.set(false);
    this.hoverEnabled.set(false);
    this.playerRequested.emit();
  }
}