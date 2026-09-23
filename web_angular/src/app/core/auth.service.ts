import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { AuthResponse, User, UserRole } from '../models/models';

const apiUrl = 'http://localhost:3000/api';
const sessionKey = 'ceet_connect_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserState = signal<User | null>(this.readSavedUser());
  readonly user = this.currentUserState.asReadonly();

  constructor(private readonly http: HttpClient) {}

  token(): string | null {
    try {
      return (JSON.parse(localStorage.getItem(sessionKey) ?? '{}') as Partial<AuthResponse>).token ?? null;
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<AuthResponse>(`${apiUrl}/auth/login`, { email, password }).pipe(
      tap((session) => this.saveSession(session)),
      map((session) => session.user),
    );
  }

  register(fullName: string, email: string, password: string, role: UserRole): Observable<User> {
    return this.http.post<AuthResponse>(`${apiUrl}/auth/register`, { fullName, email, password, role }).pipe(
      tap((session) => this.saveSession(session)),
      map((session) => session.user),
    );
  }

  restore(): Observable<User | null> {
    if (!this.token()) return of(null);
    return this.http.get<{ user: User }>(`${apiUrl}/auth/me`).pipe(
      map((response) => response.user),
      tap((user) => this.currentUserState.set(user)),
      catchError(() => {
        this.logout();
        return of(null);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(sessionKey);
    this.currentUserState.set(null);
  }

  private saveSession(session: AuthResponse): void {
    localStorage.setItem(sessionKey, JSON.stringify(session));
    this.currentUserState.set(session.user);
  }

  private readSavedUser(): User | null {
    try {
      return (JSON.parse(localStorage.getItem(sessionKey) ?? '{}') as Partial<AuthResponse>).user ?? null;
    } catch {
      return null;
    }
  }
}
