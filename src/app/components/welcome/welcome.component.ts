import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  styles: [':host { display: block; }'],
  template: `
    <div style="min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; background:#0a0a0a; position:relative;">

      <!-- Background orbs -->
      <div style="position:absolute; inset:0; overflow:hidden; pointer-events:none;">
        <div style="position:absolute; top:20%; left:20%; width:400px; height:400px; border-radius:50%; opacity:0.12; filter:blur(80px); background:radial-gradient(circle, #ff2a5f, transparent 70%);"></div>
        <div style="position:absolute; bottom:20%; right:20%; width:320px; height:320px; border-radius:50%; opacity:0.10; filter:blur(80px); background:radial-gradient(circle, #9d00c4, transparent 70%);"></div>
        <div style="position:absolute; inset:0;
          background-image: linear-gradient(rgba(255,42,95,0.03) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,42,95,0.03) 1px, transparent 1px);
          background-size: 60px 60px;"></div>
      </div>

      <!-- Content -->
      <div style="position:relative; z-index:10; display:flex; flex-direction:column; align-items:center; gap:1.75rem; padding:2rem; text-align:center; max-width:520px; width:100%;">

        <!-- Badge -->
        <div style="display:inline-flex; align-items:center; gap:6px; padding:6px 16px; border-radius:9999px; font-size:11px; font-weight:500; letter-spacing:0.15em; text-transform:uppercase; background:rgba(255,42,95,0.08); border:1px solid rgba(255,42,95,0.2); color:#ff2a5f; font-family:'Inter',sans-serif;">
          <app-icon name="star" [size]="12"></app-icon>
          Personalized Media Dashboard
        </div>

        <!-- Logo + Title -->
        <div style="display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
          <div style="width:68px; height:68px; border-radius:18px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, rgba(255,42,95,0.15), rgba(157,0,196,0.15)); border:1px solid rgba(255,42,95,0.35); box-shadow:0 0 40px rgba(255,42,95,0.3), 0 0 80px rgba(157,0,196,0.15);">
            <app-icon name="film" [size]="34" style="color:#ff2a5f;"></app-icon>
          </div>
          <h1 style="font-family:'Outfit',system-ui,sans-serif; font-size:clamp(2.6rem, 9vw, 4.5rem); font-weight:900; letter-spacing:-0.02em; line-height:1; margin:0; color:white; text-shadow:0 0 60px rgba(255,42,95,0.35);">
            MOO<span style="color:#ff2a5f; text-shadow:0 0 30px rgba(255,42,95,0.6);">VY</span>
          </h1>
          <p style="font-size:0.8rem; font-weight:300; letter-spacing:0.3em; text-transform:uppercase; color:rgba(255,255,255,0.32); margin:0; font-family:'Inter',sans-serif;">
            Your cinematic universe
          </p>
        </div>

        <!-- Auth Card -->
        <div class="glass-card w-full p-6 text-left"
             style="background:rgba(18,12,20,0.75); border:1px solid rgba(255,42,95,0.2); backdrop-filter:blur(24px); box-shadow:0 20px 60px rgba(0,0,0,0.6);">

          <!-- Mode Tabs -->
          <div class="flex gap-1 p-1 rounded-xl mb-5"
               style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.06);">
            <button type="button" (click)="switchMode('login')"
                    class="flex-1 py-2 rounded-lg text-xs font-semibold transition-all duration-200"
                    [style]="mode() === 'login'
                      ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white; box-shadow:0 0 15px rgba(255,42,95,0.3);'
                      : 'color:rgba(255,255,255,0.45);'">
              Đăng nhập
            </button>
            <button type="button" (click)="switchMode('register')"
                    class="flex-1 py-2 rounded-lg text-xs font-semibold transition-all duration-200"
                    [style]="mode() === 'register'
                      ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white; box-shadow:0 0 15px rgba(255,42,95,0.3);'
                      : 'color:rgba(255,255,255,0.45);'">
              Tạo tài khoản
            </button>
          </div>

          <form (ngSubmit)="submit()" class="flex flex-col gap-3.5">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs text-muted flex items-center gap-1.5">
                <app-icon name="mail" [size]="12" style="color:#ff2a5f;"></app-icon>
                Email
              </label>
              <input
                type="email"
                name="email"
                required
                autocomplete="email"
                [(ngModel)]="email"
                placeholder="ban@example.com"
                class="input-glass px-3.5 py-2.5 text-sm w-full" />
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs text-muted flex items-center gap-1.5">
                <app-icon name="lock" [size]="12" style="color:#9d00c4;"></app-icon>
                Mật khẩu
              </label>
              <input
                type="password"
                name="password"
                required
                minlength="6"
                [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                [(ngModel)]="password"
                placeholder="Tối thiểu 6 ký tự"
                class="input-glass px-3.5 py-2.5 text-sm w-full" />
            </div>

            @if (errorMsg()) {
              <div class="px-3.5 py-2.5 rounded-xl text-xs"
                   style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.3); color:#ff6b8f;">
                {{ errorMsg() }}
              </div>
            }

            @if (infoMsg()) {
              <div class="px-3.5 py-2.5 rounded-xl text-xs"
                   style="background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#86efac;">
                {{ infoMsg() }}
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting()"
              class="mt-1 w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white transition-all duration-300 cursor-pointer"
              [style.opacity]="submitting() ? '0.6' : '1'"
              style="font-family:'Outfit',sans-serif; background:linear-gradient(135deg,#ff2a5f,#9d00c4); box-shadow:0 0 25px rgba(255,42,95,0.35);">
              <app-icon name="play" [size]="16" style="color:white;"></app-icon>
              <span>
                @if (submitting()) {
                  Đang xử lý...
                } @else if (mode() === 'login') {
                  Đăng nhập vào kho phim
                } @else {
                  Đăng ký tài khoản mới
                }
              </span>
            </button>
          </form>

          <p class="text-[11px] text-center mt-4" style="color:rgba(255,255,255,0.3);">
            Mỗi tài khoản có không gian lưu phim riêng biệt, bảo mật trên Supabase.
          </p>
        </div>
      </div>

      <!-- Bottom fade -->
      <div style="position:absolute; bottom:0; left:0; right:0; height:120px; background:linear-gradient(to bottom, transparent, #0a0a0a); pointer-events:none;"></div>
    </div>
  `,
})
export class WelcomeComponent {
  private auth = inject(AuthService);

  mode = signal<'login' | 'register'>('login');
  email = '';
  password = '';
  submitting = signal(false);
  errorMsg = signal<string | null>(null);
  infoMsg = signal<string | null>(null);

  switchMode(next: 'login' | 'register') {
    this.mode.set(next);
    this.errorMsg.set(null);
    this.infoMsg.set(null);
  }

  async submit() {
    this.errorMsg.set(null);
    this.infoMsg.set(null);

    if (!this.email.trim() || this.password.length < 6) {
      this.errorMsg.set('Vui lòng nhập email hợp lệ và mật khẩu từ 6 ký tự trở lên.');
      return;
    }

    this.submitting.set(true);
    try {
      const res =
        this.mode() === 'login'
          ? await this.auth.signIn(this.email, this.password)
          : await this.auth.signUp(this.email, this.password);

      if (res.error) {
        this.errorMsg.set(res.error);
      } else if (res.needsEmailConfirmation) {
        this.infoMsg.set(
          'Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập.'
        );
        this.mode.set('login');
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
