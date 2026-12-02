import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1, STORE_KEYS } from '../config/api.config';
import {
  AccountUser,
  AuthSessionResponse,
  LoginPayload,
  PasswordChangePayload,
  ProfileUpdatePayload,
  RegisterPayload,
  TokenCheckResponse,
} from '../models/auth.model';
import { readJsonStorage, removeStorageKey, writeJsonStorage } from '../utils/storage.util';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly user = signal<AccountUser | null>(readJsonStorage<AccountUser>(STORE_KEYS.user));
  readonly token = signal<string | null>(this.readToken());
  readonly isLoggedIn = computed(() => Boolean(this.token() && this.user()));
  readonly userId = computed(() => this.decodeUserId(this.token()));

  private readToken(): string | null {
    try {
      return localStorage.getItem(STORE_KEYS.token);
    } catch {
      return null;
    }
  }

  private persistSession(token: string, user: AccountUser): void {
    try {
      localStorage.setItem(STORE_KEYS.token, token);
    } catch {
      // Ignore storage write error.
    }
    writeJsonStorage(STORE_KEYS.user, user);
    this.token.set(token);
    this.user.set(user);
  }

  async login(payload: LoginPayload): Promise<AccountUser> {
    const res = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${API_V1}/auth/signin`, payload),
    );
    this.persistSession(res.token, res.user);
    return res.user;
  }

  async register(payload: RegisterPayload): Promise<AccountUser> {
    const res = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${API_V1}/auth/signup`, payload),
    );
    const user: AccountUser = { ...res.user, phone: payload.phone };
    this.persistSession(res.token, user);
    return user;
  }

  async requestResetCode(email: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_V1}/auth/forgotPasswords`, { email }));
  }

  async verifyResetCode(resetCode: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_V1}/auth/verifyResetCode`, { resetCode }));
  }

  async resetPassword(email: string, newPassword: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.put<{ token?: string; user?: AccountUser }>(`${API_V1}/auth/resetPassword`, {
        email,
        newPassword,
      }),
    );

    if (res.token) {
      const fallbackUser: AccountUser = res.user ?? { name: email.split('@')[0], email };
      this.persistSession(res.token, fallbackUser);
      await this.verifySession();
    }
  }

  async updateProfile(payload: ProfileUpdatePayload): Promise<AccountUser> {
    const res = await firstValueFrom(
      this.http.put<{ message: string; user: AccountUser }>(`${API_V1}/users/updateMe/`, payload),
    );
    const current = this.user();
    const updated: AccountUser = {
      ...current,
      ...res.user,
      phone: res.user?.phone ?? payload.phone,
    };
    writeJsonStorage(STORE_KEYS.user, updated);
    this.user.set(updated);
    return updated;
  }

  async changePassword(payload: PasswordChangePayload): Promise<void> {
    const res = await firstValueFrom(
      this.http.put<{ message?: string; token?: string; user?: AccountUser }>(
        `${API_V1}/users/changeMyPassword`,
        payload,
      ),
    );
    if (res.token) {
      const current = this.user() ?? res.user ?? { name: 'Customer', email: '' };
      this.persistSession(res.token, { ...current, ...res.user });
    }
  }

  async verifySession(): Promise<boolean> {
    const activeToken = this.token();
    if (!activeToken) return false;

    try {
      const res = await firstValueFrom(
        this.http.get<TokenCheckResponse>(`${API_V1}/auth/verifyToken`),
      );
      if (res.decoded) {
        const existing = this.user();
        const hydrated: AccountUser = {
          _id: res.decoded.id,
          name: existing?.name || res.decoded.name,
          email: existing?.email || '',
          phone: existing?.phone,
          role: res.decoded.role,
        };
        writeJsonStorage(STORE_KEYS.user, hydrated);
        this.user.set(hydrated);
      }
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  logout(): void {
    removeStorageKey(STORE_KEYS.token);
    removeStorageKey(STORE_KEYS.user);
    this.token.set(null);
    this.user.set(null);
  }

  private decodeUserId(jwt: string | null): string | null {
    if (!jwt) return null;
    try {
      const segment = jwt.split('.')[1];
      if (!segment) return null;
      const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as { id?: string; _id?: string };
      return payload.id ?? payload._id ?? null;
    } catch {
      return null;
    }
  }
}
