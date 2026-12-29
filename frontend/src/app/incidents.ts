import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API, Auth, errorText } from './api';

@Component({
  standalone: true,
  imports: [DatePipe, FormsModule],
  template: `
    <h1>Incidents</h1>
    <form class="row">
      <label>Status
        <select name="status" [(ngModel)]="status" (ngModelChange)="page = 1; load()">
          <option value="">All</option><option>OPEN</option><option>ACKNOWLEDGED</option><option>RESOLVED</option>
        </select>
      </label>
      <button type="button" class="secondary" [disabled]="page === 1" (click)="page = page - 1; load()">Previous</button>
      <span>Page {{ page }}</span>
      <button type="button" class="secondary" [disabled]="items().length < 20" (click)="page = page + 1; load()">Next</button>
    </form>
    @if (message()) { <p role="status">{{ message() }}</p> }
    @if (!items().length) { <p>No incident for this filter.</p> }
    <div class="grid">
      @for (i of items(); track i.id) {
        <article class="card">
          <span [class]="i.severity === 'CRITICAL' ? 'badge crit' : 'badge warn'">{{ i.severity }}</span> <strong>{{ i.status }}</strong>
          <p>{{ i.device.serial }} · {{ i.device.metric }}<br><small>{{ i.openedAt | date: 'medium' }}</small></p>
          <div class="actions">
            @if (i.status === 'OPEN') { <button type="button" (click)="act(i.id, 'acknowledge')">Acknowledge</button> }
            @if (i.status !== 'RESOLVED') { <button type="button" (click)="act(i.id, 'resolve')">Resolve</button> }
            <button type="button" class="secondary" (click)="showHistory(i.id)">History</button>
          </div>
          @if (auth.canManage() && i.status !== 'RESOLVED') {
            <label>Assign to
              <select [ngModel]="i.assigneeId ?? ''" (ngModelChange)="act(i.id, 'assign', { assigneeId: $event })">
                <option value="" disabled>Choose a user</option>
                @for (u of users(); track u.id) { <option [value]="u.id">{{ u.email }}</option> }
              </select>
            </label>
          }
          @if (historyId === i.id) {
            <ul>@for (e of history(); track e.id) { <li>{{ e.action }} — {{ e.createdAt | date: 'short' }}</li> }</ul>
          }
        </article>
      }
    </div>
  `,
})
export class IncidentsPage implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  auth = inject(Auth);
  status = '';
  page = 1;
  historyId = '';
  items = signal<any[]>([]);
  users = signal<any[]>([]);
  history = signal<any[]>([]);
  message = signal('');
  private timer?: ReturnType<typeof setInterval>;

  async ngOnInit() {
    this.load();
    this.timer = setInterval(() => this.load(), 10000);
    this.users.set(await firstValueFrom(this.http.get<any[]>(API + '/incidents/assignees')));
  }
  ngOnDestroy() { clearInterval(this.timer); }
  async load() {
    const filter = this.status ? '&status=' + this.status : '';
    try { this.items.set(await firstValueFrom(this.http.get<any[]>(API + '/incidents?page=' + this.page + filter))); }
    catch (e) { this.message.set(errorText(e)); }
  }
  async act(id: string, action: string, body: object = {}) {
    try {
      await firstValueFrom(this.http.post(API + '/incidents/' + id + '/' + action, body));
      this.message.set('✔ Saved');
    } catch (e) { this.message.set(errorText(e)); }
    await this.load();
    if (this.historyId === id) await this.showHistory(id);
  }
  async showHistory(id: string) {
    this.historyId = id;
    const incident = await firstValueFrom(this.http.get<any>(API + '/incidents/' + id));
    this.history.set(incident.events);
  }
}
