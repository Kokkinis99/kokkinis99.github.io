import { ApplicationRef, Component, computed, inject, signal, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideAngularModule,
  Moon,
  Sun,
  Mail,
  FileUser,
  Volume2,
  VolumeX,
} from 'lucide-angular';
import { ThemeService } from '../../core/services/theme.service';
import { SoundService } from '../../core/services/sound.service';
import { DeviceService } from '../../core/services/device.service';
import { IconButtonComponent } from '../../shared/components/icon-button/icon-button.component';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';
import { GymTooltipComponent } from '../../shared/components/gym-tooltip/gym-tooltip.component';
import {
  CarCard,
  CarCardSelection,
  CarCardsComponent,
} from '../../shared/components/car-cards/car-cards.component';
import { MovieCardsComponent } from '../../shared/components/movie-cards/movie-cards.component';
import { ExpandedCardComponent } from '../../shared/components/expanded-card/expanded-card.component';
import { MusicPlayerComponent } from '../../shared/components/music-player/music-player.component';
import { SONG } from '../../shared/components/music-card/music-card.component';
import { MoodTuneDialogComponent } from '../../shared/components/mood-tune-dialog/mood-tune-dialog.component';
import { MusicCardComponent } from '../../shared/components/music-card/music-card.component';
import { BlogPostDialogComponent } from '../../shared/components/blog-post-dialog/blog-post-dialog.component';
import { MobileFallbackComponent } from './mobile-fallback/mobile-fallback.component';
import { HOME_POSTS, HOME_PROJECTS, Project } from './home.data';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    LucideAngularModule,
    IconButtonComponent,
    ProjectCardComponent,
    GymTooltipComponent,
    CarCardsComponent,
    MovieCardsComponent,
    ExpandedCardComponent,
    MoodTuneDialogComponent,
    MusicPlayerComponent,
    MusicCardComponent,
    BlogPostDialogComponent,
    MobileFallbackComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  readonly deviceService = inject(DeviceService);
  readonly soundService = inject(SoundService);

  @ViewChild(CarCardsComponent) carCardsRef!: CarCardsComponent;
  @ViewChild(MusicCardComponent) musicCardRef!: MusicCardComponent;
  private readonly appRef = inject(ApplicationRef);
  private expandedIndex = 0;

  readonly theme = this.themeService.theme;
  readonly themeIconAnimating = signal(false);

  readonly expandedCard = signal<CarCard | null>(null);
  readonly moodTuneDialogOpen = signal(false);
  readonly blogPostDialogPost = signal<Project | null>(null);

  private readonly expandedCardBackdrop = signal(false);
  private readonly moodTuneBackdrop = signal(false);
  private readonly blogPostBackdrop = signal(false);
  readonly musicPlayerOpen = signal(false);
  readonly musicPlayerBackdrop = signal(false);
  readonly song = SONG;

  readonly anyModalOpen = computed(
    () =>
      this.expandedCardBackdrop() ||
      this.moodTuneBackdrop() ||
      this.blogPostBackdrop() ||
      this.musicPlayerBackdrop()
  );

  readonly moonIcon = Moon;
  readonly sunIcon = Sun;
  readonly mailIcon = Mail;
  readonly resumeIcon = FileUser;
  readonly volumeIcon = Volume2;
  readonly muteIcon = VolumeX;

  readonly projects = signal<Project[]>(HOME_PROJECTS);
  readonly posts = signal<Project[]>(HOME_POSTS);

  toggleTheme(): void {
    this.themeIconAnimating.set(true);
    this.themeService.toggle();
    setTimeout(() => this.themeIconAnimating.set(false), 150);
  }

  sendEmail(): void {
    window.location.href = 'mailto:hello@kokkin.is';
  }

  viewResume(): void {
    this.router.navigate(['/resume']);
  }

  /** The fan card morphs into the open card: one view transition, the card handed over inside it. */
  onCarCardSelected({ card, index }: CarCardSelection): void {
    this.appRef.tick(); // paint the card's transition name before the old state is captured
    this.expandedIndex = index;
    this.morph(() => {
      this.carCardsRef.handOff();
      this.expandedCard.set(card);
      this.expandedCardBackdrop.set(true);
    }).then(() => this.carCardsRef.settle());
  }

  /** And back: the open card morphs into its slot in the fan. */
  closeExpandedCard(viaKeyboard: boolean): void {
    if (!this.expandedCard()) return;
    const index = this.expandedIndex;
    this.morph(() => {
      this.expandedCard.set(null);
      this.expandedCardBackdrop.set(false);
      this.carCardsRef.takeBack(index);
    }).then(() => {
      // Focus goes back where it came from: the card for keyboard users, the word otherwise.
      if (viaKeyboard) this.carCardsRef.focusCard(index);
      this.carCardsRef.settle();
      if (!viaKeyboard) this.carCardsRef.focusTriggerQuietly();
    });
  }

  private morph(update: () => void): Promise<void> {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) {
      update();
      return Promise.resolve();
    }
    const transition = document.startViewTransition(() => {
      update();
      this.appRef.tick();
    });
    return transition.finished;
  }

  openMusicPlayer(): void {
    this.musicPlayerOpen.set(true);
    this.musicPlayerBackdrop.set(true);
  }

  openMoodTuneDialog(): void {
    this.moodTuneDialogOpen.set(true);
    this.moodTuneBackdrop.set(true);
  }

  onMoodTuneClosingStarted(): void {
    this.moodTuneBackdrop.set(false);
  }

  closeMoodTuneDialog(): void {
    this.moodTuneDialogOpen.set(false);
  }

  openBlogPostDialog(post: Project): void {
    this.blogPostDialogPost.set(post);
    this.blogPostBackdrop.set(true);
  }

  onBlogPostClosingStarted(): void {
    this.blogPostBackdrop.set(false);
  }

  closeBlogPostDialog(): void {
    this.blogPostDialogPost.set(null);
  }

}
