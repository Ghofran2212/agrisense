import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Socket, io } from 'socket.io-client';
import { API, Auth, errorText } from './api';

const UNITS: Record<string, string> = { SOIL_MOISTURE: '%', AIR_TEMPERATURE: '°C', AIR_HUMIDITY: '%', WATER_FLOW: 'L/min', RESERVOIR_LEVEL: '%' };

@Component({
  standalone: true,
  imports: [DatePipe],
  template: `
    <h1>Live monitoring</h1>
    <p role="status"><span class="badge" [class]="connected() ? 'badge ok' : 'badge warn'">{{ connected() ? '● Live' : '○ Reconnecting' }}</span></p>
    @if (error()) { <p class="error" role="alert">{{ error() }} <button type="button" (click)="load()">Retry</button></p> }
    @if (loading()) { <p>Loading…</p> } @else if (!devices().length) { <p>No sensors yet. Add one in Management.</p> }
    <div class="grid">
      @for (d of devices(); track d.id) {
        <article class="card">
          <strong>{{ d.serial }}</strong><br><small>{{ d.metric.replace('_', ' ') }}</small>
          <div class="value">{{ d.readings[0]?.value ?? '—' }} <small>{{ units[d.metric] }}</small></div>
          <span [class]="d.status === 'ONLINE' ? 'badge ok' : 'badge crit'">{{ d.status === 'ONLINE' ? '✔ Online' : '✖ Offline' }}</span>
          <p><small>{{ d.readings[0]?.recordedAt | date: 'mediumTime' }}</small></p>
        </article>
      }
    </div>
    <h2>Recommendations (advisory)</h2>
    @if (!recommendations().length) { <p>No recommendation.</p> }
    <div class="grid">
      @for (r of recommendations().slice(0, 9); track r.id) {
        <article class="card">
          <span [class]="r.priority === 'CRITICAL' ? 'badge crit' : 'badge warn'">{{ r.priority }}</span>
          <p><strong>{{ r.zone.name }}</strong> — {{ r.reason }}</p>
          <p>{{ r.action }}</p>
          <small>Measured: {{ r.evidence.value ?? 'no reading' }} · threshold: {{ r.evidence.threshold ?? '—' }} · {{ r.createdAt | date: 'short' }}</small>
        </article>
      }
    </div>
  `,
})
export class DashboardPage implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  units = UNITS;
  devices = signal<any[]>([]);
  recommendations = signal<any[]>([]);
  loading = signal(true);
  connected = signal(false);
  error = signal('');
  private socket?: Socket;
  private retry?: ReturnType<typeof setTimeout>;

  ngOnInit() {
    this.load();
    this.socket = io({ auth: (send) => send({ token: this.auth.token }) });
    this.socket.on('connect', () => { this.connected.set(true); this.load(); });
    this.socket.on('disconnect', (reason) => {
      this.connected.set(false);
      // The server closes the socket when the token expires: renew it, then reconnect.
      if (reason === 'io server disconnect') this.retry = setTimeout(() => this.auth.refresh().subscribe(() => this.socket?.connect()), 2000);
    });
    this.socket.on('reading', (r) => this.devices.update((list) => list.map((d) =>
      d.id === r.deviceId ? { ...d, status: r.status, readings: [{ value: r.value, recordedAt: r.recordedAt }] } : d)));
    this.socket.on('device-status', (s) => this.devices.update((list) => list.map((d) => (d.id === s.deviceId ? { ...d, status: s.status } : d))));
    this.socket.on('incident', () => this.loadRecommendations());
  }
  ngOnDestroy() {
    clearTimeout(this.retry);
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
  }
  async load() {
    try {
      this.devices.set(await firstValueFrom(this.http.get<any[]>(API + '/devices?limit=100')));
      await this.loadRecommendations();
      this.error.set('');
    } catch (e) { this.error.set(errorText(e)); }
    finally { this.loading.set(false); }
  }
  private async loadRecommendations() {
    this.recommendations.set(await firstValueFrom(this.http.get<any[]>(API + '/recommendations')));
  }
}
