import { Component, inject, signal, effect, untracked, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    @if (store.modal().type) {
      <div class="modal-backdrop" (click)="onBackdropClick()">
        <div class="modal-content" style="max-height:90vh; overflow-y:auto;" (click)="$event.stopPropagation()" (paste)="onModalPaste($event)">

          <!-- Confirm Delete -->
          @if (store.modal().type === 'confirm-delete') {
            <div class="flex flex-col gap-6">
              <div class="flex items-start gap-4">
                <div class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                     style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.2);">
                  <app-icon name="alert-triangle" [size]="20" style="color:#ff2a5f;"></app-icon>
                </div>
                <div>
                  <h2 class="font-display font-bold text-lg text-white">{{ store.modal().title }}</h2>
                  <p class="text-sm text-muted mt-1.5 leading-relaxed">{{ store.modal().message }}</p>
                </div>
              </div>
              <div class="flex gap-3">
                <button (click)="close()" class="flex-1 py-2.5 rounded-xl text-sm font-medium btn-ghost">Hủy</button>
                <button (click)="store.confirmModal()"
                        class="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 text-white"
                        style="background:linear-gradient(135deg,#ff2a5f,#c0144a);">Xóa</button>
              </div>
            </div>
          }

          <!-- Add / Edit Region, Category, or Actor Tag -->
          @if (
            store.modal().type === 'add-region' ||
            store.modal().type === 'edit-region' ||
            store.modal().type === 'add-category' ||
            store.modal().type === 'edit-category' ||
            store.modal().type === 'add-actor-tag' ||
            store.modal().type === 'edit-actor-tag'
          ) {
            <div class="flex flex-col gap-5">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                     style="background:linear-gradient(135deg,rgba(255,42,95,0.15),rgba(157,0,196,0.15)); border:1px solid rgba(255,42,95,0.25);">
                  <app-icon [name]="isSimpleEdit() ? 'edit' : 'plus'" [size]="18" style="color:#ff2a5f;"></app-icon>
                </div>
                <h2 class="font-display font-bold text-lg text-white">{{ store.modal().title }}</h2>
              </div>
              <input class="input-glass px-4 py-3 text-sm w-full"
                     [placeholder]="getPlaceholder()"
                     [(ngModel)]="inputValue"
                     (ngModelChange)="formError.set(null)"
                     (keyup.enter)="submitSimple()" />
              @if (formError()) {
                <p class="text-xs px-3 py-2 rounded-lg" style="background:rgba(255,42,95,0.12); border:1px solid rgba(255,42,95,0.3); color:#ff6b8f;">{{ formError() }}</p>
              }
              <div class="flex gap-3">
                <button (click)="close()" class="flex-1 py-2.5 rounded-xl text-sm btn-ghost">Hủy</button>
                <button (click)="submitSimple()" class="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-primary">
                  {{ isSimpleEdit() ? 'Lưu' : 'Thêm' }}
                </button>
              </div>
            </div>
          }

          <!-- Add / Edit Card (Film + Category selector + optional Actors) -->
          @if (store.modal().type === 'add-card' || store.modal().type === 'edit-card') {
            <div class="flex flex-col gap-5">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                     style="background:linear-gradient(135deg,rgba(255,42,95,0.15),rgba(157,0,196,0.15)); border:1px solid rgba(255,42,95,0.25);">
                  <app-icon [name]="store.modal().type === 'edit-card' ? 'edit' : 'film'" [size]="18" style="color:#ff2a5f;"></app-icon>
                </div>
                <h2 class="font-display font-bold text-lg text-white">{{ store.modal().title }}</h2>
              </div>

              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted">
                  Tên phim / series <span style="opacity:0.6;">(để trống sẽ tự lấy theo Link phim)</span>
                </label>
                <input class="input-glass px-4 py-2.5 text-sm w-full"
                       placeholder="Nhập tên phim hoặc để trống nếu đã dán link..."
                       [(ngModel)]="inputValue"
                       (ngModelChange)="formError.set(null)" />
                @if (!inputValue.trim() && autoTitleFromLink()) {
                  <p class="text-[11px] px-1" style="color:rgba(192,132,252,0.9);">
                    Tự động đặt tên: <strong class="text-white">{{ autoTitleFromLink() }}</strong>
                  </p>
                }
              </div>
              @if (formError()) {
                <p class="text-xs px-3 py-2 rounded-lg" style="background:rgba(255,42,95,0.12); border:1px solid rgba(255,42,95,0.3); color:#ff6b8f;">{{ formError() }}</p>
              }

              <!-- Single Film Link -->
              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted">Link phim <span style="opacity:0.6;">(1 link duy nhất, tùy chọn)</span></label>
                <input class="input-glass px-3.5 py-2 text-xs w-full"
                       placeholder="https://..."
                       [(ngModel)]="cardFilmUrl"
                       (ngModelChange)="formError.set(null)" />
              </div>

              <!-- Single Film Poster Image (URL + File + Paste Ctrl+V) -->
              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted flex items-center justify-between">
                  <span>Ảnh bìa phim <span style="opacity:0.6;">(URL, tải file hoặc Ctrl+V)</span></span>
                  @if (cardPosterUrl || cardPosterFile()) {
                    <button type="button" (click)="clearCardPoster()" class="text-[11px] underline cursor-pointer" style="color:#ff6b8f;">Xóa ảnh</button>
                  }
                </label>
                <input type="file" #cardPosterInput accept="image/*" class="hidden" (change)="onCardPosterSelected($event)" />
                <div tabindex="0"
                     (click)="cardPosterInput.click()"
                     class="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all"
                     style="border:1.5px dashed rgba(255,42,95,0.3); background:rgba(255,42,95,0.03);">
                  @if (cardPosterPreviewUrl() || cardPosterUrl) {
                    <img [src]="cardPosterPreviewUrl() || cardPosterUrl" class="w-16 h-11 rounded-lg object-cover flex-shrink-0" />
                    <div class="min-w-0 flex-1">
                      <p class="text-xs text-white truncate">{{ cardPosterFile()?.name || 'Ảnh bìa hiện tại' }}</p>
                      <p class="text-[10px] text-muted">Bấm đổi file hoặc nhấn Ctrl+V để dán ảnh mới</p>
                    </div>
                  } @else {
                    <app-icon name="upload" [size]="16" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
                    <p class="text-xs text-white/80">Chọn ảnh từ thiết bị hoặc nhấn Ctrl+V để dán</p>
                  }
                </div>
                <input class="input-glass px-3.5 py-2 text-xs w-full"
                       placeholder="Hoặc dán URL ảnh bìa (https://...)"
                       [(ngModel)]="cardPosterUrl"
                       (ngModelChange)="onCardPosterUrlChange($event)" />
              </div>

              @if (store.regions().length > 0) {
                <div class="flex flex-col gap-3">
                  <div class="flex flex-col gap-1.5">
                    <label class="text-xs text-muted">Vùng</label>
                    <select class="input-glass px-3.5 py-2.5 text-sm w-full"
                            style="background-color:#141016; color:white;"
                            [ngModel]="selectedCardRegionId"
                            (ngModelChange)="onCardRegionChange($event)">
                      @for (r of store.regions(); track r.id) {
                        <option [value]="r.id" style="background:#141016; color:white;">
                          {{ r.name }}
                        </option>
                      }
                    </select>
                  </div>

                  <div class="flex flex-col gap-2">
                    <label class="text-xs text-muted flex items-center justify-between">
                      <span>Thể loại phim * <span style="opacity:0.6;">(chọn nhiều hoặc thêm mới)</span></span>
                      <span class="text-[11px]" style="color:rgba(255,107,143,0.9);">
                        {{ selectedCardCategoryIds().length + pendingNewCategories().length }} đã chọn
                      </span>
                    </label>

                    <!-- Selected category chips -->
                    <div class="flex flex-wrap gap-1.5 min-h-[42px] max-h-28 overflow-y-auto p-2 rounded-xl items-center"
                         style="background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.06);">
                      @if (selectedModalCategories().length === 0 && pendingNewCategories().length === 0) {
                        <span class="text-xs px-1.5" style="color:rgba(255,255,255,0.25);">Chưa chọn thể loại nào</span>
                      }
                      @for (cat of selectedModalCategories(); track cat.id) {
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                              style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                          {{ cat.name }}
                          <button type="button" (click)="toggleCardCategorySelection(cat.id)"
                                  class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                        </span>
                      }
                      @for (name of pendingNewCategories(); track name) {
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                              style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                          {{ name }}
                          <button type="button" (click)="removePendingCategory(name)"
                                  class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                        </span>
                      }
                    </div>

                    @if (unselectedModalCategories().length > 0) {
                      <select class="input-glass px-3 py-2 text-xs w-full"
                              style="background-color:#141016; color:rgba(255,255,255,0.85);"
                              [ngModel]="categoryPickerValue"
                              (ngModelChange)="onPickExistingCategory($event)">
                        <option value="" style="background:#141016; color:rgba(255,255,255,0.5);">
                          — Chọn thể loại phim có sẵn để thêm —
                        </option>
                        @for (cat of unselectedModalCategories(); track cat.id) {
                          <option [value]="cat.id" style="background:#141016; color:white;">
                            {{ cat.name }}
                          </option>
                        }
                      </select>
                    }

                    <div class="relative">
                      <div class="flex gap-2">
                        <input class="input-glass px-3 py-2 text-xs flex-1"
                               placeholder="Gõ thể loại phim để tìm hoặc thêm mới..."
                               [(ngModel)]="newCategoryInline"
                               (focus)="categorySuggestOpen.set(true)"
                               (ngModelChange)="categorySuggestOpen.set(true); formError.set(null)"
                               (keyup.enter)="addPendingCategory()" />
                        <button type="button" (click)="addPendingCategory()"
                                class="px-3 py-2 rounded-xl text-xs font-medium btn-ghost">
                          + Thêm
                        </button>
                      </div>

                      @if (categorySuggestOpen() && newCategoryInline.trim().length > 0) {
                        <div class="mt-1 rounded-xl overflow-hidden max-h-40 overflow-y-auto"
                             style="background:#161119; border:1px solid rgba(255,42,95,0.25); box-shadow:0 12px 30px rgba(0,0,0,0.6);">
                          @for (cat of matchingCategorySuggestions(); track cat.id) {
                            <button type="button"
                                    (mousedown)="onPickExistingCategory(cat.id); newCategoryInline = ''; categorySuggestOpen.set(false)"
                                    class="w-full text-left px-3 py-2 text-xs text-white flex items-center justify-between transition-colors cursor-pointer hover:bg-[#ff2a5f]/15">
                              <span>{{ cat.name }}</span>
                              <span class="text-[10px]" style="color:rgba(192,132,252,0.8);">Có sẵn · Chọn</span>
                            </button>
                          }
                          @if (!hasExactCategoryMatch()) {
                            <button type="button"
                                    (mousedown)="addPendingCategory(); categorySuggestOpen.set(false)"
                                    class="w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer hover:bg-[#ff2a5f]/15"
                                    style="color:#ff6b8f; border-top:1px solid rgba(255,255,255,0.06);">
                              <span>+ Tạo mới "{{ store.normalizeName(newCategoryInline) }}"</span>
                              <span class="text-[10px] opacity-70">Enter</span>
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }

              <!-- Actors selector: selected chips in box + dropdown to pick existing + inline create -->
              <div class="flex flex-col gap-2">
                <label class="text-xs text-muted flex items-center justify-between">
                  <span>Diễn viên <span style="opacity:0.6;">(có thể để trống, sửa sau)</span></span>
                  <span class="text-[11px]" style="color:rgba(192,132,252,0.8);">
                    {{ selectedActorIds().length + pendingNewActors().length }} đã chọn
                  </span>
                </label>

                <div class="flex flex-wrap gap-1.5 min-h-[42px] max-h-28 overflow-y-auto p-2 rounded-xl items-center"
                     style="background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.06);">
                  @if (selectedModalActors().length === 0 && pendingNewActors().length === 0) {
                    <span class="text-xs px-1.5" style="color:rgba(255,255,255,0.25);">Chưa chọn diễn viên nào</span>
                  }
                  @for (actor of selectedModalActors(); track actor.id) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                          style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                      {{ actor.name }}
                      <button type="button" (click)="toggleActorSelection(actor.id)"
                              class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                    </span>
                  }
                  @for (name of pendingNewActors(); track name) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                          style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                      {{ name }}
                      <button type="button" (click)="removePendingActor(name)"
                              class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                    </span>
                  }
                </div>

                @if (unselectedModalActors().length > 0) {
                  <select class="input-glass px-3 py-2 text-xs w-full"
                          style="background-color:#141016; color:rgba(255,255,255,0.85);"
                          [ngModel]="actorPickerValue"
                          (ngModelChange)="onPickExistingActor($event)">
                    <option value="" style="background:#141016; color:rgba(255,255,255,0.5);">
                      — Chọn diễn viên có sẵn để thêm —
                    </option>
                    @for (actor of unselectedModalActors(); track actor.id) {
                      <option [value]="actor.id" style="background:#141016; color:white;">
                        {{ actor.name }}
                      </option>
                    }
                  </select>
                }

                <div class="relative">
                  <div class="flex gap-2">
                    <input class="input-glass px-3 py-2 text-xs flex-1"
                           placeholder="Gõ tên diễn viên để tìm hoặc thêm mới..."
                           [(ngModel)]="newActorInline"
                           (focus)="actorSuggestOpen.set(true)"
                           (ngModelChange)="actorSuggestOpen.set(true)"
                           (keyup.enter)="addPendingActor()" />
                    <button type="button" (click)="addPendingActor()"
                            class="px-3 py-2 rounded-xl text-xs font-medium btn-ghost">
                      + Thêm
                    </button>
                  </div>

                  @if (actorSuggestOpen() && newActorInline.trim().length > 0) {
                    <div class="mt-1 rounded-xl overflow-hidden max-h-40 overflow-y-auto"
                         style="background:#161119; border:1px solid rgba(255,42,95,0.25); box-shadow:0 12px 30px rgba(0,0,0,0.6);">
                      @for (actor of matchingActorSuggestions(); track actor.id) {
                        <button type="button"
                                (mousedown)="onPickExistingActor(actor.id); newActorInline = ''; actorSuggestOpen.set(false)"
                                class="w-full text-left px-3 py-2 text-xs text-white flex items-center justify-between transition-colors cursor-pointer hover:bg-[#ff2a5f]/15">
                          <span>{{ actor.name }}</span>
                          <span class="text-[10px]" style="color:rgba(192,132,252,0.8);">Có sẵn · Chọn</span>
                        </button>
                      }
                      @if (!hasExactActorMatch()) {
                        <button type="button"
                                (mousedown)="addPendingActor(); actorSuggestOpen.set(false)"
                                class="w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer hover:bg-[#ff2a5f]/15"
                                style="color:#ff6b8f; border-top:1px solid rgba(255,255,255,0.06);">
                          <span>+ Tạo mới "{{ store.normalizeName(newActorInline) }}"</span>
                          <span class="text-[10px] opacity-70">Enter</span>
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <div class="flex gap-3 pt-1">
                <button (click)="close()" class="flex-1 py-2.5 rounded-xl text-sm btn-ghost">Hủy</button>
                <button (click)="submitCard()" class="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-primary">
                  {{ store.modal().type === 'edit-card' ? 'Lưu Thay Đổi' : 'Thêm Phim' }}
                </button>
              </div>
            </div>
          }

          <!-- Add / Edit Actor (with Actor Tags multi-select) -->
          @if (store.modal().type === 'add-actor' || store.modal().type === 'edit-actor') {
            <div class="flex flex-col gap-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                     style="background:linear-gradient(135deg,rgba(157,0,196,0.2),rgba(255,42,95,0.2)); border:1px solid rgba(157,0,196,0.35);">
                  <app-icon name="users" [size]="18" style="color:#c084fc;"></app-icon>
                </div>
                <h2 class="font-display font-bold text-lg text-white">{{ store.modal().title }}</h2>
              </div>

              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted">Tên diễn viên *</label>
                <input class="input-glass px-3.5 py-2.5 text-sm w-full"
                       placeholder="Vd: Leonardo DiCaprio, Son Ye-jin..."
                       [(ngModel)]="actorName"
                       (ngModelChange)="formError.set(null)" />
              </div>
              @if (formError()) {
                <p class="text-xs px-3 py-2 rounded-lg" style="background:rgba(255,42,95,0.12); border:1px solid rgba(255,42,95,0.3); color:#ff6b8f;">{{ formError() }}</p>
              }

              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted">Vùng</label>
                <select class="input-glass px-3.5 py-2.5 text-sm w-full"
                        style="background-color:#141016; color:white;"
                        [(ngModel)]="actorRegionId">
                  @for (r of store.regions(); track r.id) {
                    <option [value]="r.id" style="background:#141016; color:white;">{{ r.name }}</option>
                  }
                </select>
              </div>

              <!-- Actor Tags selector: selected chips in box + dropdown to pick existing + inline create -->
              <div class="flex flex-col gap-2">
                <label class="text-xs text-muted flex items-center justify-between">
                  <span>Thể loại diễn viên <span style="opacity:0.6;">(mập, ốm, tóc vàng...)</span></span>
                  <span class="text-[11px]" style="color:rgba(192,132,252,0.8);">
                    {{ selectedTagIds().length + pendingNewTags().length }} đã chọn
                  </span>
                </label>

                <div class="flex flex-wrap gap-1.5 min-h-[42px] max-h-28 overflow-y-auto p-2 rounded-xl items-center"
                     style="background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.06);">
                  @if (selectedModalTags().length === 0 && pendingNewTags().length === 0) {
                    <span class="text-xs px-1.5" style="color:rgba(255,255,255,0.25);">Chưa chọn thể loại nào</span>
                  }
                  @for (tag of selectedModalTags(); track tag.id) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                          style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                      {{ tag.name }}
                      <button type="button" (click)="toggleTagSelection(tag.id)"
                              class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                    </span>
                  }
                  @for (name of pendingNewTags(); track name) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-white"
                          style="background:linear-gradient(135deg,#ff2a5f,#9d00c4);">
                      {{ name }}
                      <button type="button" (click)="removePendingTag(name)"
                              class="ml-0.5 cursor-pointer opacity-80 hover:opacity-100">×</button>
                    </span>
                  }
                </div>

                @if (unselectedModalTags().length > 0) {
                  <select class="input-glass px-3 py-2 text-xs w-full"
                          style="background-color:#141016; color:rgba(255,255,255,0.85);"
                          [ngModel]="tagPickerValue"
                          (ngModelChange)="onPickExistingTag($event)">
                    <option value="" style="background:#141016; color:rgba(255,255,255,0.5);">
                      — Chọn thể loại diễn viên có sẵn để thêm —
                    </option>
                    @for (tag of unselectedModalTags(); track tag.id) {
                      <option [value]="tag.id" style="background:#141016; color:white;">
                        {{ tag.name }}
                      </option>
                    }
                  </select>
                }

                <div class="relative">
                  <div class="flex gap-2">
                    <input class="input-glass px-3 py-2 text-xs flex-1"
                           placeholder="Gõ thể loại diễn viên để tìm hoặc thêm mới..."
                           [(ngModel)]="newTagInline"
                           (focus)="tagSuggestOpen.set(true)"
                           (ngModelChange)="tagSuggestOpen.set(true)"
                           (keyup.enter)="addPendingTag()" />
                    <button type="button" (click)="addPendingTag()"
                            class="px-3 py-2 rounded-xl text-xs font-medium btn-ghost">
                      + Thêm
                    </button>
                  </div>

                  @if (tagSuggestOpen() && newTagInline.trim().length > 0) {
                    <div class="mt-1 rounded-xl overflow-hidden max-h-40 overflow-y-auto"
                         style="background:#161119; border:1px solid rgba(157,0,196,0.3); box-shadow:0 12px 30px rgba(0,0,0,0.6);">
                      @for (tag of matchingTagSuggestions(); track tag.id) {
                        <button type="button"
                                (mousedown)="onPickExistingTag(tag.id); newTagInline = ''; tagSuggestOpen.set(false)"
                                class="w-full text-left px-3 py-2 text-xs text-white flex items-center justify-between transition-colors cursor-pointer hover:bg-[#9d00c4]/20">
                          <span>{{ tag.name }}</span>
                          <span class="text-[10px]" style="color:rgba(192,132,252,0.8);">Có sẵn · Chọn</span>
                        </button>
                      }
                      @if (!hasExactTagMatch()) {
                        <button type="button"
                                (mousedown)="addPendingTag(); tagSuggestOpen.set(false)"
                                class="w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer hover:bg-[#ff2a5f]/15"
                                style="color:#ff6b8f; border-top:1px solid rgba(255,255,255,0.06);">
                          <span>+ Tạo mới "{{ store.normalizeName(newTagInline) }}"</span>
                          <span class="text-[10px] opacity-70">Enter</span>
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted flex items-center justify-between">
                  <span>Ảnh đại diện <span style="opacity:0.6;">(URL, tải file hoặc Ctrl+V)</span></span>
                  @if (actorAvatarUrl || actorFile()) {
                    <button type="button" (click)="clearActorAvatar()" class="text-[11px] underline cursor-pointer" style="color:#ff6b8f;">Xóa ảnh</button>
                  }
                </label>
                <input type="file" #actorFileInput accept="image/*" class="hidden" (change)="onActorFileSelected($event)" />
                <div tabindex="0"
                     (click)="actorFileInput.click()"
                     class="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all"
                     style="border:1.5px dashed rgba(255,42,95,0.3); background:rgba(255,42,95,0.03);">
                  @if (actorAvatarPreviewUrl() || actorAvatarUrl) {
                    <img [src]="actorAvatarPreviewUrl() || actorAvatarUrl" class="w-11 h-11 rounded-lg object-cover flex-shrink-0" />
                    <div class="min-w-0 flex-1">
                      <p class="text-xs text-white truncate">{{ actorFile()?.name || 'Ảnh đại diện hiện tại' }}</p>
                      <p class="text-[10px] text-muted">Bấm đổi file hoặc nhấn Ctrl+V để dán ảnh mới</p>
                    </div>
                  } @else {
                    <app-icon name="upload" [size]="16" style="color:#ff2a5f; flex-shrink:0;"></app-icon>
                    <p class="text-xs text-white/80">Chọn ảnh từ thiết bị hoặc nhấn Ctrl+V để dán</p>
                  }
                </div>
                <input class="input-glass px-3.5 py-2 text-xs w-full"
                       placeholder="Hoặc dán URL ảnh đại diện (https://...)"
                       [(ngModel)]="actorAvatarUrl" />
              </div>

              <div class="flex flex-col gap-1.5">
                <label class="text-xs text-muted">Ghi chú (tùy chọn)</label>
                <input class="input-glass px-3.5 py-2.5 text-sm w-full"
                       placeholder="Vd: Diễn viên yêu thích..."
                       [(ngModel)]="actorNote" />
              </div>

              <div class="flex gap-3 pt-1">
                <button (click)="close()" class="flex-1 py-2.5 rounded-xl text-sm btn-ghost">Hủy</button>
                <button (click)="submitActor()" class="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-primary">
                  {{ store.modal().type === 'edit-actor' ? 'Lưu Thay Đổi' : 'Thêm Diễn Viên' }}
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  store = inject(StoreService);

  inputValue = '';
  selectedCardRegionId = '';
  selectedCardCategoryIds = signal<string[]>([]);
  pendingNewCategories = signal<string[]>([]);
  newCategoryInline = '';
  categoryPickerValue = '';
  categorySuggestOpen = signal(false);
  cardPosterUrl = '';
  cardFilmUrl = '';
  cardPosterFile = signal<File | null>(null);
  cardPosterPreviewUrl = signal<string | null>(null);
  cardPosterCleared = false;
  selectedActorIds = signal<string[]>([]);
  pendingNewActors = signal<string[]>([]);
  newActorInline = '';
  actorPickerValue = '';
  actorSuggestOpen = signal(false);

  selectedTagIds = signal<string[]>([]);
  pendingNewTags = signal<string[]>([]);
  newTagInline = '';
  tagPickerValue = '';
  tagSuggestOpen = signal(false);

  actorName = '';
  actorRegionId = '';
  actorAvatarUrl = '';
  actorNote = '';
  actorFile = signal<File | null>(null);
  actorAvatarPreviewUrl = signal<string | null>(null);
  formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const m = this.store.modal();
      if (!m.type) return;

      untracked(() => {
        this.formError.set(null);

        this.inputValue = m.initialValue ?? '';
        this.newCategoryInline = '';
        this.pendingNewCategories.set([]);
        this.categorySuggestOpen.set(false);
        this.newActorInline = '';
        this.pendingNewActors.set([]);
        this.newTagInline = '';
        this.pendingNewTags.set([]);
        this.actorFile.set(null);
        this.clearPreviews();

        if (m.type === 'add-card') {
          this.inputValue = '';
          this.cardPosterUrl = '';
          this.cardFilmUrl = '';
          this.cardPosterFile.set(null);
          this.cardPosterCleared = false;
          this.selectedCardRegionId =
            this.store.activeRegion()?.id ?? this.store.regions()[0]?.id ?? '';
          const cats = this.categoriesForSelectedCardRegion();
          const preselected = this.store.selectedCategoryIds().filter((id) =>
            cats.some((c) => c.id === id)
          );
          this.selectedCardCategoryIds.set(
            preselected.length > 0 ? preselected : cats[0]?.id ? [cats[0].id] : []
          );
          this.selectedActorIds.set([]);
        } else if (m.type === 'edit-card' && m.card) {
          this.inputValue = m.card.title;
          this.cardPosterUrl = m.card.images[0]?.url ?? '';
          this.cardFilmUrl = m.card.links[0]?.href ?? '';
          this.cardPosterFile.set(null);
          this.cardPosterCleared = false;
          this.selectedCardRegionId = m.card.regionId;
          this.selectedCardCategoryIds.set(
            m.card.categoryIds?.length ? [...m.card.categoryIds] : [m.card.categoryId]
          );
          this.selectedActorIds.set(m.card.actors.map((a) => a.id));
        } else if (m.type === 'add-actor') {
          this.actorName = '';
          this.actorRegionId = this.store.activeRegion()?.id ?? this.store.regions()[0]?.id ?? '';
          this.actorAvatarUrl = '';
          this.actorNote = '';
          this.selectedTagIds.set([]);
        } else if (m.type === 'edit-actor' && m.actor) {
          this.actorName = m.actor.name;
          this.actorRegionId = m.actor.regionId ?? this.store.activeRegion()?.id ?? '';
          this.actorAvatarUrl = m.actor.avatarUrl ?? '';
          this.actorNote = m.actor.note ?? '';
          this.selectedTagIds.set(m.actor.tags.map((t) => t.id));
        }
      });
    });
  }

  isSimpleEdit(): boolean {
    const t = this.store.modal().type;
    return t === 'edit-region' || t === 'edit-category' || t === 'edit-actor-tag';
  }

  getPlaceholder(): string {
    const t = this.store.modal().type;
    if (t === 'add-region' || t === 'edit-region') return 'Tên vùng (vd: Châu Á, Châu Mỹ...)';
    if (t === 'add-category' || t === 'edit-category')
      return 'Tên thể loại phim (vd: Hành Động, Tình Cảm...)';
    return 'Tên thể loại diễn viên (vd: mập, ốm, tóc vàng...)';
  }

  categoriesForSelectedCardRegion() {
    const reg = this.store.regions().find((r) => r.id === this.selectedCardRegionId);
    return reg?.categories ?? [];
  }

  onCardRegionChange(regionId: string) {
    this.selectedCardRegionId = regionId;
    const cats = this.categoriesForSelectedCardRegion();
    this.selectedCardCategoryIds.set(cats[0]?.id ? [cats[0].id] : []);
    this.pendingNewCategories.set([]);
    this.newCategoryInline = '';
    this.formError.set(null);
  }

  selectedModalCategories() {
    const selectedSet = new Set(this.selectedCardCategoryIds());
    return this.categoriesForSelectedCardRegion().filter((c) => selectedSet.has(c.id));
  }

  unselectedModalCategories() {
    const selectedSet = new Set(this.selectedCardCategoryIds());
    return this.categoriesForSelectedCardRegion().filter((c) => !selectedSet.has(c.id));
  }

  onPickExistingCategory(catId: string) {
    if (catId && !this.isCardCategorySelected(catId)) {
      this.selectedCardCategoryIds.update((l) => [...l, catId]);
    }
    this.categoryPickerValue = '';
    this.formError.set(null);
  }

  matchingCategorySuggestions() {
    const q = this.newCategoryInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return [];
    return this.unselectedModalCategories().filter((c) =>
      c.name.toLocaleLowerCase('vi-VN').includes(q)
    );
  }

  hasExactCategoryMatch(): boolean {
    const q = this.newCategoryInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return true;
    return (
      this.categoriesForSelectedCardRegion().some(
        (c) => c.name.trim().toLocaleLowerCase('vi-VN') === q
      ) ||
      this.pendingNewCategories().some((n) => n.trim().toLocaleLowerCase('vi-VN') === q)
    );
  }

  addPendingCategory() {
    const name = this.store.normalizeName(this.newCategoryInline);
    if (!name) return;
    const norm = name.toLocaleLowerCase('vi-VN');
    const existing = this.categoriesForSelectedCardRegion().find(
      (c) => c.name.trim().toLocaleLowerCase('vi-VN') === norm
    );
    if (existing) {
      if (!this.isCardCategorySelected(existing.id)) {
        this.selectedCardCategoryIds.update((l) => [...l, existing.id]);
      }
    } else if (
      !this.pendingNewCategories().some((n) => n.trim().toLocaleLowerCase('vi-VN') === norm)
    ) {
      this.pendingNewCategories.update((l) => [...l, name]);
    }
    this.newCategoryInline = '';
    this.categorySuggestOpen.set(false);
    this.formError.set(null);
  }

  removePendingCategory(name: string) {
    this.pendingNewCategories.update((l) => l.filter((n) => n !== name));
  }

  isCardCategorySelected(catId: string): boolean {
    return this.selectedCardCategoryIds().includes(catId);
  }

  toggleCardCategorySelection(catId: string) {
    this.selectedCardCategoryIds.update((list) =>
      list.includes(catId) ? list.filter((id) => id !== catId) : [...list, catId]
    );
    this.formError.set(null);
  }

  selectedModalActors() {
    const selectedSet = new Set(this.selectedActorIds());
    return this.store.actors().filter((a) => selectedSet.has(a.id));
  }

  unselectedModalActors() {
    const selectedSet = new Set(this.selectedActorIds());
    const regionActors = this.selectedCardRegionId
      ? this.store.actors().filter((a) => a.regionId === this.selectedCardRegionId)
      : this.store.activeRegionActors();
    return regionActors.filter((a) => !selectedSet.has(a.id));
  }

  onPickExistingActor(actorId: string) {
    if (actorId && !this.isActorSelected(actorId)) {
      this.selectedActorIds.update((l) => [...l, actorId]);
    }
    this.actorPickerValue = '';
  }

  selectedModalTags() {
    const selectedSet = new Set(this.selectedTagIds());
    return this.store.actorTags().filter((t) => selectedSet.has(t.id));
  }

  unselectedModalTags() {
    const selectedSet = new Set(this.selectedTagIds());
    return this.store.actorTags().filter((t) => !selectedSet.has(t.id));
  }

  onPickExistingTag(tagId: string) {
    if (tagId && !this.isTagSelected(tagId)) {
      this.selectedTagIds.update((l) => [...l, tagId]);
    }
    this.tagPickerValue = '';
  }

  isActorSelected(id: string): boolean {
    return this.selectedActorIds().includes(id);
  }

  toggleActorSelection(id: string) {
    this.selectedActorIds.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );
  }

  matchingActorSuggestions() {
    const q = this.newActorInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return [];
    return this.unselectedModalActors().filter((a) =>
      a.name.toLocaleLowerCase('vi-VN').includes(q)
    );
  }

  hasExactActorMatch(): boolean {
    const q = this.newActorInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return true;
    return (
      this.store.actors().some((a) => a.name.trim().toLocaleLowerCase('vi-VN') === q) ||
      this.pendingNewActors().some((n) => n.trim().toLocaleLowerCase('vi-VN') === q)
    );
  }

  matchingTagSuggestions() {
    const q = this.newTagInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return [];
    return this.unselectedModalTags().filter((t) =>
      t.name.toLocaleLowerCase('vi-VN').includes(q)
    );
  }

  hasExactTagMatch(): boolean {
    const q = this.newTagInline.trim().toLocaleLowerCase('vi-VN');
    if (!q) return true;
    return (
      this.store.actorTags().some((t) => t.name.trim().toLocaleLowerCase('vi-VN') === q) ||
      this.pendingNewTags().some((n) => n.trim().toLocaleLowerCase('vi-VN') === q)
    );
  }

  addPendingActor() {
    const name = this.store.normalizeName(this.newActorInline);
    if (!name) return;
    const norm = name.toLocaleLowerCase('vi-VN');
    const existing = this.store
      .actors()
      .find((a) => a.name.trim().toLocaleLowerCase('vi-VN') === norm);
    if (existing) {
      if (!this.isActorSelected(existing.id)) {
        this.selectedActorIds.update((l) => [...l, existing.id]);
      }
    } else if (
      !this.pendingNewActors().some((n) => n.trim().toLocaleLowerCase('vi-VN') === norm)
    ) {
      this.pendingNewActors.update((l) => [...l, name]);
    }
    this.newActorInline = '';
    this.actorSuggestOpen.set(false);
  }

  removePendingActor(name: string) {
    this.pendingNewActors.update((l) => l.filter((n) => n !== name));
  }

  isTagSelected(id: string): boolean {
    return this.selectedTagIds().includes(id);
  }

  toggleTagSelection(id: string) {
    this.selectedTagIds.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );
  }

  addPendingTag() {
    const name = this.store.normalizeName(this.newTagInline);
    if (!name) return;
    const norm = name.toLocaleLowerCase('vi-VN');
    const existing = this.store
      .actorTags()
      .find((t) => t.name.trim().toLocaleLowerCase('vi-VN') === norm);
    if (existing) {
      if (!this.isTagSelected(existing.id)) {
        this.selectedTagIds.update((l) => [...l, existing.id]);
      }
    } else if (
      !this.pendingNewTags().some((n) => n.trim().toLocaleLowerCase('vi-VN') === norm)
    ) {
      this.pendingNewTags.update((l) => [...l, name]);
    }
    this.newTagInline = '';
    this.tagSuggestOpen.set(false);
  }

  removePendingTag(name: string) {
    this.pendingNewTags.update((l) => l.filter((n) => n !== name));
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

  private clearPreviews() {
    const cp = this.cardPosterPreviewUrl();
    if (cp) URL.revokeObjectURL(cp);
    this.cardPosterPreviewUrl.set(null);
    const ap = this.actorAvatarPreviewUrl();
    if (ap) URL.revokeObjectURL(ap);
    this.actorAvatarPreviewUrl.set(null);
  }

  onModalPaste(e: ClipboardEvent) {
    const type = this.store.modal().type;
    if (type === 'add-card' || type === 'edit-card') {
      const file = this.extractPastedImage(e);
      if (file) this.setCardPosterFile(file);
    } else if (type === 'add-actor' || type === 'edit-actor') {
      const file = this.extractPastedImage(e);
      if (file) this.setActorAvatarFile(file);
    }
  }

  onCardPosterSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setCardPosterFile(input.files[0]);
      input.value = '';
    }
  }

  onCardPosterUrlChange(val: string) {
    if (val.trim()) {
      const prev = this.cardPosterPreviewUrl();
      if (prev) URL.revokeObjectURL(prev);
      this.cardPosterPreviewUrl.set(null);
      this.cardPosterFile.set(null);
      this.cardPosterCleared = false;
    }
  }

  private setCardPosterFile(file: File) {
    const prev = this.cardPosterPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.cardPosterFile.set(file);
    this.cardPosterPreviewUrl.set(URL.createObjectURL(file));
    this.cardPosterCleared = false;
  }

  clearCardPoster() {
    const prev = this.cardPosterPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.cardPosterPreviewUrl.set(null);
    this.cardPosterUrl = '';
    this.cardPosterFile.set(null);
    this.cardPosterCleared = true;
  }

  onActorFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.setActorAvatarFile(input.files[0]);
      input.value = '';
    }
  }

  private setActorAvatarFile(file: File) {
    const prev = this.actorAvatarPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.actorFile.set(file);
    this.actorAvatarPreviewUrl.set(URL.createObjectURL(file));
  }

  clearActorAvatar() {
    const prev = this.actorAvatarPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.actorAvatarPreviewUrl.set(null);
    this.actorAvatarUrl = '';
    this.actorFile.set(null);
  }

  submitSimple() {
    const clean = this.inputValue.trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    const m = this.store.modal();

    if (m.type === 'add-region' || m.type === 'edit-region') {
      const dup = this.store.regions().some(
        (r) => r.name.trim().toLowerCase() === norm && r.id !== m.entityId
      );
      if (dup) {
        this.formError.set(`Vùng "${clean}" đã tồn tại.`);
        return;
      }
      if (m.type === 'add-region') this.store.addRegion(clean);
      else if (m.entityId) this.store.renameRegion(m.entityId, clean);
    } else if (m.type === 'add-category' || m.type === 'edit-category') {
      const cats = this.store.activeRegion()?.categories ?? [];
      const dup = cats.some(
        (c) => c.name.trim().toLowerCase() === norm && c.id !== m.entityId
      );
      if (dup) {
        this.formError.set(`Thể loại "${clean}" đã tồn tại trong vùng này.`);
        return;
      }
      if (m.type === 'add-category') this.store.addCategory(clean);
      else if (m.entityId) this.store.renameCategory(m.entityId, clean);
    } else if (m.type === 'add-actor-tag' || m.type === 'edit-actor-tag') {
      const dup = this.store.actorTags().some(
        (t) => t.name.trim().toLowerCase() === norm && t.id !== m.entityId
      );
      if (dup) {
        this.formError.set(`Thể loại diễn viên "${clean}" đã tồn tại.`);
        return;
      }
      if (m.type === 'add-actor-tag') this.store.addActorTag(clean);
      else if (m.entityId) this.store.renameActorTag(m.entityId, clean);
    }

    this.close();
  }

  autoTitleFromLink(): string {
    return this.store.deriveTitleFromUrl(this.cardFilmUrl);
  }

  submitCard() {
    const clean = this.inputValue.trim() || this.store.deriveTitleFromUrl(this.cardFilmUrl);
    if (!clean) {
      this.formError.set('Vui lòng nhập tên phim hoặc dán link phim để tự nhận diện tên.');
      return;
    }
    const norm = clean.toLowerCase();
    const m = this.store.modal();
    if (this.newCategoryInline.trim()) this.addPendingCategory();
    const targetCatIds = this.selectedCardCategoryIds();
    const pendingCats = this.pendingNewCategories();

    if (targetCatIds.length === 0 && pendingCats.length === 0) {
      this.formError.set('Vui lòng chọn hoặc nhập ít nhất 1 thể loại phim.');
      return;
    }

    const dup = this.store.allCards().some(
      (c) =>
        c.regionId === this.selectedCardRegionId &&
        c.title.trim().toLowerCase() === norm &&
        c.id !== m.card?.id
    );
    if (dup) {
      this.formError.set(`Phim "${clean}" đã tồn tại trong vùng này.`);
      return;
    }

    if (this.newActorInline.trim()) this.addPendingActor();
    if (m.type === 'add-card') {
      this.store.addCard(
        clean,
        targetCatIds,
        this.selectedActorIds(),
        this.pendingNewActors(),
        this.cardPosterUrl || null,
        this.cardPosterFile(),
        this.cardFilmUrl || null,
        pendingCats,
        this.selectedCardRegionId
      );
    } else if (m.type === 'edit-card' && m.card) {
      this.store.updateCard(m.card.id, {
        title: clean,
        regionId: this.selectedCardRegionId,
        categoryIds: targetCatIds,
        newCategoryNames: pendingCats,
        actorIds: this.selectedActorIds(),
        newActorNames: this.pendingNewActors(),
        posterUrl: this.cardPosterUrl,
        posterFile: this.cardPosterFile(),
        clearPoster: this.cardPosterCleared,
        filmUrl: this.cardFilmUrl,
      });
    }
    this.close();
  }

  submitActor() {
    const clean = this.actorName.trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    const m = this.store.modal();

    const dup = this.store.actors().some(
      (a) => a.name.trim().toLowerCase() === norm && a.id !== m.actor?.id
    );
    if (dup) {
      this.formError.set(`Diễn viên "${clean}" đã tồn tại.`);
      return;
    }

    if (this.newTagInline.trim()) this.addPendingTag();
    const payload = {
      name: clean,
      regionId: this.actorRegionId || null,
      avatarUrl: this.actorAvatarUrl || null,
      note: this.actorNote || null,
      file: this.actorFile(),
      tagIds: this.selectedTagIds(),
      newTagNames: this.pendingNewTags(),
    };
    if (m.type === 'add-actor') {
      this.store.addActor(payload);
    } else if (m.type === 'edit-actor' && m.actor) {
      this.store.updateActor(m.actor.id, payload);
    }
    this.close();
  }

  close() {
    this.inputValue = '';
    this.newCategoryInline = '';
    this.newActorInline = '';
    this.newTagInline = '';
    this.cardPosterFile.set(null);
    this.actorFile.set(null);
    this.clearPreviews();
    this.formError.set(null);
    this.store.closeModal();
  }

  onBackdropClick() {
    this.close();
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.store.modal().type) {
      this.close();
    }
  }
}
