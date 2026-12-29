import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth, errorText } from './api';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.user(); as user) {
      <header>
        <strong>AgriSense</strong>
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/incidents" routerLinkActive="active">Incidents</a>
        <a routerLink="/analytics" routerLinkActive="active">Analytics</a>
        <a routerLink="/manage" routerLinkActive="active">Management</a>
        <span class="spacer"></span>
        <span>{{ user.email }}</span>
        <button type="button" (click)="auth.logout()">Log out</button>
      </header>
      <main><router-outlet /></main>
    } @else if (!starting()) {
      <main style="max-width:380px">
        <h1>AgriSense</h1>
        <form class="card" #f="ngForm" (ngSubmit)="login()">
          <label>Email <input name="email" type="email" [(ngModel)]="email" required email autocomplete="username"></label><br>
          <label>Password <input name="password" type="password" [(ngModel)]="password" required minlength="8" autocomplete="current-password"></label><br>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button [disabled]="f.invalid || busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
        </form>
      </main>
    } @else { <main><p>Loading…</p></main> }
  `,
})
export class AppComponent implements OnInit {
  auth = inject(Auth);
  email = '';
  password = '';
  error = signal('');
  busy = signal(false);
  starting = signal(true);

  ngOnInit() {
    this.auth.refresh().subscribe({ next: () => this.starting.set(false), error: () => this.starting.set(false) });
  }
  async login() {
    this.busy.set(true);
    this.error.set('');
    try { await this.auth.login(this.email, this.password); this.password = ''; }
    catch (e) { this.error.set(errorText(e)); }
    finally { this.busy.set(false); }
  }
}
