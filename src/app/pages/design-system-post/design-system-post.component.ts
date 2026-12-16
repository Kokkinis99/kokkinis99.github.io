import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Moon, Sun } from 'lucide-angular';
import { ThemeService } from '../../core/services/theme.service';
import { IconButtonComponent } from '../../shared/components/icon-button/icon-button.component';
import { ContrastDemoComponent } from './contrast-demo.component';
import { EasingDemoComponent } from './easing-demo.component';
import { MenuDemoComponent } from './menu-demo.component';
import { ShowDemoComponent } from './show-demo.component';
import { OnboardingDemoComponent } from './onboarding-demo.component';

@Component({
  selector: 'app-design-system-post',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule,
    IconButtonComponent,
    ContrastDemoComponent,
    EasingDemoComponent,
    MenuDemoComponent,
    ShowDemoComponent,
    OnboardingDemoComponent,
  ],
  templateUrl: './design-system-post.component.html',
  styleUrl: './design-system-post.component.scss',
})
export class DesignSystemPostComponent implements OnInit {
  private readonly themeService = inject(ThemeService);

  readonly theme = this.themeService.theme;
  readonly arrowLeftIcon = ArrowLeft;
  readonly moonIcon = Moon;
  readonly sunIcon = Sun;

  ngOnInit(): void {
    window.scrollTo(0, 0);
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }
}
