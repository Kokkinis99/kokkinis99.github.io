import { Component, ElementRef, inject, signal, ViewChild } from "@angular/core";
import { SoundService } from "../../../core/services/sound.service";

interface MovieCard {
  title: string;
  posterUrl: string;
  letterboxdUrl: string;
}

const movieCards: MovieCard[] = [
  {
    title: 'Truants',
    posterUrl: 'assets/images/movie-posters/truants.webp',
    letterboxdUrl: 'https://letterboxd.com/film/truants-1996/',
  },
  {
    title: 'The Skywalk Is Gone',
    posterUrl: 'assets/images/movie-posters/the-skywalk-is-gone.webp',
    letterboxdUrl: 'https://letterboxd.com/film/the-skywalk-is-gone/',
  },
  {
    title: 'Nostalgia',
    posterUrl: 'assets/images/movie-posters/nostalgia.webp',
    letterboxdUrl: 'https://letterboxd.com/film/nostalgia-1983/',
  },
  {
    title: 'Hana-bi',
    posterUrl: 'assets/images/movie-posters/hana-bi.webp',
    letterboxdUrl: 'https://letterboxd.com/film/fireworks-1997/',
  }
];

@Component({
  selector: 'app-movie-cards',
  templateUrl: './movie-cards.component.html',
  styleUrls: ['./movie-cards.component.scss'],
})
export class MovieCardsComponent {
  private readonly elementRef = inject(ElementRef);
  readonly soundService = inject(SoundService);

  @ViewChild('trigger') triggerRef!: ElementRef<HTMLSpanElement>;

  readonly visible = signal(false);
  readonly hoverEnabled = signal(false);
  readonly pressedIndex = signal<number | null>(null);

  private readonly showDelay = 150;
  private readonly hideDelay = 100;
  private readonly hoverEnableDelay = 300;
  private readonly pressDuration = 100;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private hoverTimeout: ReturnType<typeof setTimeout> | null = null;

  public movieCards = signal<MovieCard[]>(movieCards);

  ngOnDestroy(): void {
    this.clearShowTimeout();
    this.clearHideTimeout();
    this.clearHoverTimeout();
  }

  private quiet = false;

  /** Hover opens after a short delay; keyboard focus opens straight away, so Tab can reach the posters. */
  onMouseEnter(delay = this.showDelay): void {
    if (this.quiet) return;
    this.clearHideTimeout();
    if (this.visible()) return;
    this.showTimeout = setTimeout(() => {
      this.visible.set(true);
      this.hoverTimeout = setTimeout(() => {
        this.hoverEnabled.set(true);
      }, this.hoverEnableDelay);
      // One open sound per card, staggered to match CSS transition-delay (50ms each)
      this.movieCards().forEach((_, i) => {
        setTimeout(() => this.soundService.playOpen(), i * 50);
      });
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
      // Exit stagger is reversed (last card first), matching CSS transition-delay
      this.movieCards().forEach((_, i) => {
        setTimeout(() => this.soundService.playClose(), (this.movieCards().length - 1 - i) * 50);
      });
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

  /** Escape folds the posters away and leaves focus on the word, without reopening them. */
  onEscape(): void {
    if (!this.visible()) return;
    this.clearShowTimeout();
    this.clearHideTimeout();
    this.clearHoverTimeout();
    this.visible.set(false);
    this.hoverEnabled.set(false);
    this.soundService.playClose();
    this.quiet = true;
    this.triggerRef.nativeElement.focus({ preventScroll: true });
    this.quiet = false;
  }

  onCardMouseEnter(): void {
    if (!this.hoverEnabled()) return;
    this.soundService.playWoosh();
  }

  onCardClick(index: number, letterboxdUrl: string): void {
    this.pressedIndex.set(index);
    setTimeout(() => {
      this.pressedIndex.set(null);
    }, this.pressDuration);
    setTimeout(() => {
      window.open(letterboxdUrl, '_blank');
    }, this.pressDuration * 1.07);
  }
}