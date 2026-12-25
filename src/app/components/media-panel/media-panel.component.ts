import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-media-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    @if (store.activeMedia(); as am) {
      @if (store.activePanelCard(); as card) {
        <div class="glass-card overflow-hidden" style="border-color: rgba(255,42,95,0.15);">
          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4"
               style="border-bottom: 1px solid rgba(255,42,95,0.08);">
            <div class="flex items-center gap-3">
              <h3 class="font-display font-semibold text-sm text-white">{{ card.title }}</h3>
              <div class="flex items-center gap-1 p-0.5 rounded-lg"
                   style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06);">
                <button (click)="store.openPanel(card.id, 'images')"
                        class="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all duration-200"
                        [style]="am.panel==='images' ? 'background:rgba(255,42,95,0.2);color:#ff2a5f;' : 'color:rgba(255,255,255,0.35);'">
                  <app-icon name="image" [size]="12"></app-icon> Ảnh ({{ card.images.length }})
                </button>
                <button (click)="store.openPanel(card.id, 'links')"
                        class="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all duration-200"
                        [style]="am.panel==='links' ? 'background:rgba(157,0,196,0.2);color:#9d00c4;' : 'color:rgba(255,255,255,0.35);'">
                  <app-icon name="link" [size]="12"></app-icon> Link ({{ card.links.length }})
                </button>
              </div>
            </div>
            <button (click)="store.closePanel()"
                    class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200"
                    style="color:rgba(255,255,255,0.3);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.1)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,255,255,0.3)';">
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>

          <!-- Images -->
          @if (am.panel === 'images') {
            <div class="p-5 space-y-4">
              @if (card.images.length > 0) {
                <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                  @for (img of card.images; track img.id; let i = $index) {
                    <div class="relative group aspect-square rounded-lg overflow-hidden"
                         style="background: rgba(255,255,255,0.04);">
                      <img [src]="img.url" [alt]="img.caption || 'Image'"
                           class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                           (click)="openLightbox(card.images, i)" (error)="onImgError($event)" />
                      <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer"
                           style="background: rgba(0,0,0,0.4);" (click)="openLightbox(card.images, i)">
                        <app-icon name="zoom-in" [size]="20" style="color:white;"></app-icon>
                      </div>
                      @if (store.deleteMode()) {
                        <button class="delete-badge" (click)="store.deleteImage(card.id, img.id)">
                          <app-icon name="x" [size]="10" style="color:white;"></app-icon>
                        </button>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div class="flex flex-col items-center justify-center py-8 gap-2">
                  <app-icon name="image" [size]="32" style="color:rgba(255,255,255,0.1);"></app-icon>
                  <p class="text-xs text-muted">Chưa có ảnh nào</p>
                </div>
              }
              @if (showAddImage()) {
                <div class="flex flex-col gap-3 pt-3" style="border-top: 1px solid rgba(255,42,95,0.12);">
                  <!-- Toggle Upload Mode -->
                  <div class="flex gap-1 p-1 rounded-xl" style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);">
                    <button (click)="imageMode.set('file')"
                            class="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5"
                            [style]="imageMode() === 'file' ? 'background: rgba(255,42,95,0.2); color: #ff2a5f;' : 'color: rgba(255,255,255,0.4);'">
                      <app-icon name="upload" [size]="13"></app-icon> Chọn file từ máy
                    </button>
                    <button (click)="imageMode.set('url')"
                            class="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5"
                            [style]="imageMode() === 'url' ? 'background: rgba(255,42,95,0.2); color: #ff2a5f;' : 'color: rgba(255,255,255,0.4);'">
                      <app-icon name="link" [size]="13"></app-icon> Dán đường dẫn URL
                    </button>
                  </div>

                  @if (imageMode() === 'file') {
                    <div class="flex flex-col gap-2">
                      <input type="file" #fileInput accept="image/*" class="hidden" (change)="onFileSelected($event)" />
                      <div (click)="fileInput.click()"
                           class="flex flex-col items-center justify-center py-5 px-4 rounded-xl cursor-pointer transition-all duration-200 text-center"
                           style="border: 2px dashed rgba(255,42,95,0.25); background: rgba(255,42,95,0.03);"
                           onmouseenter="this.style.borderColor='rgba(255,42,95,0.5)'; this.style.background='rgba(255,42,95,0.08)';"
                           onmouseleave="this.style.borderColor='rgba(255,42,95,0.25)'; this.style.background='rgba(255,42,95,0.03)';">
                        <app-icon name="image" [size]="24" style="color: #ff2a5f;" class="mb-1"></app-icon>
                        <p class="text-xs font-medium text-white">
                          {{ selectedFile() ? selectedFile()?.name : 'Bấm để chọn file ảnh từ máy tính' }}
                        </p>
                        <p class="text-[11px] text-muted mt-0.5">Hỗ trợ JPG, PNG, WEBP, GIF, SVG...</p>
                      </div>
                    </div>
                  } @else {
                    <div class="flex flex-col gap-1.5">
                      <input class="input-glass px-3 py-2 text-sm w-full" placeholder="URL ảnh (https://...)"
                             [(ngModel)]="newImageUrl" (keyup.enter)="submitImage(card.id)" />
                      <p class="text-[11px] text-muted flex items-center gap-1" style="color: rgba(255,42,95,0.8);">
                        <app-icon name="sparkles" [size]="11"></app-icon> Lưu trực tiếp URL ảnh vào tài khoản (không tốn dung lượng Storage)
                      </p>
                    </div>
                  }

                  <input class="input-glass px-3 py-2 text-sm w-full" placeholder="Chú thích ảnh (tuỳ chọn)"
                         [(ngModel)]="newImageCaption" (keyup.enter)="submitImage(card.id)" />

                  <div class="flex gap-2 pt-1">
                    <button (click)="submitImage(card.id)" class="btn-primary flex-1 py-2 text-xs font-semibold">
                      {{ imageMode() === 'file' ? 'Tải Ảnh Lên' : 'Tải Ảnh Từ URL' }}
                    </button>
                    <button (click)="cancelAddImage()" class="btn-ghost px-4 py-2 text-xs">Hủy</button>
                  </div>
                </div>
              } @else {
                <button (click)="showAddImage.set(true)"
                        class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all duration-300"
                        style="border: 1px dashed rgba(255,42,95,0.25); color: rgba(255,42,95,0.6);"
                        onmouseenter="this.style.borderColor='rgba(255,42,95,0.5)'; this.style.color='#ff2a5f'; this.style.background='rgba(255,42,95,0.05)';"
                        onmouseleave="this.style.borderColor='rgba(255,42,95,0.25)'; this.style.color='rgba(255,42,95,0.6)'; this.style.background='transparent';">
                  <app-icon name="plus" [size]="14"></app-icon> Thêm Ảnh Mới
                </button>
              }
            </div>
          }

          <!-- Links -->
          @if (am.panel === 'links') {
            <div class="p-5 space-y-4">
              @if (card.links.length > 0) {
                <div class="flex flex-col gap-2">
                  @for (link of card.links; track link.id) {
                    <div class="relative group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200"
                         style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);"
                         onmouseenter="this.style.borderColor='rgba(157,0,196,0.25)'; this.style.background='rgba(157,0,196,0.05)';"
                         onmouseleave="this.style.borderColor='rgba(255,255,255,0.06)'; this.style.background='rgba(255,255,255,0.03)';">
                      <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                           style="background:rgba(157,0,196,0.1); border:1px solid rgba(157,0,196,0.2);">
                        <app-icon name="link" [size]="14" style="color:#9d00c4;"></app-icon>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-white truncate">{{ link.label }}</p>
                        <p class="text-xs text-muted truncate">{{ link.href }}</p>
                      </div>
                      <a [href]="link.href" target="_blank" rel="noopener"
                         class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 flex-shrink-0"
                         style="color:rgba(157,0,196,0.6);"
                         onmouseenter="this.style.background='rgba(157,0,196,0.15)'; this.style.color='#9d00c4';"
                         onmouseleave="this.style.background='transparent'; this.style.color='rgba(157,0,196,0.6)';">
                        <app-icon name="external-link" [size]="14"></app-icon>
                      </a>
                      @if (store.deleteMode()) {
                        <button class="delete-badge" (click)="store.deleteLink(card.id, link.id)">
                          <app-icon name="x" [size]="10" style="color:white;"></app-icon>
                        </button>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div class="flex flex-col items-center justify-center py-8 gap-2">
                  <app-icon name="link" [size]="32" style="color:rgba(255,255,255,0.1);"></app-icon>
                  <p class="text-xs text-muted">Chưa có link nào</p>
                </div>
              }
              @if (showAddLink()) {
                <div class="flex flex-col gap-2 pt-3" style="border-top: 1px solid rgba(157,0,196,0.08);">
                  <input class="input-glass px-3 py-2 text-sm w-full" placeholder="Nhãn (vd: Trailer, IMDB...)"
                         [(ngModel)]="newLinkLabel" (keyup.enter)="submitLink(card.id)" />
                  <input class="input-glass px-3 py-2 text-sm w-full" placeholder="URL (https://...)"
                         [(ngModel)]="newLinkHref" (keyup.enter)="submitLink(card.id)" />
                  <div class="flex gap-2">
                    <button (click)="submitLink(card.id)"
                            class="btn-primary flex-1 py-2 text-xs"
                            style="background: linear-gradient(135deg,#9d00c4,#ff2a5f);">Thêm Link</button>
                    <button (click)="showAddLink.set(false)" class="btn-ghost px-4 py-2 text-xs">Hủy</button>
                  </div>
                </div>
              } @else {
                <button (click)="showAddLink.set(true)"
                        class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all duration-300"
                        style="border: 1px dashed rgba(157,0,196,0.25); color: rgba(157,0,196,0.6);"
                        onmouseenter="this.style.borderColor='rgba(157,0,196,0.5)'; this.style.color='#9d00c4'; this.style.background='rgba(157,0,196,0.05)';"
                        onmouseleave="this.style.borderColor='rgba(157,0,196,0.25)'; this.style.color='rgba(157,0,196,0.6)'; this.style.background='transparent';">
                  <app-icon name="plus" [size]="14"></app-icon> Thêm Link Mới
                </button>
              }
            </div>
          }
        </div>
      }
    }
  `,
})
export class MediaPanelComponent {
  store = inject(StoreService);
  showAddImage = signal(false);
  showAddLink = signal(false);
  imageMode = signal<'file' | 'url'>('file');
  selectedFile = signal<File | null>(null);

  newImageUrl = ''; newImageCaption = '';
  newLinkLabel = ''; newLinkHref = '';

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedFile.set(input.files[0]);
    }
  }

  cancelAddImage() {
    this.showAddImage.set(false);
    this.selectedFile.set(null);
    this.newImageUrl = '';
    this.newImageCaption = '';
  }

  submitImage(cardId: string) {
    if (this.imageMode() === 'file') {
      const file = this.selectedFile();
      if (!file) return;
      this.store.uploadImage(cardId, file, this.newImageCaption || undefined);
    } else {
      if (!this.newImageUrl.trim()) return;
      this.store.addImage(cardId, this.newImageUrl, this.newImageCaption || undefined);
    }
    this.cancelAddImage();
  }

  submitLink(cardId: string) {
    if (!this.newLinkLabel.trim() || !this.newLinkHref.trim()) return;
    this.store.addLink(cardId, this.newLinkLabel, this.newLinkHref);
    this.newLinkLabel = ''; this.newLinkHref = ''; this.showAddLink.set(false);
  }

  openLightbox(images: any[], index: number) { this.store.openLightbox(images, index); }
  onImgError(e: Event) { (e.target as HTMLImageElement).style.display = 'none'; }
}

