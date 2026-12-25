import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { Card, MediaImage } from '../../models/media.models';

@Component({
  selector: 'app-media-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    @if (store.activeMedia(); as am) {
      <!-- ═══════════════ ACTOR MEDIA PANEL (Images + Linked Films -> click opens link + shows film notes below) ═══════════════ -->
      @if (am.targetType === 'actor' && store.activePanelActor(); as actor) {
        <div class="glass-card overflow-hidden" style="border-color: rgba(255,42,95,0.18);">
          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4"
               style="border-bottom: 1px solid rgba(255,42,95,0.08);">
            <div class="flex items-center gap-3 flex-wrap">
              <h3 class="font-display font-semibold text-sm text-white">{{ actor.name }}</h3>
              <div class="flex items-center gap-1 p-0.5 rounded-lg"
                   style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06);">
                <button (click)="store.openActorPanel(actor.id, 'images')"
                        class="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 cursor-pointer"
                        [style]="am.panel==='images' ? 'background:rgba(255,42,95,0.2);color:#ff2a5f;' : 'color:rgba(255,255,255,0.35);'">
                  <app-icon name="image" [size]="12"></app-icon> Ảnh ({{ actor.images.length }})
                </button>
                <button (click)="store.openActorPanel(actor.id, 'links')"
                        class="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 cursor-pointer"
                        [style]="am.panel==='links' ? 'background:rgba(157,0,196,0.2);color:#c084fc;' : 'color:rgba(255,255,255,0.35);'">
                  <app-icon name="link" [size]="12"></app-icon> Link Phim ({{ store.activePanelActorCards().length }})
                </button>
              </div>
            </div>
            <button (click)="store.closePanel()"
                    class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer"
                    style="color:rgba(255,255,255,0.3);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.1)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,255,255,0.3)';">
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>

          <!-- Actor Images Gallery -->
          @if (am.panel === 'images') {
            <div class="p-5 space-y-4">
              @if (actor.images.length > 0) {
                <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
                  @for (img of actor.images; track img.id; let i = $index) {
                    <div class="relative group aspect-square rounded-xl overflow-hidden"
                         style="background: rgba(255,255,255,0.04);">
                      <img [src]="img.url" [alt]="img.caption || actor.name"
                           class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                           (click)="openLightbox(actor.images, i)" (error)="onImgError($event)" />
                      <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer"
                           style="background: rgba(0,0,0,0.4);" (click)="openLightbox(actor.images, i)">
                        <app-icon name="zoom-in" [size]="20" style="color:white;"></app-icon>
                      </div>
                      @if (store.deleteMode()) {
                        <button (click)="store.toggleDeleteSelection('actorImage', img.id, $event)"
                                title="Chọn để xóa ảnh"
                                class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center z-20 cursor-pointer text-xs font-bold transition-all"
                                [style]="store.isSelectedForDelete('actorImage', img.id)
                                  ? 'background:#ff2a5f; border:2px solid white; color:white;'
                                  : 'background:rgba(15,15,15,0.85); border:2px solid rgba(255,42,95,0.8); color:transparent;'">
                          ✓
                        </button>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div class="flex flex-col items-center justify-center py-8 gap-2">
                  <app-icon name="image" [size]="32" style="color:rgba(255,255,255,0.1);"></app-icon>
                  <p class="text-xs text-muted">Chưa có ảnh nào của {{ actor.name }}</p>
                </div>
              }

              @if (showAddImage()) {
                <div class="flex flex-col gap-3 p-3.5 rounded-xl"
                     style="background:rgba(255,42,95,0.04); border: 1px solid rgba(255,42,95,0.18);"
                     (paste)="onActorGalleryPaste($event)">
                  <input type="file" #fileInput accept="image/*" class="hidden" (change)="onFileSelected($event)" />
                  <div tabindex="0"
                       (click)="fileInput.click()"
                       class="flex flex-col items-center justify-center py-4 px-3 rounded-xl cursor-pointer transition-all duration-200 text-center"
                       style="border: 1.5px dashed rgba(255,42,95,0.35); background: rgba(0,0,0,0.25);">
                    @if (actorImagePreviewUrl()) {
                      <img [src]="actorImagePreviewUrl()" class="w-28 h-28 rounded-xl object-cover mb-1.5" />
                      <p class="text-[11px] text-white">{{ selectedFile()?.name || 'Ảnh đã dán từ clipboard' }}</p>
                    } @else {
                      <app-icon name="upload" [size]="20" style="color: #ff2a5f;" class="mb-1"></app-icon>
                      <p class="text-xs font-medium text-white">Chọn ảnh từ thiết bị hoặc nhấn Ctrl+V để dán</p>
                      <p class="text-[11px] text-muted mt-0.5">Hỗ trợ JPG, PNG, WEBP, GIF, SVG...</p>
                    }
                  </div>

                  <input class="input-glass px-3 py-2 text-xs w-full" placeholder="Hoặc dán URL ảnh (https://...)"
                         [(ngModel)]="newImageUrl" (keyup.enter)="submitActorImage(actor.id)" />

                  <input class="input-glass px-3 py-2 text-xs w-full" placeholder="Chú thích ảnh (tuỳ chọn)"
                         [(ngModel)]="newImageCaption" (keyup.enter)="submitActorImage(actor.id)" />

                  <div class="flex gap-2 pt-1">
                    <button (click)="submitActorImage(actor.id)" class="btn-primary flex-1 py-2 text-xs font-semibold">
                      Lưu Ảnh
                    </button>
                    <button (click)="cancelAddImage()" class="btn-ghost px-4 py-2 text-xs">Hủy</button>
                  </div>
                </div>
              } @else {
                <button (click)="showAddImage.set(true)"
                        class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                        style="border: 1px dashed rgba(255,42,95,0.25); color: rgba(255,42,95,0.7);">
                  <app-icon name="plus" [size]="14"></app-icon> Thêm Ảnh Diễn Viên
                </button>
              }
            </div>
          }

          <!-- Actor Linked Films: click film -> opens its link in new tab + shows its notes right below -->
          @if (am.panel === 'links') {
            <div class="p-5 space-y-5">
              @if (store.activePanelActorCards().length > 0) {
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  @for (card of store.activePanelActorCards(); track card.id) {
                    <div (click)="onActorFilmClick(card)"
                         class="glass-card-hover relative flex flex-col p-4 gap-3 group cursor-pointer"
                         [style]="selectedActorFilm()?.id === card.id ? 'border-color:rgba(255,42,95,0.45); box-shadow:0 0 16px rgba(255,42,95,0.18);' : ''">
                      <div class="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                           style="background: linear-gradient(90deg, #ff2a5f, transparent);"></div>

                      <div class="relative w-full h-32 rounded-xl overflow-hidden flex items-center justify-center"
                           style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                        @if (card.images[0]; as poster) {
                          <img [src]="poster.url" [alt]="card.title"
                               title="Nhấn đúp để phóng to ảnh"
                               (dblclick)="openLightbox([poster], 0); $event.stopPropagation()"
                               class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                               (error)="onImgError($event)" />
                        } @else {
                          <div class="flex flex-col items-center justify-center gap-1 text-center px-3"
                               style="color:rgba(255,255,255,0.22);">
                            <app-icon name="image" [size]="22"></app-icon>
                            <span class="text-[11px]">Chưa có ảnh bìa</span>
                          </div>
                        }
                      </div>

                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <h4 class="font-display font-semibold text-sm leading-tight text-white truncate">{{ card.title }}</h4>
                          <div class="flex items-center gap-2 mt-1 flex-wrap">
                            <span class="text-[11px] text-muted">{{ card.moments.length }} ghi chú</span>
                            @if (card.categoryName) {
                              <span class="text-[11px] px-2 py-0.5 rounded-full"
                                    style="background:rgba(255,42,95,0.1); color:rgba(255,42,95,0.8);">
                                {{ card.categoryName }}
                              </span>
                            }
                          </div>
                        </div>
                        @if (card.links[0]) {
                          <span title="Có link phim — bấm thẻ để mở tab mới" style="color:#ff6b8f;">
                            <app-icon name="external-link" [size]="14"></app-icon>
                          </span>
                        }
                      </div>

                      <div class="mt-auto pt-1">
                        @if (card.links[0]; as filmLink) {
                          <a [href]="filmLink.href" target="_blank" rel="noopener"
                             (click)="$event.stopPropagation()"
                             class="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
                             style="background: rgba(255,42,95,0.12); border: 1px solid rgba(255,42,95,0.28); color: #ff6b8f;"
                             onmouseenter="this.style.background='linear-gradient(135deg,#ff2a5f,#9d00c4)'; this.style.color='white';"
                             onmouseleave="this.style.background='rgba(255,42,95,0.12)'; this.style.color='#ff6b8f';">
                            <app-icon name="external-link" [size]="13"></app-icon>
                            Mở Link Phim
                          </a>
                        } @else {
                          <div class="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium"
                               style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.3);">
                            Chưa có link
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>

                <!-- Selected Film's Timestamped Notes (only opens when clicked!) -->
                @if (selectedActorFilm(); as film) {
                  <div id="actor-film-notes-anchor" class="pt-4 space-y-3 scroll-mt-24" style="border-top:1px solid rgba(255,255,255,0.08);">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style="color:rgba(255,107,143,0.9);">
                        <app-icon name="image" [size]="13"></app-icon>
                        <span>Ghi chú phim: {{ film.title }} ({{ film.moments.length }})</span>
                      </div>
                      <button (click)="selectedActorFilmId.set(null)"
                              title="Đóng ghi chú"
                              class="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-white cursor-pointer">
                        <app-icon name="x" [size]="13"></app-icon>
                      </button>
                    </div>

                    <ng-container *ngTemplateOutlet="momentsBlock; context: { $implicit: film }"></ng-container>
                  </div>
                }
              } @else {
                <div class="flex flex-col items-center justify-center py-8 gap-2">
                  <app-icon name="film" [size]="32" style="color:rgba(255,255,255,0.1);"></app-icon>
                  <p class="text-xs text-muted">{{ actor.name }} chưa được gắn vào bộ phim nào</p>
                </div>
              }
            </div>
          }
        </div>
      }

      <!-- ═══════════════ FILM NOTES & TIMESTAMPED MOMENTS PANEL (NO links repeated!) ═══════════════ -->
      @if (am.targetType === 'card' && store.activePanelCard(); as card) {
        <div class="glass-card overflow-hidden" style="border-color: rgba(157,0,196,0.2);">
          <div class="flex items-center justify-between px-5 py-4"
               style="border-bottom: 1px solid rgba(157,0,196,0.12);">
            <div class="flex items-center gap-2.5 flex-wrap">
              <app-icon name="film" [size]="15" style="color:#ff2a5f;"></app-icon>
              <h3 class="font-display font-semibold text-sm text-white">Ghi chú phim: {{ card.title }}</h3>
              <span class="text-xs text-muted">· {{ card.moments.length }} khoảnh khắc</span>
            </div>
            <button (click)="store.closePanel()"
                    class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer"
                    style="color:rgba(255,255,255,0.3);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.1)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,255,255,0.3)';">
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>

          <div class="p-5 space-y-5">
            <!-- Single Film Link bar in Film Detail -->
            <div class="space-y-2">
              @if (editingFilmLink()) {
                <div class="flex items-center gap-2">
                  <input class="input-glass px-3 py-2 text-xs flex-1"
                         placeholder="Dán link phim (https://...)"
                         [(ngModel)]="filmLinkInput"
                         (keyup.enter)="saveFilmLink(card.id)" />
                  <button (click)="saveFilmLink(card.id)" class="btn-primary px-4 py-2 text-xs font-semibold">Lưu</button>
                  <button (click)="editingFilmLink.set(false)" class="btn-ghost px-3 py-2 text-xs">Hủy</button>
                </div>
              } @else if (card.links[0]; as filmLink) {
                <div class="flex items-center gap-3 px-4 py-2.5 rounded-xl group"
                     style="background:rgba(157,0,196,0.08); border:1px solid rgba(157,0,196,0.22);">
                  <app-icon name="link" [size]="14" style="color:#c084fc; flex-shrink:0;"></app-icon>
                  <a [href]="filmLink.href" target="_blank" rel="noopener"
                     class="text-xs text-white/90 hover:text-white truncate flex-1 underline-offset-2 hover:underline">
                    {{ filmLink.href }}
                  </a>
                  @if (!store.deleteMode()) {
                    <button (click)="startEditFilmLink(filmLink.href)"
                            title="Sửa link phim"
                            class="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white cursor-pointer">
                      <app-icon name="edit" [size]="13"></app-icon>
                    </button>
                  }
                  <a [href]="filmLink.href" target="_blank" rel="noopener"
                     title="Mở link phim"
                     class="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                     style="color:#ff6b8f;">
                    <app-icon name="external-link" [size]="14"></app-icon>
                  </a>
                  @if (store.deleteMode()) {
                    <button (click)="store.toggleDeleteSelection('link', filmLink.id, $event)"
                            title="Chọn để xóa link"
                            class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer text-xs font-bold transition-all"
                            [style]="store.isSelectedForDelete('link', filmLink.id)
                              ? 'background:#ff2a5f; border:2px solid white; color:white;'
                              : 'background:rgba(15,15,15,0.85); border:2px solid rgba(255,42,95,0.8); color:transparent;'">
                      ✓
                    </button>
                  }
                </div>
              } @else {
                <button (click)="startEditFilmLink('')"
                        class="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer"
                        style="border: 1px dashed rgba(157,0,196,0.3); color: rgba(192,132,252,0.85);">
                  <app-icon name="plus" [size]="13"></app-icon> Thêm Link Phim
                </button>
              }
            </div>

            <div class="h-px" style="background:rgba(255,255,255,0.07);"></div>

            <ng-container *ngTemplateOutlet="momentsBlock; context: { $implicit: card }"></ng-container>
          </div>
        </div>
      }
    }

    <!-- Reusable Timestamped Moments Template -->
    <ng-template #momentsBlock let-card>
      @if (card.moments.length > 0) {
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          @for (m of card.moments; track m.id) {
            <div class="relative rounded-xl overflow-hidden flex flex-col"
                 style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08);">
              @if (store.deleteMode()) {
                <button (click)="store.toggleDeleteSelection('moment', m.id, $event)"
                        title="Chọn để xóa ghi chú"
                        class="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center z-20 cursor-pointer text-xs font-bold transition-all"
                        [style]="store.isSelectedForDelete('moment', m.id)
                          ? 'background:#ff2a5f; border:2px solid white; color:white;'
                          : 'background:rgba(15,15,15,0.85); border:2px solid rgba(255,42,95,0.8); color:transparent;'">
                  ✓
                </button>
              }

              @if (m.imageUrl) {
                <div class="relative w-full h-32 overflow-hidden cursor-pointer group/m"
                     style="background:rgba(0,0,0,0.4);"
                     (dblclick)="openLightbox([{ id: m.id, url: m.imageUrl, caption: m.timestampLabel + (m.note ? ' — ' + m.note : '') }], 0)">
                  <img [src]="m.imageUrl" [alt]="m.timestampLabel || 'Scene'"
                       title="Nhấn đúp để phóng to"
                       class="w-full h-full object-cover transition-transform duration-300 group-hover/m:scale-105"
                       (error)="onImgError($event)" />
                  @if (m.timestampLabel) {
                    <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-white"
                          style="background:rgba(0,0,0,0.82); border:1px solid rgba(255,255,255,0.18); backdrop-filter:blur(4px);">
                      {{ m.timestampLabel }}
                    </span>
                  }
                </div>
              } @else if (m.timestampLabel) {
                <div class="px-3 pt-3 flex justify-end">
                  <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-white"
                        style="background:rgba(255,42,95,0.2); border:1px solid rgba(255,42,95,0.35);">
                    {{ m.timestampLabel }}
                  </span>
                </div>
              }

              @if (m.note) {
                <div class="px-3 py-2 text-xs text-white/80 leading-relaxed">{{ m.note }}</div>
              }
            </div>
          }
        </div>
      } @else {
        <p class="text-xs text-muted py-1">Chưa có ghi chú khung giờ nào. Bấm bên dưới để paste ảnh (Ctrl+V) hoặc upload kèm mốc thời gian!</p>
      }

      @if (showAddMoment()) {
        <div class="flex flex-col gap-3 p-4 rounded-xl mt-3"
             style="background:rgba(255,42,95,0.04); border:1px solid rgba(255,42,95,0.18);"
             (paste)="onMomentPaste($event)">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input class="input-glass px-3 py-2 text-xs w-full font-mono"
                   placeholder="Khung giờ (vd: 00:25:10, 1:12:05)"
                   [(ngModel)]="momentTime" />
            <input class="input-glass px-3 py-2 text-xs w-full"
                   placeholder="Ghi chú khúc này (tùy chọn)"
                   [(ngModel)]="momentNote" />
          </div>

          <div class="flex flex-col gap-2">
            <input type="file" #momentFileInput accept="image/*" class="hidden" (change)="onMomentFileSelected($event)" />
            <div tabindex="0"
                 (click)="momentFileInput.click()"
                 class="flex flex-col items-center justify-center py-4 px-3 rounded-xl cursor-pointer text-center transition-all"
                 style="border:1.5px dashed rgba(255,42,95,0.35); background:rgba(0,0,0,0.25);">
              @if (momentPreviewUrl()) {
                <div class="relative w-44 h-24 rounded-lg overflow-hidden mb-1.5">
                  <img [src]="momentPreviewUrl()" class="w-full h-full object-cover" />
                  @if (momentTime) {
                    <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-white"
                          style="background:rgba(0,0,0,0.82);">{{ momentTime }}</span>
                  }
                </div>
                <p class="text-[11px] text-white">{{ momentFile()?.name || 'Ảnh đã dán từ clipboard' }}</p>
              } @else {
                <app-icon name="upload" [size]="20" style="color:#ff2a5f;" class="mb-1"></app-icon>
                <p class="text-xs font-medium text-white">Bấm để chọn ảnh hoặc nhấn Ctrl+V để dán ảnh chụp màn hình</p>
              }
            </div>

            <input class="input-glass px-3 py-2 text-xs w-full"
                   placeholder="Hoặc dán URL ảnh (https://...)"
                   [(ngModel)]="momentImageUrl" />
          </div>

          <div class="flex gap-2">
            <button (click)="submitMoment(card.id)" class="btn-primary flex-1 py-2 text-xs font-semibold">
              Lưu Khoảnh Khắc
            </button>
            <button (click)="cancelAddMoment()" class="btn-ghost px-4 py-2 text-xs">Hủy</button>
          </div>
        </div>
      } @else {
        <button (click)="showAddMoment.set(true)"
                class="w-full flex items-center justify-center gap-2 py-2 mt-3 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                style="border: 1px dashed rgba(255,42,95,0.3); color: rgba(255,107,143,0.9);">
          <app-icon name="plus" [size]="14"></app-icon> Thêm Ghi Chú / Paste Ảnh Theo Khung Giờ
        </button>
      }
    </ng-template>
  `,
})
export class MediaPanelComponent {
  store = inject(StoreService);
  showAddImage = signal(false);
  showAddMoment = signal(false);
  editingFilmLink = signal(false);
  filmLinkInput = '';
  imageMode = signal<'file' | 'url'>('file');
  selectedFile = signal<File | null>(null);
  actorImagePreviewUrl = signal<string | null>(null);

  selectedActorFilmId = signal<string | null>(null);
  selectedActorFilm = computed(() => {
    const id = this.selectedActorFilmId();
    if (!id) return null;
    return this.store.activePanelActorCards().find((c) => c.id === id) ?? null;
  });

  newImageUrl = '';
  newImageCaption = '';

  momentTime = '';
  momentNote = '';
  momentImageUrl = '';
  momentFile = signal<File | null>(null);
  momentPreviewUrl = signal<string | null>(null);

  startEditFilmLink(currentHref: string) {
    this.filmLinkInput = currentHref;
    this.editingFilmLink.set(true);
  }

  saveFilmLink(cardId: string) {
    this.store.setCardSingleLink(cardId, this.filmLinkInput);
    this.editingFilmLink.set(false);
  }

  onActorFilmClick(card: Card) {
    if (this.selectedActorFilmId() === card.id) {
      this.selectedActorFilmId.set(null);
    } else {
      this.openActorFilmNotes(card.id);
    }
  }

  toggleActorFilmNotes(cardId: string, e: Event) {
    e.stopPropagation();
    if (this.selectedActorFilmId() === cardId) {
      this.selectedActorFilmId.set(null);
    } else {
      this.openActorFilmNotes(cardId);
    }
  }

  private openActorFilmNotes(cardId: string) {
    this.selectedActorFilmId.set(cardId);
    setTimeout(() => {
      document.getElementById('actor-film-notes-anchor')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 50);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setActorGalleryFile(input.files[0]);
    }
  }

  onActorGalleryPaste(event: ClipboardEvent) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          event.preventDefault();
          const ext = items[i].type.split('/')[1] || 'png';
          this.setActorGalleryFile(
            new File([blob], `pasted_${Date.now()}.${ext}`, { type: items[i].type })
          );
        }
        break;
      }
    }
  }

  private setActorGalleryFile(file: File) {
    const prev = this.actorImagePreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.selectedFile.set(file);
    this.actorImagePreviewUrl.set(URL.createObjectURL(file));
  }

  cancelAddImage() {
    const prev = this.actorImagePreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.actorImagePreviewUrl.set(null);
    this.showAddImage.set(false);
    this.selectedFile.set(null);
    this.newImageUrl = '';
    this.newImageCaption = '';
  }

  submitActorImage(actorId: string) {
    const file = this.selectedFile();
    if (file) {
      this.store.uploadActorImage(actorId, file, this.newImageCaption || undefined);
    } else if (this.newImageUrl.trim()) {
      this.store.addActorImage(actorId, this.newImageUrl, this.newImageCaption || undefined);
    } else {
      return;
    }
    this.cancelAddImage();
  }

  onMomentFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setMomentFile(input.files[0]);
    }
  }

  onMomentPaste(event: ClipboardEvent) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          event.preventDefault();
          const ext = item.type.split('/')[1] || 'png';
          const file = new File([blob], `pasted_${Date.now()}.${ext}`, { type: item.type });
          this.setMomentFile(file);
        }
        break;
      }
    }
  }

  private setMomentFile(file: File) {
    const prev = this.momentPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.momentFile.set(file);
    this.momentPreviewUrl.set(URL.createObjectURL(file));
  }

  cancelAddMoment() {
    const prev = this.momentPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.momentPreviewUrl.set(null);
    this.momentFile.set(null);
    this.momentTime = '';
    this.momentNote = '';
    this.momentImageUrl = '';
    this.showAddMoment.set(false);
  }

  submitMoment(cardId: string) {
    if (
      !this.momentTime.trim() &&
      !this.momentNote.trim() &&
      !this.momentImageUrl.trim() &&
      !this.momentFile()
    ) {
      return;
    }
    this.store.addCardMoment(cardId, {
      timestampLabel: this.momentTime,
      imageUrl: this.momentImageUrl || null,
      file: this.momentFile(),
      note: this.momentNote || null,
    });
    this.cancelAddMoment();
  }

  openLightbox(images: MediaImage[], index: number) {
    this.store.openLightbox(images, index);
  }

  onImgError(e: Event) {
    (e.target as HTMLImageElement).style.display = 'none';
  }
}
