import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WelcomeComponent } from './components/welcome/welcome.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, WelcomeComponent, DashboardComponent],
  template: `
    @if (auth.loading()) {
      <div style="min-height:100vh; display:flex; align-items:center; justify-content:center; background:#0a0a0a; color:rgba(255,255,255,0.5); font-family:'Inter',sans-serif; font-size:0.875rem;">
        Đang kiểm tra phiên đăng nhập...
      </div>
    } @else if (auth.isAuthenticated()) {
      <app-dashboard></app-dashboard>
    } @else {
      <app-welcome></app-welcome>
    }
  `,
  styles: [`
    :host { display: block; }
  `],
})
export class AppComponent {
  auth = inject(AuthService);
}
