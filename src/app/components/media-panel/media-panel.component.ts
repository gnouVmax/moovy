import { Component, inject, signal, computed, effect, untracked, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { Card, FilmMoment, MediaImage } from '../../models/media.models';

@Component({
  selector: 'app-media-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    @if (store.activeMedia(); as am) {
      <div class="drawer-backdrop" (click)="store.closePanel()">
        <div class="drawer-panel" (click)="$event.stopPropagation()">

          <!-- ═══════════════ ACTOR DRAWER (Profile Hero Header + Film / Image Tabs) ═══════════════ -->
          @if (am.targetType === 'actor' && store.activePanelActor(); as actor) {
            <!-- Sticky Profile Header: Large Avatar + Name on top, Tab Switcher below -->
            <div class="flex flex-col flex-shrink-0"
                 style="border-bottom: 1px solid rgba(255,42,95,0.14); background:rgba(18,12,20,0.95);">
              <!-- Top Actions + Hero Profile -->
              <div class="relative px-5 pt-5 pb-4 flex flex-col items-center text-center gap-3">
                <div class="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                  @if (!store.deleteMode()) {
                    <button (click)="store.openModal({ type: 'edit-actor', title: 'Chỉnh Sửa Diễn Viên', actor })"
                            title="Chỉnh sửa diễn viên"
                            class="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer text-white/45 hover:bg-white/10 hover:text-white">
                      <app-icon name="edit" [size]="14"></app-icon>
                    </button>
                  }
                  <button (click)="store.closePanel()"
                          title="Đóng (Esc)"
                          class="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer text-white/45 hover:bg-[#ff2a5f]/15 hover:text-[#ff2a5f]">
                    <app-icon name="x" [size]="16"></app-icon>
                  </button>
                </div>

                @if (actor.avatarUrl) {
                  <div class="relative group w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden cursor-pointer flex-shrink-0"
                       style="border:2px solid rgba(255,42,95,0.4); box-shadow:0 0 30px rgba(255,42,95,0.2);"
                       (click)="openLightbox([{ id: actor.id, url: actor.avatarUrl, caption: actor.name }], 0)">
                    <img [src]="actor.avatarUrl" [alt]="actor.name"
                         class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                         (error)="onImgError($event)" />
                    <div class="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <app-icon name="zoom-in" [size]="20" style="color:white;"></app-icon>
                    </div>
                  </div>
                } @else {
                  <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl flex items-center justify-center text-3xl font-display font-bold text-white flex-shrink-0"
                       style="background:linear-gradient(135deg,#ff2a5f,#9d00c4); box-shadow:0 0 30px rgba(255,42,95,0.22);">
                    {{ actor.name.charAt(0).toUpperCase() }}
                  </div>
                }

                <div class="space-y-1.5 max-w-md px-4">
                  <h3 class="font-display font-bold text-xl text-white leading-tight">{{ actor.name }}</h3>
                  @if (actor.note) {
                    <p class="text-xs text-muted leading-relaxed">{{ actor.note }}</p>
                  }
                  @if (actor.tags.length > 0) {
                    <div class="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                      @for (tag of actor.tags; track tag.id) {
                        <span class="px-2.5 py-0.5 rounded-full text-[11px]"
                              style="background:rgba(157,0,196,0.16); border:1px solid rgba(157,0,196,0.32); color:#d8b4fe;">
                          {{ tag.name }}
                        </span>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Below Profile: Phim | Ảnh Tab Switcher -->
              <div class="px-5 pb-3.5">
                <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl"
                     style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07);">
                  <button (click)="switchActorTab(actor.id, 'links')"
                          class="flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer"
                          [style]="am.panel === 'links'
                            ? 'background:linear-gradient(135deg,#9d00c4,#ff2a5f); color:white; box-shadow:0 0 14px rgba(157,0,196,0.3);'
                            : 'color:rgba(255,255,255,0.45);'">
                    <app-icon name="film" [size]="13"></app-icon>
                    Phim ({{ store.activePanelActorCards().length }})
                  </button>
                  <button (click)="switchActorTab(actor.id, 'images')"
                          class="flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer"
                          [style]="am.panel === 'images'
                            ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white; box-shadow:0 0 14px rgba(255,42,95,0.3);'
                            : 'color:rgba(255,255,255,0.45);'">
                    <app-icon name="image" [size]="13"></app-icon>
                    Ảnh ({{ actor.images.length }})
                  </button>
                </div>
              </div>
            </div>

            <!-- Scrollable Body -->
            <div class="flex-1 overflow-y-auto p-5">
              <!-- Actor Images Gallery -->
              @if (am.panel === 'images') {
                <div class="space-y-4">
                  @if (actor.images.length > 0) {
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                    <div class="flex flex-col items-center justify-center py-10 gap-2">
                      <app-icon name="image" [size]="32" style="color:rgba(255,255,255,0.12);"></app-icon>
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
                            class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer hover:bg-[#ff2a5f]/10"
                            style="border: 1px dashed rgba(255,42,95,0.25); color: rgba(255,42,95,0.8);">
                      <app-icon name="plus" [size]="14"></app-icon> Thêm Ảnh Diễn Viên
                    </button>
                  }
                </div>
              }

              <!-- Actor Linked Films -->
              @if (am.panel === 'links') {
                <div class="space-y-5">
                  @if (store.activePanelActorCards().length > 0) {
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      @for (card of store.activePanelActorCards(); track card.id) {
                        <div (click)="onActorFilmClick(card)"
                             [title]="card.links[0] ? 'Bấm thẻ để mở link phim' : 'Chưa có link — bấm Ghi chú để xem'"
                             class="glass-card-hover relative flex flex-col p-3.5 gap-2.5 group cursor-pointer"
                             [style]="selectedActorFilm()?.id === card.id ? 'border-color:rgba(255,42,95,0.5); box-shadow:0 0 16px rgba(255,42,95,0.2);' : ''">
                          <div class="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                               style="background: linear-gradient(90deg, #ff2a5f, transparent);"></div>

                          <div class="relative w-full h-28 rounded-xl overflow-hidden flex items-center justify-center"
                               style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                            @if (card.images[0]; as poster) {
                              <img [src]="poster.url" [alt]="card.title"
                                   class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                   (error)="onImgError($event)" />
                              <button type="button"
                                      (click)="openLightbox([poster], 0); $event.stopPropagation()"
                                      title="Phóng to ảnh bìa"
                                      class="absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center bg-black/60 text-white/80 opacity-0 group-hover:opacity-100 hover:bg-[#ff2a5f] hover:text-white transition-all cursor-pointer">
                                <app-icon name="zoom-in" [size]="13"></app-icon>
                              </button>
                            } @else {
                              <div class="flex flex-col items-center justify-center gap-1 text-center px-3"
                                   style="color:rgba(255,255,255,0.22);">
                                <app-icon name="image" [size]="20"></app-icon>
                                <span class="text-[11px]">Chưa có ảnh bìa</span>
                              </div>
                            }
                          </div>

                          <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                              <div class="flex items-center gap-1.5 min-w-0">
                                <h4 class="font-display font-semibold text-sm leading-tight text-white truncate">{{ card.title }}</h4>
                                @if (card.links[0]) {
                                  <app-icon name="external-link" [size]="11" style="color:#ff6b8f; flex-shrink:0;"></app-icon>
                                }
                              </div>
                              <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span class="text-[11px] text-muted">{{ card.moments.length }} ghi chú</span>
                                @for (cat of card.categories; track cat.id) {
                                  <span class="text-[11px] px-2 py-0.5 rounded-full"
                                        style="background:rgba(255,42,95,0.1); color:rgba(255,42,95,0.85);">
                                    {{ cat.name }}
                                  </span>
                                }
                              </div>
                            </div>
                          </div>

                          <div class="flex gap-2 mt-auto pt-1">
                            <button type="button"
                                    (click)="toggleActorFilmNotes(card.id, $event)"
                                    class="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
                                    [style]="selectedActorFilm()?.id === card.id
                                      ? 'background:linear-gradient(135deg,#9d00c4,#ff2a5f); color:white;'
                                      : 'background:rgba(157,0,196,0.1); border:1px solid rgba(157,0,196,0.25); color:#d8b4fe;'">
                              <app-icon name="image" [size]="12"></app-icon>
                              Ghi chú ({{ card.moments.length }})
                            </button>
                          </div>
                        </div>
                      }
                    </div>

                    <!-- Selected Film's Timestamped Notes -->
                    @if (selectedActorFilm(); as film) {
                      <div id="actor-film-notes-anchor" class="pt-4 space-y-3" style="border-top:1px solid rgba(255,255,255,0.08);">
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
                    <div class="flex flex-col items-center justify-center py-10 gap-2">
                      <app-icon name="film" [size]="32" style="color:rgba(255,255,255,0.12);"></app-icon>
                      <p class="text-xs text-muted">{{ actor.name }} chưa được gắn vào bộ phim nào</p>
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- ═══════════════ FILM DRAWER (Link + Timestamped Moments) ═══════════════ -->
          @if (am.targetType === 'card' && store.activePanelCard(); as card) {
            <!-- Sticky Header -->
            <div class="flex items-center justify-between px-5 py-4 flex-shrink-0"
                 style="border-bottom: 1px solid rgba(157,0,196,0.16); background:rgba(18,12,20,0.9);">
              <div class="flex items-center gap-2.5 min-w-0">
                <app-icon name="film" [size]="16" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
                <div class="min-w-0">
                  <h3 class="font-display font-semibold text-base text-white truncate">{{ card.title }}</h3>
                  <p class="text-[11px] text-muted truncate">
                    {{ formatCardCategories(card) }} · {{ card.moments.length }} khoảnh khắc
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">
                @if (!store.deleteMode()) {
                  <button (click)="store.openModal({ type: 'edit-card', title: 'Chỉnh Sửa Phim', card })"
                          title="Chỉnh sửa phim"
                          class="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer text-white/45 hover:bg-white/10 hover:text-white">
                    <app-icon name="edit" [size]="14"></app-icon>
                  </button>
                }
                <button (click)="store.closePanel()"
                        title="Đóng (Esc)"
                        class="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer text-white/40 hover:bg-[#ff2a5f]/15 hover:text-[#ff2a5f]">
                  <app-icon name="x" [size]="16"></app-icon>
                </button>
              </div>
            </div>

            <!-- Scrollable Body -->
            <div class="flex-1 overflow-y-auto p-5 space-y-5">
              <!-- Single Film Link bar -->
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
                    <a [href]="store.normalizeUrl(filmLink.href)" target="_blank" rel="noopener"
                       class="text-xs text-white/90 hover:text-white truncate flex-1 underline-offset-2 hover:underline">
                      {{ filmLink.href }}
                    </a>
                    @if (!store.deleteMode()) {
                      <button (click)="startEditFilmLink(filmLink.href)"
                              title="Sửa link phim"
                              class="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-colors cursor-pointer">
                        <app-icon name="edit" [size]="13"></app-icon>
                      </button>
                    }
                    <a [href]="store.normalizeUrl(filmLink.href)" target="_blank" rel="noopener"
                       title="Mở link phim"
                       class="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-[#ff6b8f] hover:bg-[#ff2a5f]/15 transition-colors">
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
                          class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer hover:bg-[#9d00c4]/10"
                          style="border: 1px dashed rgba(157,0,196,0.3); color: rgba(192,132,252,0.85);">
                    <app-icon name="plus" [size]="13"></app-icon> Thêm Link Phim
                  </button>
                }
              </div>

              <div class="h-px" style="background:rgba(255,255,255,0.07);"></div>

              <ng-container *ngTemplateOutlet="momentsBlock; context: { $implicit: card }"></ng-container>
            </div>
          }
        </div>
      </div>
    }

    <!-- Reusable Timestamped Moments Template (with inline Edit + single-click Lightbox) -->
    <ng-template #momentsBlock let-card>
      @if (card.moments.length > 0) {
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          @for (m of card.moments; track m.id) {
            @if (editingMomentId() === m.id) {
              <!-- Inline Edit Moment Form -->
              <div class="sm:col-span-2 flex flex-col gap-3 p-4 rounded-xl"
                   style="background:rgba(157,0,196,0.08); border:1px solid rgba(157,0,196,0.35);"
                   (paste)="onEditMomentPaste($event)">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-semibold text-white">Chỉnh sửa khoảnh khắc</span>
                  <button type="button" (click)="cancelEditMoment()"
                          class="text-xs text-muted hover:text-white cursor-pointer">Đóng</button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input class="input-glass px-3 py-2 text-xs w-full font-mono"
                         placeholder="Khung giờ (vd: 00:25:10)"
                         [(ngModel)]="editMomentTime" />
                  <input class="input-glass px-3 py-2 text-xs w-full"
                         placeholder="Ghi chú khúc này (tùy chọn)"
                         [(ngModel)]="editMomentNote" />
                </div>

                <div class="flex flex-col gap-2">
                  <div class="flex items-center justify-between text-[11px] text-muted">
                    <span>Ảnh khoảnh khắc (tải file, URL hoặc Ctrl+V)</span>
                    @if (editMomentPreviewUrl() || editMomentImageUrl) {
                      <button type="button" (click)="clearEditMomentImage()"
                              class="underline cursor-pointer text-[#ff6b8f]">Xóa ảnh</button>
                    }
                  </div>
                  <input type="file" #editMomentFileInput accept="image/*" class="hidden"
                         (change)="onEditMomentFileSelected($event)" />
                  <div tabindex="0"
                       (click)="editMomentFileInput.click()"
                       class="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all"
                       style="border:1.5px dashed rgba(157,0,196,0.4); background:rgba(0,0,0,0.25);">
                    @if (editMomentPreviewUrl() || editMomentImageUrl) {
                      <img [src]="editMomentPreviewUrl() || editMomentImageUrl"
                           class="w-20 h-14 rounded-lg object-cover flex-shrink-0" />
                      <div class="min-w-0 flex-1">
                        <p class="text-xs text-white truncate">{{ editMomentFile()?.name || 'Ảnh hiện tại' }}</p>
                        <p class="text-[10px] text-muted">Bấm đổi ảnh hoặc Ctrl+V dán ảnh mới</p>
                      </div>
                    } @else {
                      <app-icon name="upload" [size]="16" style="color:#c084fc; flex-shrink:0;"></app-icon>
                      <p class="text-xs text-white/80">Chọn ảnh từ thiết bị hoặc nhấn Ctrl+V để dán</p>
                    }
                  </div>
                  <input class="input-glass px-3 py-2 text-xs w-full"
                         placeholder="Hoặc dán URL ảnh (https://...)"
                         [(ngModel)]="editMomentImageUrl"
                         (ngModelChange)="editMomentCleared = false" />
                </div>

                <div class="flex gap-2">
                  <button (click)="saveEditMoment(card.id, m.id)"
                          class="btn-primary flex-1 py-2 text-xs font-semibold">
                    Lưu Thay Đổi
                  </button>
                  <button (click)="cancelEditMoment()" class="btn-ghost px-4 py-2 text-xs">Hủy</button>
                </div>
              </div>
            } @else {
              <!-- Normal Moment Card -->
              <div class="relative rounded-xl overflow-hidden flex flex-col group/mc"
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
                } @else {
                  <button (click)="startEditMoment(m, $event)"
                          title="Chỉnh sửa ghi chú"
                          class="absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center z-20 cursor-pointer bg-black/65 text-white/75 opacity-100 sm:opacity-0 sm:group-hover/mc:opacity-100 hover:bg-[#ff2a5f] hover:text-white transition-all">
                    <app-icon name="edit" [size]="12"></app-icon>
                  </button>
                }

                @if (m.imageUrl) {
                  <div class="relative w-full h-36 overflow-hidden cursor-pointer group/m"
                       style="background:rgba(0,0,0,0.4);"
                       (click)="openLightbox([{ id: m.id, url: m.imageUrl, caption: m.timestampLabel + (m.note ? ' — ' + m.note : '') }], 0)">
                    <img [src]="m.imageUrl" [alt]="m.timestampLabel || 'Scene'"
                         title="Bấm để phóng to"
                         class="w-full h-full object-cover transition-transform duration-300 group-hover/m:scale-105"
                         (error)="onImgError($event)" />
                    <div class="absolute inset-0 bg-black/35 opacity-0 group-hover/m:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <app-icon name="zoom-in" [size]="20" style="color:white;"></app-icon>
                    </div>
                    @if (m.timestampLabel) {
                      <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-white"
                            style="background:rgba(0,0,0,0.82); border:1px solid rgba(255,255,255,0.18); backdrop-filter:blur(4px);">
                        {{ m.timestampLabel }}
                      </span>
                    }
                  </div>
                } @else if (m.timestampLabel) {
                  <div class="px-3 pt-3 pr-10 flex justify-start">
                    <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-white"
                          style="background:rgba(255,42,95,0.2); border:1px solid rgba(255,42,95,0.35);">
                      {{ m.timestampLabel }}
                    </span>
                  </div>
                }

                @if (m.note) {
                  <div class="px-3 py-2 text-xs text-white/85 leading-relaxed">{{ m.note }}</div>
                }
              </div>
            }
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
                class="w-full flex items-center justify-center gap-2 py-2.5 mt-3 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer hover:bg-[#ff2a5f]/10"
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

  // Add moment state
  momentTime = '';
  momentNote = '';
  momentImageUrl = '';
  momentFile = signal<File | null>(null);
  momentPreviewUrl = signal<string | null>(null);

  // Edit moment state
  editingMomentId = signal<string | null>(null);
  editMomentTime = '';
  editMomentNote = '';
  editMomentImageUrl = '';
  editMomentFile = signal<File | null>(null);
  editMomentPreviewUrl = signal<string | null>(null);
  editMomentCleared = false;

  private lastTargetKey = '';

  constructor() {
    effect(() => {
      const am = this.store.activeMedia();
      const key = am ? `${am.targetType}:${am.targetId}` : '';
      if (key !== this.lastTargetKey) {
        this.lastTargetKey = key;
        untracked(() => this.resetTransientForms());
      }
    });
  }

  private resetTransientForms() {
    this.editingFilmLink.set(false);
    this.filmLinkInput = '';
    this.selectedActorFilmId.set(null);
    this.cancelAddImage();
    this.cancelAddMoment();
    this.cancelEditMoment();
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (
      e.key === 'Escape' &&
      this.store.activeMedia() &&
      !this.store.lightboxOpen() &&
      !this.store.modal().type
    ) {
      this.store.closePanel();
    }
  }

  startEditFilmLink(currentHref: string) {
    this.filmLinkInput = currentHref;
    this.editingFilmLink.set(true);
  }

  switchActorTab(actorId: string, panel: 'images' | 'links') {
    this.store.activeMedia.set({ targetType: 'actor', targetId: actorId, panel });
  }

  saveFilmLink(cardId: string) {
    this.store.setCardSingleLink(cardId, this.filmLinkInput);
    this.editingFilmLink.set(false);
  }

  onActorFilmClick(card: Card) {
    const filmLink = card.links[0]?.href;
    if (filmLink) {
      window.open(this.store.normalizeUrl(filmLink), '_blank', 'noopener,noreferrer');
    } else if (this.selectedActorFilmId() === card.id) {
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
    this.cancelAddMoment();
    this.cancelEditMoment();
    this.selectedActorFilmId.set(cardId);
    setTimeout(() => {
      document.getElementById('actor-film-notes-anchor')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 50);
  }

  // ── Actor Gallery Image ─────────────────────────────────────────────────────
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setActorGalleryFile(input.files[0]);
    }
  }

  onActorGalleryPaste(event: ClipboardEvent) {
    const file = this.extractPastedImage(event);
    if (file) this.setActorGalleryFile(file);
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

  // ── Add Moment ──────────────────────────────────────────────────────────────
  onMomentFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setMomentFile(input.files[0]);
    }
  }

  onMomentPaste(event: ClipboardEvent) {
    const file = this.extractPastedImage(event);
    if (file) this.setMomentFile(file);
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

  // ── Edit Moment ─────────────────────────────────────────────────────────────
  startEditMoment(m: FilmMoment, e: Event) {
    e.stopPropagation();
    this.cancelEditMoment();
    this.editingMomentId.set(m.id);
    this.editMomentTime = m.timestampLabel ?? '';
    this.editMomentNote = m.note ?? '';
    this.editMomentImageUrl = m.imageUrl ?? '';
    this.editMomentCleared = false;
  }

  onEditMomentFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setEditMomentFile(input.files[0]);
    }
  }

  onEditMomentPaste(event: ClipboardEvent) {
    const file = this.extractPastedImage(event);
    if (file) this.setEditMomentFile(file);
  }

  private setEditMomentFile(file: File) {
    const prev = this.editMomentPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.editMomentFile.set(file);
    this.editMomentPreviewUrl.set(URL.createObjectURL(file));
    this.editMomentCleared = false;
  }

  clearEditMomentImage() {
    const prev = this.editMomentPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.editMomentPreviewUrl.set(null);
    this.editMomentFile.set(null);
    this.editMomentImageUrl = '';
    this.editMomentCleared = true;
  }

  cancelEditMoment() {
    const prev = this.editMomentPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.editMomentPreviewUrl.set(null);
    this.editMomentFile.set(null);
    this.editMomentTime = '';
    this.editMomentNote = '';
    this.editMomentImageUrl = '';
    this.editMomentCleared = false;
    this.editingMomentId.set(null);
  }

  saveEditMoment(cardId: string, momentId: string) {
    const hasContent =
      this.editMomentTime.trim() ||
      this.editMomentNote.trim() ||
      this.editMomentImageUrl.trim() ||
      this.editMomentFile();
    if (!hasContent) return;

    this.store.updateCardMoment(cardId, momentId, {
      timestampLabel: this.editMomentTime,
      note: this.editMomentNote || null,
      imageUrl: this.editMomentImageUrl || null,
      file: this.editMomentFile(),
      clearImage: this.editMomentCleared,
    });
    this.cancelEditMoment();
  }

  private extractPastedImage(event: ClipboardEvent): File | null {
    const items = event.clipboardData?.items;
    if (!items) return null;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          event.preventDefault();
          const ext = items[i].type.split('/')[1] || 'png';
          return new File([blob], `pasted_${Date.now()}.${ext}`, { type: items[i].type });
        }
      }
    }
    return null;
  }

  openLightbox(images: MediaImage[], index: number) {
    this.store.openLightbox(images, index);
  }

  formatCardCategories(card: Card): string {
    return card.categories.map((c) => c.name).join(', ') || card.categoryName || '';
  }

  onImgError(e: Event) {
    (e.target as HTMLImageElement).style.display = 'none';
  }
}
