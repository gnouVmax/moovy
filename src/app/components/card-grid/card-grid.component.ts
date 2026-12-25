import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { Card } from '../../models/media.models';

@Component({
  selector: 'app-card-grid',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-col gap-4">
      @if (store.activeRegion(); as region) {
        @if (region.categories.length > 0) {
          @if (store.filteredActiveCards().length > 0) {
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              @for (card of store.filteredActiveCards(); track card.id) {
                <div [id]="'card-' + card.id"
                     (click)="onCardClick(card.id)"
                     class="glass-card-hover relative flex flex-col p-4 gap-3 group cursor-pointer"
                     [style]="store.deleteMode() && store.isSelectedForDelete('card', card.id)
                       ? 'border-color:#ff2a5f; box-shadow:0 0 20px rgba(255,42,95,0.25);'
                       : (isCardPanelActive(card.id) ? 'border-color: rgba(255,42,95,0.45); box-shadow: 0 0 18px rgba(255,42,95,0.18);' : '')">
                  <div class="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                       style="background: linear-gradient(90deg, #ff2a5f, transparent);"></div>

                  @if (store.deleteMode()) {
                    <button (click)="store.toggleDeleteSelection('card', card.id, $event)"
                            title="Chọn để xóa phim"
                            class="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center z-20 cursor-pointer text-xs font-bold transition-all"
                            [style]="store.isSelectedForDelete('card', card.id)
                              ? 'background:#ff2a5f; border:2px solid white; color:white;'
                              : 'background:#1a151c; border:2px solid rgba(255,42,95,0.7); color:transparent;'">
                      ✓
                    </button>
                  }

                  <!-- Fixed Poster Frame (always present so cards align evenly & ready for poster) -->
                  <div class="relative w-full h-36 rounded-xl overflow-hidden flex items-center justify-center"
                       style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06);">
                    @if (card.images[0]; as poster) {
                      <img [src]="poster.url" [alt]="card.title"
                           title="Nhấn để xem Link & Ghi chú · Nhấn đúp để phóng to ảnh"
                           (dblclick)="onPosterDblClick(poster, $event)"
                           class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                           (error)="onImgError($event)" />
                    } @else {
                      <div class="flex flex-col items-center justify-center gap-1.5 text-center px-3"
                           style="color:rgba(255,255,255,0.22);">
                        <app-icon name="image" [size]="24"></app-icon>
                        <span class="text-[11px]">Chưa có ảnh bìa</span>
                      </div>
                    }
                  </div>

                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h3 class="font-display font-semibold text-base leading-tight text-white truncate">{{ card.title }}</h3>
                      <div class="flex items-center gap-2.5 mt-1.5 flex-wrap">
                        <span class="text-xs text-muted flex items-center gap-1">
                          <app-icon name="image" [size]="12"></app-icon>{{ card.moments.length }} ghi chú
                        </span>
                        @if (store.selectedCategoryIds().length !== 1 && card.categoryName) {
                          <span class="text-[11px] px-2 py-0.5 rounded-full"
                                style="background:rgba(255,42,95,0.1); color:rgba(255,42,95,0.8);">
                            {{ card.categoryName }}
                          </span>
                        }
                      </div>
                    </div>
                    @if (!store.deleteMode()) {
                      <button (click)="onEditCard(card, $event)"
                              title="Chỉnh sửa phim"
                              class="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer flex-shrink-0"
                              style="color: rgba(255,255,255,0.5);"
                              onmouseenter="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white';"
                              onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,255,255,0.5)';">
                        <app-icon name="edit" [size]="13"></app-icon>
                      </button>
                    }
                  </div>

                  <!-- Actor Chips -->
                  @if (card.actors.length > 0) {
                    <div class="flex items-center gap-1.5 flex-wrap">
                      @for (actor of card.actors; track actor.id) {
                        <button (click)="onActorChipClick(actor.id, $event)"
                                title="Xem hồ sơ diễn viên {{ actor.name }}"
                                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] transition-all duration-150 cursor-pointer"
                                style="background:rgba(157,0,196,0.14); border:1px solid rgba(157,0,196,0.28); color:#d8b4fe;"
                                onmouseenter="this.style.background='rgba(157,0,196,0.3)'; this.style.color='white';"
                                onmouseleave="this.style.background='rgba(157,0,196,0.14)'; this.style.color='#d8b4fe';">
                          <app-icon name="user" [size]="10"></app-icon>
                          {{ actor.name }}
                        </button>
                      }
                    </div>
                  }

                  <div class="flex gap-2 mt-auto pt-1">
                    @if (card.links[0]; as filmLink) {
                      <a [href]="filmLink.href" target="_blank" rel="noopener"
                         (click)="$event.stopPropagation()"
                         class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                         style="background: rgba(255,42,95,0.12); border: 1px solid rgba(255,42,95,0.28); color: #ff6b8f;"
                         onmouseenter="this.style.background='linear-gradient(135deg,#ff2a5f,#9d00c4)'; this.style.color='white';"
                         onmouseleave="this.style.background='rgba(255,42,95,0.12)'; this.style.color='#ff6b8f';">
                        <app-icon name="external-link" [size]="13"></app-icon>
                        Mở Link
                      </a>
                    }
                    <button [id]="'view-links-' + card.id" (click)="openLinksPanel(card.id, $event)"
                            class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                            [style]="isCardPanelActive(card.id)
                              ? 'background: linear-gradient(135deg,#9d00c4,#ff2a5f); color: white;'
                              : 'background: rgba(157,0,196,0.08); border: 1px solid rgba(157,0,196,0.2); color: rgba(192,132,252,0.9);'">
                      <app-icon name="image" [size]="13"></app-icon>
                      Ghi chú ({{ card.moments.length }})
                    </button>
                  </div>
                </div>
              }
              <button id="add-card-btn" (click)="onAddCard()"
                      class="glass-card flex flex-col items-center justify-center gap-3 p-5 min-h-[260px] transition-all duration-300 cursor-pointer"
                      style="border-style: dashed; border-color: rgba(255,42,95,0.15);"
                      onmouseenter="this.style.borderColor='rgba(255,42,95,0.4)'; this.style.background='rgba(255,42,95,0.05)';"
                      onmouseleave="this.style.borderColor='rgba(255,42,95,0.15)'; this.style.background='rgba(20,20,20,0.6)';">
                <div class="w-10 h-10 rounded-full flex items-center justify-center"
                     style="background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2);">
                  <app-icon name="plus" [size]="20" style="color: rgba(255,42,95,0.6);"></app-icon>
                </div>
                <span class="text-sm font-medium" style="color: rgba(255,42,95,0.6); font-family: 'Outfit', sans-serif;">Thêm Phim</span>
              </button>
            </div>
          } @else {
            <div class="flex flex-col items-center justify-center py-20 gap-4">
              <div class="w-16 h-16 rounded-2xl flex items-center justify-center"
                   style="background: rgba(255,42,95,0.06); border: 1px solid rgba(255,42,95,0.15);">
                <app-icon name="film" [size]="32" style="color: rgba(255,42,95,0.3);"></app-icon>
              </div>
              <p class="text-muted text-sm">
                {{ store.selectedFilmActorTagIds().length > 0
                  ? 'Không có phim nào khớp bộ lọc đang chọn'
                  : 'Chưa có phim nào' }}
              </p>
              <button (click)="onAddCard()" class="btn-primary px-6 py-2.5 text-sm flex items-center gap-2">
                <app-icon name="plus" [size]="16"></app-icon> Thêm Phim Mới
              </button>
            </div>
          }
        } @else {
          <div class="flex flex-col items-center justify-center py-20">
            <p class="text-muted text-sm">Tạo ít nhất một thể loại để bắt đầu thêm phim</p>
          </div>
        }
      }
    </div>
  `,
})
export class CardGridComponent {
  store = inject(StoreService);

  isCardPanelActive(cardId: string): boolean {
    const am = this.store.activeMedia();
    return am?.targetType === 'card' && am.targetId === cardId;
  }

  onCardClick(cardId: string) {
    if (this.store.deleteMode()) {
      this.store.toggleDeleteSelection('card', cardId);
      return;
    }
    this.store.openPanel(cardId, 'links', true);
  }

  openLinksPanel(cardId: string, e: Event) {
    e.stopPropagation();
    if (this.isCardPanelActive(cardId)) this.store.closePanel();
    else this.store.openPanel(cardId, 'links', true);
  }

  onPosterDblClick(poster: any, e: Event) {
    e.stopPropagation();
    this.store.openLightbox([poster], 0);
  }

  onActorChipClick(actorId: string, e: Event) {
    e.stopPropagation();
    this.store.openActorProfile(actorId);
  }

  onAddCard() {
    this.store.openModal({ type: 'add-card', title: 'Thêm Phim Mới' });
  }

  onEditCard(card: Card, e: Event) {
    e.stopPropagation();
    this.store.openModal({ type: 'edit-card', title: 'Chỉnh Sửa Phim', card });
  }

  onImgError(e: Event) {
    (e.target as HTMLImageElement).style.display = 'none';
  }
}
