import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, shareReplay, switchMap, tap, throwError } from 'rxjs';

export interface User { id: string; email: string; role: 'PLATFORM_ADMIN' | 'FARM_MANAGER' | 'OPERATOR'; }
interface Session { accessToken: string; user: User; }
export const API = '/api/v1';

/** The access token stays in memory; the refresh token is an httpOnly cookie. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  token = '';
  user = signal<User | null>(null);
  private pending?: Observable<Session>;

  async login(email: string, password: string) {
    this.apply(await firstValueFrom(this.http.post<Session>(API + '/auth/login', { email, password })));
  }
  /** One refresh at a time: each refresh token can be used only once. */
  refresh(): Observable<Session> {
    return (this.pending ??= this.http.post<Session>(API + '/auth/refresh', {}).pipe(
      tap((s) => this.apply(s)),
      finalize(() => (this.pending = undefined)),
      shareReplay(1),
    ));
  }
  async logout() {
    await firstValueFrom(this.http.post(API + '/auth/logout', {}));
    this.clear();
  }
  clear() { this.token = ''; this.user.set(null); }
  canManage() { return this.user()?.role !== 'OPERATOR'; }
  isAdmin() { return this.user()?.role === 'PLATFORM_ADMIN'; }
  private apply(s: Session) { this.token = s.accessToken; this.user.set(s.user); }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const withToken = () => (auth.token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + auth.token } }) : req);
  return next(withToken()).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || req.url.includes('/auth/')) return throwError(() => error);
      return auth.refresh().pipe(
        catchError((e) => { auth.clear(); return throwError(() => e); }),
        switchMap(() => next(withToken())),
      );
    }),
  );
};

export const errorText = (e: unknown) => {
  const message = (e as HttpErrorResponse)?.error?.message;
  return Array.isArray(message) ? message.join(', ') : (message ?? 'The server cannot be reached. Try again.');
};
