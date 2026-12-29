import { Routes } from '@angular/router';
import { DashboardPage } from './dashboard';
import { IncidentsPage } from './incidents';
import { ManagePage } from './manage';

import { AnalyticsPage } from './analytics';

export const routes: Routes = [
  { path: '', component: DashboardPage },
  { path: 'incidents', component: IncidentsPage },
  { path: 'analytics', component: AnalyticsPage },
  { path: 'manage', component: ManagePage },
  { path: '**', redirectTo: '' },
];
