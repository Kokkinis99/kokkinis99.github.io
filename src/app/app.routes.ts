import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'resume',
    loadComponent: () =>
      import('./pages/resume/resume.component').then(
        (m) => m.ResumeComponent
      ),
  },
  {
    path: 'paraskinio-design-system-on-one-page',
    loadComponent: () =>
      import('./pages/design-system-post/design-system-post.component').then(
        (m) => m.DesignSystemPostComponent
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
