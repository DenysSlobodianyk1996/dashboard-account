import { Routes } from '@angular/router';

import { NotFoundPage } from './core/not-found/not-found-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'accounts/:id',
    loadChildren: () => import('./features/account/account.routes').then((m) => m.accountRoutes),
  },
  { path: '**', title: 'Page not found', component: NotFoundPage },
];
