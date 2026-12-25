import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { AuthService } from '../../services/auth.service';
import { FilterTabsComponent } from '../filter-tabs/filter-tabs.component';
import { CategoryTabsComponent } from '../category-tabs/category-tabs.component';
import { CardGridComponent } from '../card-grid/card-grid.component';
import { MediaPanelComponent } from '../media-panel/media-panel.component';
import { LightboxComponent } from '../lightbox/lightbox.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    IconComponent,
    FilterTabsComponent,
    CategoryTabsComponent,
    CardGridComponent,
    MediaPanelComponent,
    LightboxComponent,
    ModalComponent,
  ],
  styles: [':host { display: block; }'],
  template: `
    <div class="min-h-screen" style="background: linear-gradient(180deg,#0a0a0a 0%, #0d080e 100%);">
      <!-- Ambient -->
      <div class="fixed inset-0 pointer-events-none overflow-hidden" style="z-index:0;">
        <div class="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-5 blur-3xl"
             style="background:radial-gradient(circle,#ff2a5f,transparent 70%);"></div>
        <div class="absolute -bottom-40 -right-40 w-96 h-96 rounded-full opacity-5 blur-3xl"
             style="background:radial-gradient(circle,#9d00c4,transparent 70%);"></div>
      </div>

      <!-- Navbar -->
      <header class="sticky top-0 z-10"
              style="background:rgba(10,10,10,0.85); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); border-bottom:1px solid rgba(255,42,95,0.08);">
        <div class="max-w-screen-2xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 flex-shrink-0">
            <div class="w-8 h-8 rounded-xl flex items-center justify-center"
                 style="background:linear-gradient(135deg,rgba(255,42,95,0.2),rgba(157,0,196,0.2)); border:1px solid rgba(255,42,95,0.3);">
              <app-icon name="film" [size]="16" style="color:#ff2a5f;"></app-icon>
            </div>
            <span class="font-display font-black text-lg tracking-wider glow-text hidden sm:block">MOOVY</span>
          </div>
          <div class="flex-1 flex justify-start overflow-x-auto"><app-filter-tabs></app-filter-tabs></div>
          <div class="flex items-center gap-3 flex-shrink-0">
            <div class="hidden sm:flex items-center gap-2 text-xs"
                 [style]="store.deleteMode() ? 'color:#ff2a5f;' : 'color:rgba(255,255,255,0.3);'">
              <app-icon name="trash" [size]="14"></app-icon>
              <span class="tracking-wider font-medium">Chế độ xóa</span>
            </div>
            <button id="delete-mode-toggle" (click)="store.toggleDeleteMode()"
                    class="relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0"
                    [style]="store.deleteMode()
                      ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); box-shadow:0 0 12px rgba(255,42,95,0.4);'
                      : 'background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.1);'">
              <div class="absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all duration-300 shadow-md"
                   [style]="store.deleteMode() ? 'left:calc(100% - 22px);' : 'left:2px;'"></div>
            </button>

            <div class="h-5 w-px hidden md:block" style="background:rgba(255,255,255,0.1);"></div>

            <div class="hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full max-w-[180px]"
                 style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); color:rgba(255,255,255,0.65);">
              <app-icon name="user" [size]="12" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
              <span class="truncate">{{ auth.user()?.email }}</span>
            </div>

            <button (click)="auth.signOut()"
                    title="Đăng xuất"
                    class="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
                    style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); color:rgba(255,255,255,0.65);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.15)'; this.style.borderColor='rgba(255,42,95,0.35)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='rgba(255,255,255,0.05)'; this.style.borderColor='rgba(255,255,255,0.1)'; this.style.color='rgba(255,255,255,0.65)';">
              <app-icon name="log-out" [size]="13"></app-icon>
              <span class="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main -->
      <main class="relative z-10 max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        @if (store.errorMessage()) {
          <div class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl"
               style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.3); color:#ff8aa6;">
            <span class="text-xs">{{ store.errorMessage() }}</span>
            <button (click)="store.clearError()" class="text-xs underline">Đóng</button>
          </div>
        }

        @if (!store.loading() && store.regions().length === 0) {
          <div class="glass-card p-10 flex flex-col items-center justify-center text-center gap-4"
               style="border:1px dashed rgba(255,42,95,0.25);">
            <div class="w-14 h-14 rounded-2xl flex items-center justify-center"
                 style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.25);">
              <app-icon name="film" [size]="28" style="color:#ff2a5f;"></app-icon>
            </div>
            <div>
              <h2 class="font-display font-bold text-lg text-white">Kho phim của bạn đang trống</h2>
              <p class="text-xs text-muted mt-1">
                Bắt đầu bằng cách bấm <strong>+ Thêm Vùng</strong> ở thanh trên, hoặc tạo nhanh 1 phim mẫu để trải nghiệm.
              </p>
            </div>
            <div class="flex items-center gap-3 flex-wrap justify-center">
              <button (click)="store.openModal({ type: 'add-region', title: 'Thêm Vùng Mới' })"
                      class="btn-primary px-5 py-2.5 text-xs font-semibold">
                + Thêm Vùng Mới
              </button>
              <button (click)="store.seedSampleData()"
                      class="btn-ghost px-5 py-2.5 text-xs">
                Tạo dữ liệu mẫu
              </button>
            </div>
          </div>
        } @else {
          <div class="flex items-center gap-2 text-xs text-muted">
            <app-icon name="globe" [size]="14"></app-icon>
            <span>{{ store.activeRegion()?.name ?? '—' }}</span>
            @if (store.activeCategory()) {
              <app-icon name="chevron-right" [size]="12" style="opacity:0.4;"></app-icon>
              <span style="color:rgba(255,42,95,0.7);">{{ store.activeCategory()?.name }}</span>
              <app-icon name="chevron-right" [size]="12" style="opacity:0.4;"></app-icon>
              <span>{{ store.activeCards().length }} thẻ</span>
            }
          </div>

          <app-category-tabs></app-category-tabs>

          @if (store.deleteMode()) {
            <div class="flex items-center gap-3 px-4 py-3 rounded-xl"
                 style="background:rgba(255,42,95,0.06); border:1px solid rgba(255,42,95,0.2);">
              <app-icon name="trash" [size]="16" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
              <p class="text-xs" style="color:rgba(255,42,95,0.8);">
                <strong>Chế độ xóa đang bật.</strong> Nhấn ❌ trên ảnh hoặc link để xóa ngay.
              </p>
              <button (click)="store.toggleDeleteMode()" class="ml-auto text-xs underline flex-shrink-0"
                      style="color:rgba(255,42,95,0.6);">Tắt</button>
            </div>
          }

          <app-card-grid></app-card-grid>

          @if (store.activeMedia()) {
            <div>
              <div class="flex items-center gap-2 mb-3">
                <div class="flex-1 h-px" style="background:linear-gradient(90deg,rgba(255,42,95,0.3),transparent);"></div>
                <span class="text-xs text-muted tracking-widest uppercase px-2">Media</span>
                <div class="flex-1 h-px" style="background:linear-gradient(270deg,rgba(157,0,196,0.3),transparent);"></div>
              </div>
              <app-media-panel></app-media-panel>
            </div>
          }
        }
      </main>

      <app-lightbox></app-lightbox>
      <app-modal></app-modal>
    </div>
  `,
})
export class DashboardComponent {
  store = inject(StoreService);
  auth = inject(AuthService);
}
