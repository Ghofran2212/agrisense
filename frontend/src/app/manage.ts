import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API, Auth, errorText } from './api';

const METRICS = ['SOIL_MOISTURE', 'AIR_TEMPERATURE', 'AIR_HUMIDITY', 'WATER_FLOW', 'RESERVOIR_LEVEL'];

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <h1>Management</h1>
    <div class="actions" role="group" aria-label="Section">
      @for (t of tabs(); track t) { <button type="button" [class.secondary]="t !== tab" [attr.aria-pressed]="t === tab" (click)="open(t)">{{ t }}</button> }
    </div>
    @if (message()) { <p role="status">{{ message() }}</p> }

    @if (auth.canManage() && tab !== 'audit-logs' && (tab !== 'organizations' || auth.isAdmin())) {
      <h2>Add</h2>
      <form class="row" #f="ngForm" (ngSubmit)="create(f)">
        @if (tab === 'rules') {
          <label>Metric <select name="metric" ngModel required>@for (m of metrics; track m) { <option>{{ m }}</option> }</select></label>
          <label>Type <select name="type" ngModel required><option>BELOW</option><option>ABOVE</option><option>MISSING</option></select></label>
          <label>Threshold <input name="threshold" type="number" ngModel></label>
          <label>Severity <select name="severity" ngModel required><option>INFO</option><option>WARNING</option><option>CRITICAL</option></select></label>
          <label>Cooldown (s) <input name="cooldownSeconds" type="number" [ngModel]="300" min="0" required></label>
        } @else if (tab === 'devices') {
          <label>Serial <input name="serial" ngModel required maxlength="50"></label>
          <label>Metric <select name="metric" ngModel required>@for (m of metrics; track m) { <option>{{ m }}</option> }</select></label>
        } @else {
          <label>Name <input name="name" ngModel required maxlength="100"></label>
        }
        @if ((tab === 'farms' || tab === 'rules') && auth.isAdmin()) {
          <label>Organization <select name="organizationId" ngModel required>@for (p of parents(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></label>
        }
        @if (tab === 'zones') { <label>Farm <select name="farmId" ngModel required>@for (p of parents(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></label> }
        @if (tab === 'crops' || tab === 'devices') { <label>Zone <select name="zoneId" ngModel required>@for (p of parents(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></label> }
        <button [disabled]="f.invalid">Create</button>
      </form>
    }

    @if (!items().length) { <p>Nothing to show.</p> }
    <div class="grid">
      @for (i of items(); track i.id) {
        <article class="card">
          @if (tab === 'rules') {
            <strong>{{ i.metric }} {{ i.type }}</strong>
            <p>{{ i.severity }} · cooldown {{ i.cooldownSeconds }} s · {{ i.enabled ? 'enabled' : 'disabled' }}</p>
            @if (auth.canManage()) {
              <label>Threshold <input #threshold type="number" [value]="i.threshold"></label>
              <div class="actions">
                <button type="button" (click)="patch(i.id, { threshold: +threshold.value })">Save</button>
                <button type="button" class="secondary" (click)="patch(i.id, { enabled: !i.enabled })">{{ i.enabled ? 'Disable' : 'Enable' }}</button>
              </div>
            }
          } @else if (tab === 'audit-logs') {
            <strong>{{ i.action }} {{ i.resource }}</strong><p>{{ i.createdAt }}<br><small>user {{ i.userId }}<br>resource {{ i.resourceId }}</small></p>
          } @else if (tab === 'devices') {
            <strong>{{ i.serial }}</strong><p>{{ i.metric }} · {{ i.status }}</p>
          } @else {
            <strong>{{ i.name }}</strong>
            @if (auth.canManage() && (tab !== 'organizations' || auth.isAdmin())) {
              <div class="actions">
                <input #name [value]="i.name" aria-label="New name">
                <button type="button" (click)="patch(i.id, { name: name.value })">Rename</button>
                <button type="button" class="danger" (click)="archive(i)">Archive</button>
              </div>
            }
          }
        </article>
      }
    </div>
  `,
})
export class ManagePage implements OnInit {
  private http = inject(HttpClient);
  auth = inject(Auth);
  metrics = METRICS;
  tab = 'farms';
  items = signal<any[]>([]);
  parents = signal<any[]>([]);
  message = signal('');

  tabs() {
    return ['organizations', 'farms', 'zones', 'crops', 'devices', 'rules', ...(this.auth.canManage() ? ['audit-logs'] : [])];
  }
  ngOnInit() { this.load(); }
  open(tab: string) { this.tab = tab; this.message.set(''); this.items.set([]); this.load(); }

  private get<T = any[]>(path: string) { return firstValueFrom(this.http.get<T>(API + path)); }

  async load() {
    const parent: Record<string, string> = { farms: 'organizations', rules: 'organizations', zones: 'farms', crops: 'zones', devices: 'zones' };
    try {
      this.items.set(await this.get('/' + this.tab + (this.tab === 'rules' ? '' : '?limit=100')));
      this.parents.set(parent[this.tab] ? await this.get('/' + parent[this.tab] + '?limit=100') : []);
    } catch (e) { this.message.set(errorText(e)); }
  }
  async create(form: NgForm) {
    const body = Object.fromEntries(Object.entries(form.value).filter(([, v]) => v !== '' && v !== null));
    if (await this.send(this.http.post(API + '/' + this.tab, body))) form.resetForm({ cooldownSeconds: 300 });
  }
  patch(id: string, body: object) { return this.send(this.http.patch(API + '/' + this.tab + '/' + id, body)); }
  archive(item: { id: string; name: string }) {
    if (confirm('Archive "' + item.name + '"?')) this.send(this.http.post(API + '/' + this.tab + '/' + item.id + '/archive', {}));
  }
  private async send(request: ReturnType<HttpClient['post']>) {
    try {
      await firstValueFrom(request);
      this.message.set('✔ Saved');
      await this.load();
      return true;
    } catch (e) { this.message.set(errorText(e)); return false; }
  }
}
