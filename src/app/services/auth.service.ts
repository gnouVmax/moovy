import { Injectable, signal, computed, inject } from '@angular/core';
import { User } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';
import { isLocalTestMode } from '../config/supabase.config';

export interface AuthResult {
  error?: string;
  needsEmailConfirmation?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase = inject(SupabaseService).client;
  readonly isLocalMode = isLocalTestMode();

  user = signal<User | null>(null);
  loading = signal<boolean>(true);
  isAuthenticated = computed(() => this.user() !== null);

  constructor() {
    if (this.isLocalMode) {
      this.user.set(this.makeLocalUser('local@moovy.test'));
      this.loading.set(false);
    } else {
      this.initSession();
    }
  }

  private makeLocalUser(email: string): User {
    return {
      id: 'local-test-user',
      email,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    } as User;
  }

  private setUserIfChanged(next: User | null) {
    const prev = this.user();
    if (prev?.id === next?.id && prev?.email === next?.email) return;
    this.user.set(next);
  }

  private async initSession() {
    try {
      const { data } = await this.supabase.auth.getSession();
      this.setUserIfChanged(data.session?.user ?? null);
    } finally {
      this.loading.set(false);
    }

    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.setUserIfChanged(session?.user ?? null);
      this.loading.set(false);
    });
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    if (this.isLocalMode) {
      this.user.set(this.makeLocalUser(email.trim() || 'local@moovy.test'));
      return {};
    }

    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: this.mapAuthError(error.message) };
    }

    this.user.set(data.user ?? null);
    return {};
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    if (this.isLocalMode) {
      this.user.set(this.makeLocalUser(email.trim() || 'local@moovy.test'));
      return {};
    }

    const { data, error } = await this.supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    });

    if (error) {
      return { error: this.mapAuthError(error.message) };
    }

    if (data.session?.user) {
      this.user.set(data.session.user);
      return {};
    }

    return { needsEmailConfirmation: true };
  }

  async signOut(): Promise<void> {
    if (!this.isLocalMode) {
      await this.supabase.auth.signOut();
    }
    this.user.set(null);
  }

  private mapAuthError(message: string): string {
    const lower = message.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Email hoặc mật khẩu không đúng.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.';
    }
    if (lower.includes('user already registered')) {
      return 'Email này đã được đăng ký. Hãy chuyển sang đăng nhập.';
    }
    if (lower.includes('password should be at least')) {
      return 'Mật khẩu phải có ít nhất 6 ký tự.';
    }
    if (lower.includes('rate limit')) {
      return 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.';
    }
    return message;
  }
}
