import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API, errorText } from './api';

const METRICS: Record<string, string> = { SOIL_MOISTURE: '%', AIR_TEMPERATURE: '°C', AIR_HUMIDITY: '%', WATER_FLOW: 'L/min', RESERVOIR_LEVEL: '%' };

@Component({
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <h1>Analytics</h1>
    <form class="row" (ngSubmit)="load()">
      <label>Period
        <select name="hours" [(ngModel)]="hours"><option [ngValue]="1">Last hour</option><option [ngValue]="6">Last 6 hours</option><option [ngValue]="24">Last 24 hours</option><option [ngValue]="168">Last 7 days</option></select>
      </label>
      <label>Zone <select name="zoneId" [(ngModel)]="zoneId"><option value="">All zones</option>@for (z of zones(); track z.id) { <option [value]="z.id">{{ z.name }}</option> }</select></label>
      <label>Metric <select name="metric" [(ngModel)]="metric" (ngModelChange)="draw()">@for (m of metrics; track m) { <option>{{ m }}</option> }</select></label>
      <label>Baseline flow (L/min per sensor) <input name="baseline" type="number" min="0" [(ngModel)]="baseline"></label>
      <button>Apply</button>
      <button type="button" class="secondary" (click)="download()">Export CSV</button>
    </form>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (water(); as w) {
      <div class="grid">
        <article class="card">Water consumption<div class="value">{{ w.consumedLiters | number: '1.0-0' }} L</div></article>
        <article class="card">Average flow<div class="value">{{ w.averageLpm }} L/min</div></article>
        <article class="card">Estimated saving (not measured)<div class="value">{{ w.estimatedSavingLiters | number: '1.0-0' }} L</div></article>
      </div>
      <p><small>Estimate = {{ w.baselineLpm }} L/min × {{ w.observedMinutes | number: '1.0-0' }} sensor-minutes − measured consumption. A negative value means more water than the baseline.</small></p>
    }
    <div class="card">
      <h2>{{ metric }} ({{ units[metric] }})</h2>
      @if (!series().length) { <p>No data for this period.</p> } @else {
        <svg viewBox="0 0 600 220" width="100%" role="img" [attr.aria-label]="metric + ' from ' + min + ' to ' + max">
          <polyline fill="none" stroke="#166534" stroke-width="3" [attr.points]="points" />
          <text x="4" y="14" font-size="12">max {{ max | number: '1.0-1' }}</text>
          <text x="4" y="216" font-size="12">min {{ min | number: '1.0-1' }}</text>
        </svg>
        <p><small>{{ series()[0].at | date: 'short' }} → {{ series()[series().length - 1].at | date: 'short' }}</small></p>
      }
    </div>
  `,
})
export class AnalyticsPage implements OnInit {
  private http = inject(HttpClient);
  units = METRICS;
  metrics = Object.keys(METRICS);
  metric = 'SOIL_MOISTURE';
  hours = 1;
  zoneId = '';
  baseline = 15;
  zones = signal<any[]>([]);
  water = signal<any>(null);
  series = signal<{ at: string; average: number }[]>([]);
  error = signal('');
  points = '';
  min = 0;
  max = 0;
  private trends: any[] = [];

  async ngOnInit() {
    this.load();
    this.zones.set(await firstValueFrom(this.http.get<any[]>(API + '/zones?limit=100')));
  }
  private params() {
    const to = new Date();
    let params = new HttpParams().set('from', new Date(to.getTime() - this.hours * 3600000).toISOString()).set('to', to.toISOString()).set('baselineLpm', this.baseline ?? 0);
    if (this.zoneId) params = params.set('zoneId', this.zoneId);
    return params;
  }
  async load() {
    try {
      const data = await firstValueFrom(this.http.get<any>(API + '/analytics', { params: this.params() }));
      this.trends = data.trends;
      this.water.set(data.water);
      this.error.set('');
      this.draw();
    } catch (e) { this.error.set(errorText(e)); }
  }
  draw() {
    const series = this.trends.filter((t) => t.metric === this.metric);
    const values = series.map((s) => s.average);
    this.min = Math.min(...values);
    this.max = Math.max(...values);
    const range = this.max - this.min || 1;
    this.points = values.map((v, i) => (i * 600) / Math.max(values.length - 1, 1) + ',' + (195 - ((v - this.min) / range) * 170)).join(' ');
    this.series.set(series);
  }
  async download() {
    try {
      const blob = await firstValueFrom(this.http.get(API + '/analytics/export', { params: this.params(), responseType: 'blob' }));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'readings.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch { this.error.set('Export failed.'); }
  }
}
