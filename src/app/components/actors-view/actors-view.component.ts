import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { Actor, Card } from '../../models/media.models';

@Component({
  selector: 'app-actors-view',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-col gap-5">
      <!-- Row 1: Multi-select Actor Tags -->
      <div class="flex flex-col gap-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <div class="flex items-center gap-1.5 p-0.5 rounded-2xl flex-wrap"
               style="background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.06);">
            <button (click)="store.clearActorTagFilter()"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer"
                    [style]="store.selectedActorTagIds().length === 0
                      ? 'background: rgba(255,42,95,0.15); color: #ff2a5f; border: 1px solid rgba(255,42,95,0.3);'
                      : 'color: rgba(255,255,255,0.4); border: 1px solid transparent;'">
              Tất cả
            </button>

            @for (tag of store.actorTags(); track tag.id) {
              <div class="relative flex items-center">
                <button (click)="store.toggleActorTagFilter(tag.id)"
                        (dblclick)="onRenameTag(tag.id, tag.name, $event)"
                        title="Bấm chọn nhiều thể loại diễn viên (nhấn đúp để đổi tên)"
                        class="relative px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer"
                        [style]="isActorTagSelected(tag.id)
                          ? 'background: rgba(255,42,95,0.15); color: #ff2a5f; border: 1px solid rgba(255,42,95,0.3);'
                          : 'color: rgba(255,255,255,0.4); border: 1px solid transparent;'">
                  {{ tag.name }}
                </button>
                @if (store.deleteMode()) {
                  <button (click)="store.toggleDeleteSelection('actorTag', tag.id, $event)"
                          title="Chọn để xóa thể loại diễn viên"
                          class="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center z-20 cursor-pointer text-[9px] font-bold transition-all"
                          [style]="store.isSelectedForDelete('actorTag', tag.id)
                            ? 'background:#ff2a5f; border:1px solid white; color:white;'
                            : 'background:#1a151c; border:1px solid rgba(255,42,95,0.7); color:transparent;'">
                    ✓
                  </button>
                }
              </div>
            }
          </div>

          <button (click)="onAddActorTag()"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                  style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.45);"
                  onmouseenter="this.style.color='rgba(255,255,255,0.85)'; this.style.borderColor='rgba(255,42,95,0.3)';"
                  onmouseleave="this.style.color='rgba(255,255,255,0.45)'; this.style.borderColor='rgba(255,255,255,0.08)';">
            <app-icon name="plus" [size]="12"></app-icon>
            Thêm Thể Loại
          </button>

          @if (store.activeActorTag(); as activeTag) {
            <button (click)="onRenameTag(activeTag.id, activeTag.name, $event)"
                    title="Đổi tên thể loại diễn viên đang chọn"
                    class="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer flex-shrink-0"
                    style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.5);"
                    onmouseenter="this.style.color='white'; this.style.borderColor='rgba(255,255,255,0.2)';"
                    onmouseleave="this.style.color='rgba(255,255,255,0.5)'; this.style.borderColor='rgba(255,255,255,0.08)';">
              <app-icon name="edit" [size]="13"></app-icon>
            </button>
          }
        </div>

        <!-- Row 2: Multi-select Film Categories -->
        @if (store.activeRegion(); as region) {
          @if (region.categories.length > 0) {
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[11px] text-muted mr-1">Lọc theo thể loại phim:</span>
              <button (click)="store.clearActorCategoryFilter()"
                      class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all duration-150 cursor-pointer"
                      [style]="store.selectedActorCategoryIds().length === 0
                        ? 'background:rgba(255,42,95,0.18); border:1px solid rgba(255,42,95,0.38); color:#ff6b8f;'
                        : 'background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); color:rgba(255,255,255,0.45);'">
                Tất cả
              </button>
              @for (cat of region.categories; track cat.id) {
                <button (click)="store.toggleActorCategoryFilter(cat.id)"
                        class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all duration-150 cursor-pointer"
                        [style]="isActorCatSelected(cat.id)
                          ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white;'
                          : 'background:rgba(255,42,95,0.08); border:1px solid rgba(255,42,95,0.2); color:rgba(255,130,162,0.85);'">
                  {{ cat.name }}
                </button>
              }
            </div>
          }
        }
      </div>

      <!-- Row 3: Actor Cards Grid (with Xem Ảnh & Xem Link!) -->
      @if (store.filteredRegionActors().length > 0) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          @for (actor of store.filteredRegionActors(); track actor.id) {
            <div (click)="onActorCardClick(actor.id)"
                 class="glass-card-hover relative flex flex-col p-5 gap-3.5 group cursor-pointer"
                 [style]="store.deleteMode() && store.isSelectedForDelete('actor', actor.id)
                   ? 'border-color:#ff2a5f; box-shadow:0 0 20px rgba(255,42,95,0.25);'
                   : (isActorMediaActive(actor.id) ? 'border-color: rgba(255,42,95,0.45); box-shadow:0 0 18px rgba(255,42,95,0.18);' : '')">
              <div class="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                   style="background: linear-gradient(90deg, #ff2a5f, #9d00c4, transparent);"></div>

              @if (store.deleteMode()) {
                <button (click)="store.toggleDeleteSelection('actor', actor.id, $event)"
                        title="Chọn để xóa diễn viên"
                        class="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center z-20 cursor-pointer text-xs font-bold transition-all"
                        [style]="store.isSelectedForDelete('actor', actor.id)
                          ? 'background:#ff2a5f; border:2px solid white; color:white;'
                          : 'background:#1a151c; border:2px solid rgba(255,42,95,0.7); color:transparent;'">
                  ✓
                </button>
              }

              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-3 min-w-0">
                  @if (hasValidAvatar(actor)) {
                    <img [src]="actor.avatarUrl" [alt]="actor.name"
                         class="w-11 h-11 rounded-xl object-cover flex-shrink-0"
                         style="border:1px solid rgba(255,42,95,0.3);"
                         (error)="markAvatarBroken(actor.id)" />
                  } @else {
                    <div class="w-11 h-11 rounded-xl flex items-center justify-center text-base font-display font-bold flex-shrink-0"
                         style="background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white;">
                      {{ actor.name.charAt(0).toUpperCase() }}
                    </div>
                  }
                  <div class="min-w-0">
                    <h3 class="font-display font-semibold text-base leading-tight text-white truncate">{{ actor.name }}</h3>
                    <div class="flex items-center gap-3 mt-1">
                      <span class="text-xs text-muted flex items-center gap-1">
                        <app-icon name="image" [size]="12"></app-icon>{{ actor.images.length }}
                      </span>
                      <span class="text-xs text-muted flex items-center gap-1">
                        <app-icon name="film" [size]="12"></app-icon>{{ getFilmCount(actor.id) }} phim
                      </span>
                    </div>
                  </div>
                </div>

                @if (!store.deleteMode()) {
                  <button (click)="onEditActor(actor); $event.stopPropagation()"
                          title="Chỉnh sửa diễn viên"
                          class="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer flex-shrink-0"
                          style="color: rgba(255,255,255,0.5);"
                          onmouseenter="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white';"
                          onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,255,255,0.5)';">
                    <app-icon name="edit" [size]="13"></app-icon>
                  </button>
                }
              </div>

              @if (actor.note) {
                <p class="text-xs text-muted line-clamp-2">{{ actor.note }}</p>
              }

              <!-- Actor Tags & Derived Film Categories -->
              @if (actor.tags.length > 0 || getActorFilmCategories(actor.id).length > 0) {
                <div class="flex items-center gap-1.5 flex-wrap">
                  @for (tag of actor.tags; track tag.id) {
                    <span class="px-2 py-0.5 rounded-full text-[11px]"
                          style="background:rgba(157,0,196,0.15); border:1px solid rgba(157,0,196,0.3); color:#d8b4fe;">
                      {{ tag.name }}
                    </span>
                  }
                  @for (cat of getActorFilmCategories(actor.id); track cat.id) {
                    <button (click)="store.openFilmCategory(cat.regionId, cat.id); $event.stopPropagation()"
                            title="Mở thể loại phim {{ cat.name }}"
                            class="px-2 py-0.5 rounded-full text-[11px] cursor-pointer transition-all"
                            style="background:rgba(255,42,95,0.1); border:1px solid rgba(255,42,95,0.25); color:#ff6b8f;"
                            onmouseenter="this.style.background='rgba(255,42,95,0.25)'; this.style.color='white';"
                            onmouseleave="this.style.background='rgba(255,42,95,0.1)'; this.style.color='#ff6b8f';">
                      {{ cat.name }}
                    </button>
                  }
                </div>
              }

              <!-- Xem Ảnh & Xem Link buttons on Actor Card -->
              <div class="flex gap-2 mt-auto">
                <button (click)="store.openActorPanel(actor.id, 'images', true); $event.stopPropagation()"
                        class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                        [style]="isActorPanel(actor.id, 'images')
                          ? 'background: linear-gradient(135deg,#ff2a5f,#9d00c4); color: white;'
                          : 'background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2); color: rgba(255,42,95,0.85);'">
                  <app-icon name="image" [size]="14"></app-icon> Xem Ảnh
                </button>
                <button (click)="store.openActorPanel(actor.id, 'links', true); $event.stopPropagation()"
                        class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                        [style]="isActorPanel(actor.id, 'links')
                          ? 'background: linear-gradient(135deg,#9d00c4,#ff2a5f); color: white;'
                          : 'background: rgba(157,0,196,0.08); border: 1px solid rgba(157,0,196,0.2); color: rgba(192,132,252,0.9);'">
                  <app-icon name="link" [size]="14"></app-icon> Xem Link
                </button>
              </div>
            </div>
          }

          <!-- Add Actor Dashed Card -->
          <button (click)="onAddActor()"
                  class="glass-card flex flex-col items-center justify-center gap-3 p-5 min-h-[160px] transition-all duration-300 cursor-pointer"
                  style="border-style: dashed; border-color: rgba(255,42,95,0.15);"
                  onmouseenter="this.style.borderColor='rgba(255,42,95,0.4)'; this.style.background='rgba(255,42,95,0.05)';"
                  onmouseleave="this.style.borderColor='rgba(255,42,95,0.15)'; this.style.background='rgba(20,20,20,0.6)';">
            <div class="w-10 h-10 rounded-full flex items-center justify-center"
                 style="background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2);">
              <app-icon name="plus" [size]="20" style="color: rgba(255,42,95,0.6);"></app-icon>
            </div>
            <span class="text-sm font-medium" style="color: rgba(255,42,95,0.6); font-family: 'Outfit', sans-serif;">Thêm Diễn Viên</span>
          </button>
        </div>
      } @else {
        <div class="flex flex-col items-center justify-center py-20 gap-4">
          <div class="w-16 h-16 rounded-2xl flex items-center justify-center"
               style="background: rgba(255,42,95,0.06); border: 1px solid rgba(255,42,95,0.15);">
            <app-icon name="users" [size]="28" style="color: rgba(255,42,95,0.3);"></app-icon>
          </div>
          <p class="text-muted text-sm">
            {{ hasActiveFilters() ? 'Không có diễn viên nào khớp bộ lọc đang chọn' : 'Chưa có diễn viên nào trong vùng này' }}
          </p>
          <button (click)="onAddActor()" class="btn-primary px-6 py-2.5 text-sm flex items-center gap-2">
            <app-icon name="plus" [size]="16"></app-icon> Thêm Diễn Viên
          </button>
        </div>
      }

      <!-- Optional Filmography Panel (toggled when clicking film count on an Actor Card) -->
      @if (store.activeActor(); as actor) {
        <div class="flex flex-col gap-4 pt-2">
          <div class="flex items-center gap-2">
            <div class="flex-1 h-px" style="background:linear-gradient(90deg,rgba(255,42,95,0.3),transparent);"></div>
            <span class="text-xs text-muted tracking-widest uppercase px-2">Phim của {{ actor.name }}</span>
            <div class="flex-1 h-px" style="background:linear-gradient(270deg,rgba(157,0,196,0.3),transparent);"></div>
            <button (click)="store.setActiveActor(null)"
                    title="Đóng danh sách phim"
                    class="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-white cursor-pointer">
              <app-icon name="x" [size]="14"></app-icon>
            </button>
          </div>

          @if (store.activeActorCards().length > 0) {
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              @for (card of store.activeActorCards(); track card.id) {
                <div class="glass-card-hover relative flex flex-col p-4 gap-3 group">
                  @if (card.images[0]; as poster) {
                    <div class="relative w-full h-32 rounded-xl overflow-hidden cursor-pointer"
                         (click)="store.openLightbox([poster], 0)">
                      <img [src]="poster.url" [alt]="card.title"
                           class="w-full h-full object-cover" (error)="onImgError($event)" />
                    </div>
                  }
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h4 class="font-display font-semibold text-sm text-white truncate">{{ card.title }}</h4>
                      @if (card.categoryName) {
                        <span class="text-[11px]" style="color:rgba(255,42,95,0.8);">{{ card.categoryName }}</span>
                      }
                    </div>
                    @if (!store.deleteMode()) {
                      <button (click)="onEditCard(card)"
                              class="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white cursor-pointer">
                        <app-icon name="edit" [size]="13"></app-icon>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="glass-card p-6 text-center">
              <p class="text-xs text-muted">Chưa có phim nào của diễn viên {{ actor.name }}</p>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ActorsViewComponent {
  store = inject(StoreService);
  brokenAvatars = signal<Set<string>>(new Set());

  isActorMediaActive(actorId: string): boolean {
    const am = this.store.activeMedia();
    return am?.targetType === 'actor' && am.targetId === actorId;
  }

  onActorCardClick(actorId: string) {
    if (this.store.deleteMode()) {
      this.store.toggleDeleteSelection('actor', actorId);
      return;
    }
    this.store.activeMedia.set({ targetType: 'actor', targetId: actorId, panel: 'links' });
    this.store.scrollToMediaPanel();
  }

  isActorPanel(actorId: string, panel: 'images' | 'links'): boolean {
    const am = this.store.activeMedia();
    return am?.targetType === 'actor' && am.targetId === actorId && am.panel === panel;
  }

  hasActiveFilters(): boolean {
    return (
      this.store.selectedActorTagIds().length > 0 ||
      this.store.selectedActorCategoryIds().length > 0
    );
  }

  isActorTagSelected(id: string): boolean {
    return this.store.selectedActorTagIds().includes(id);
  }

  isActorCatSelected(id: string): boolean {
    return this.store.selectedActorCategoryIds().includes(id);
  }

  hasValidAvatar(actor: Actor): boolean {
    return !!actor.avatarUrl && !this.brokenAvatars().has(actor.id);
  }

  markAvatarBroken(actorId: string) {
    this.brokenAvatars.update((set) => {
      const next = new Set(set);
      next.add(actorId);
      return next;
    });
  }

  getFilmCount(actorId: string): number {
    return this.store.allCards().filter((c) => c.actors.some((a) => a.id === actorId)).length;
  }

  getActorFilmCategories(actorId: string) {
    const seen = new Map<string, { id: string; name: string; regionId: string }>();
    for (const card of this.store.allCards()) {
      if (card.actors.some((a) => a.id === actorId) && !seen.has(card.categoryId)) {
        seen.set(card.categoryId, {
          id: card.categoryId,
          name: card.categoryName ?? '',
          regionId: card.regionId,
        });
      }
    }
    return Array.from(seen.values());
  }

  onAddActor() {
    this.store.openModal({ type: 'add-actor', title: 'Thêm Diễn Viên Mới' });
  }

  onEditActor(actor: Actor) {
    this.store.openModal({ type: 'edit-actor', title: 'Chỉnh Sửa Diễn Viên', actor });
  }

  onAddActorTag() {
    this.store.openModal({ type: 'add-actor-tag', title: 'Thêm Thể Loại Diễn Viên' });
  }

  onRenameTag(id: string, name: string, e: Event) {
    e.stopPropagation();
    this.store.openModal({
      type: 'edit-actor-tag',
      title: 'Đổi Tên Thể Loại Diễn Viên',
      entityId: id,
      initialValue: name,
    });
  }

  onEditCard(card: Card) {
    this.store.openModal({ type: 'edit-card', title: 'Chỉnh Sửa Phim', card });
  }

  onImgError(e: Event) {
    (e.target as HTMLImageElement).style.display = 'none';
  }
}
