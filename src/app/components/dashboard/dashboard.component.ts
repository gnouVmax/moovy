import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { AuthService } from '../../services/auth.service';
import { FilterTabsComponent } from '../filter-tabs/filter-tabs.component';
import { CategoryTabsComponent } from '../category-tabs/category-tabs.component';
import { CardGridComponent } from '../card-grid/card-grid.component';
import { ActorsViewComponent } from '../actors-view/actors-view.component';
import { MediaPanelComponent } from '../media-panel/media-panel.component';
import { LightboxComponent } from '../lightbox/lightbox.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconComponent,
    FilterTabsComponent,
    CategoryTabsComponent,
    CardGridComponent,
    ActorsViewComponent,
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

      <!-- Navbar: Brand + Regions + Controls (responsive 2-row on mobile, 1-row on desktop) -->
      <header class="sticky top-0 z-40"
              style="background:rgba(10,10,10,0.92); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); border-bottom:1px solid rgba(255,42,95,0.1);">
        <div class="max-w-screen-2xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
          <div class="flex items-center gap-2.5 flex-shrink-0 order-1">
            <div class="w-8 h-8 rounded-xl flex items-center justify-center"
                 style="background:linear-gradient(135deg,rgba(255,42,95,0.2),rgba(157,0,196,0.2)); border:1px solid rgba(255,42,95,0.3);">
              <app-icon name="film" [size]="16" style="color:#ff2a5f;"></app-icon>
            </div>
            <span class="font-display font-black text-base sm:text-lg tracking-wider glow-text">MOOVY</span>
          </div>

          <div class="w-full md:w-auto md:flex-1 flex justify-start overflow-x-auto no-scrollbar order-3 md:order-2 pb-0.5 md:pb-0">
            <app-filter-tabs></app-filter-tabs>
          </div>

          <div class="flex items-center gap-2 sm:gap-3 flex-shrink-0 order-2 md:order-3">
            <div class="flex items-center gap-1.5 text-xs"
                 [style]="store.deleteMode() ? 'color:#ff2a5f;' : 'color:rgba(255,255,255,0.35);'">
              <app-icon name="trash" [size]="14"></app-icon>
              <span class="hidden sm:inline tracking-wider font-medium">Chế độ xóa</span>
            </div>
            <button id="delete-mode-toggle" (click)="store.toggleDeleteMode()"
                    title="Bật/tắt chế độ xóa hàng loạt"
                    class="relative w-11 sm:w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0 cursor-pointer"
                    [style]="store.deleteMode()
                      ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); box-shadow:0 0 12px rgba(255,42,95,0.4);'
                      : 'background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.1);'">
              <div class="absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all duration-300 shadow-md"
                   [style]="store.deleteMode() ? 'left:calc(100% - 22px);' : 'left:2px;'"></div>
            </button>

            <div class="h-5 w-px hidden md:block" style="background:rgba(255,255,255,0.1);"></div>

            <div class="hidden lg:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full max-w-[210px]"
                 style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); color:rgba(255,255,255,0.65);">
              @if (auth.isLocalMode) {
                <span class="px-1.5 py-0.5 rounded text-[10px] font-bold flex-shrink-0"
                      style="background:rgba(245,158,11,0.2); color:#fbbf24;">LOCAL</span>
              } @else {
                <app-icon name="user" [size]="12" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
              }
              <span class="truncate">{{ auth.user()?.email }}</span>
            </div>

            <button (click)="auth.signOut()"
                    title="Đăng xuất"
                    class="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer bg-white/5 border border-white/10 text-white/65 hover:bg-[#ff2a5f]/15 hover:border-[#ff2a5f]/35 hover:text-[#ff2a5f]">
              <app-icon name="log-out" [size]="13"></app-icon>
              <span class="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main -->
      <main class="relative z-10 max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
        @if (store.errorMessage()) {
          <div class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl"
               style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.3); color:#ff8aa6;">
            <span class="text-xs">{{ store.errorMessage() }}</span>
            <button (click)="store.clearError()" class="text-xs underline">Đóng</button>
          </div>
        }

        <!-- Bulk Delete Action Bar -->
        @if (store.deleteMode()) {
          <div class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl flex-wrap"
               style="background:rgba(255,42,95,0.08); border:1px solid rgba(255,42,95,0.28);">
            <div class="flex items-center gap-2.5">
              <app-icon name="trash" [size]="16" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
              <p class="text-xs" style="color:rgba(255,170,192,0.95);">
                <strong>Chế độ xóa hàng loạt đang bật.</strong> Tick chọn các mục muốn xóa rồi bấm <strong>Xóa đã chọn</strong>.
              </p>
            </div>
            <div class="flex items-center gap-2">
              @if (store.selectedDeleteCount() > 0) {
                <button (click)="store.clearDeleteSelection()"
                        class="px-3 py-1.5 rounded-lg text-xs btn-ghost cursor-pointer">
                  Bỏ chọn
                </button>
                <button (click)="store.confirmBulkDelete()"
                        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                        style="background:linear-gradient(135deg,#ff2a5f,#c0144a); box-shadow:0 0 14px rgba(255,42,95,0.35);">
                  Xóa đã chọn ({{ store.selectedDeleteCount() }})
                </button>
              } @else {
                <span class="text-xs" style="color:rgba(255,255,255,0.4);">Chưa chọn mục nào</span>
              }
              <button (click)="store.toggleDeleteMode()"
                      class="px-3 py-1.5 rounded-lg text-xs underline cursor-pointer"
                      style="color:rgba(255,140,168,0.85);">
                Tắt
              </button>
            </div>
          </div>
        }

        @if (store.loading()) {
          <div class="flex flex-col gap-5 py-4">
            <div class="flex items-center gap-3">
              <div class="h-9 w-48 rounded-full animate-pulse" style="background:rgba(255,255,255,0.06);"></div>
              <div class="h-9 flex-1 max-w-xs rounded-full animate-pulse" style="background:rgba(255,255,255,0.04);"></div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              @for (s of [1, 2, 3, 4]; track s) {
                <div class="glass-card p-4 flex flex-col gap-3 animate-pulse">
                  <div class="w-full h-36 rounded-xl" style="background:rgba(255,255,255,0.05);"></div>
                  <div class="h-4 w-2/3 rounded" style="background:rgba(255,255,255,0.07);"></div>
                  <div class="h-3 w-1/3 rounded" style="background:rgba(255,255,255,0.04);"></div>
                  <div class="flex gap-2 pt-2">
                    <div class="h-8 flex-1 rounded-xl" style="background:rgba(255,255,255,0.05);"></div>
                    <div class="h-8 flex-1 rounded-xl" style="background:rgba(255,255,255,0.05);"></div>
                  </div>
                </div>
              }
            </div>
          </div>
        } @else if (store.regions().length === 0) {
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
          <!-- Unified Region Sub-bar: Phim | Diễn viên + Count + Quick Search -->
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="flex items-center gap-1 p-1 rounded-full"
                   style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08);">
                <button (click)="store.setActiveTab('films')"
                        class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
                        [style]="store.activeTab() === 'films'
                          ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white; box-shadow:0 0 14px rgba(255,42,95,0.3);'
                          : 'color:rgba(255,255,255,0.45);'">
                  <app-icon name="film" [size]="12"></app-icon>
                  <span>Phim</span>
                </button>
                <button (click)="store.setActiveTab('actors')"
                        class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
                        [style]="store.activeTab() === 'actors'
                          ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white; box-shadow:0 0 14px rgba(255,42,95,0.3);'
                          : 'color:rgba(255,255,255,0.45);'">
                  <app-icon name="users" [size]="12"></app-icon>
                  <span>Diễn viên</span>
                </button>
              </div>

              <span class="text-xs text-muted whitespace-nowrap">
                @if (store.activeTab() === 'films') {
                  {{ store.filteredActiveCards().length }} phim
                } @else {
                  {{ store.filteredRegionActors().length }} diễn viên
                }
              </span>
            </div>

            <!-- Quick Search Input -->
            <div class="relative w-full sm:w-72 md:w-80">
              <app-icon name="search" [size]="14"
                        class="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        style="color:rgba(255,255,255,0.35);"></app-icon>
              <input
                type="text"
                [ngModel]="store.searchQuery()"
                (ngModelChange)="store.setSearchQuery($event)"
                [placeholder]="store.activeTab() === 'films'
                  ? 'Tìm tên phim, diễn viên, ghi chú...'
                  : 'Tìm tên diễn viên, tag, ghi chú...'"
                class="input-glass w-full pl-9 pr-8 py-2 text-xs rounded-full" />
              @if (store.searchQuery()) {
                <button (click)="store.clearSearch()"
                        title="Xóa từ khóa tìm kiếm"
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer">
                  <app-icon name="x" [size]="12"></app-icon>
                </button>
              }
            </div>
          </div>

          @if (store.activeTab() === 'films') {
            <app-category-tabs></app-category-tabs>
            <app-card-grid></app-card-grid>
          } @else {
            <app-actors-view></app-actors-view>
          }
        }
      </main>

      <app-media-panel></app-media-panel>
      <app-lightbox></app-lightbox>
      <app-modal></app-modal>
    </div>
  `,
})
export class DashboardComponent {
  store = inject(StoreService);
  auth = inject(AuthService);
}
