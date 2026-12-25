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
    <div>
      @if (store.activeCategory(); as cat) {
        @if (cat.cards.length > 0) {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            @for (card of cat.cards; track card.id) {
              <div [id]="'card-' + card.id" class="glass-card-hover relative flex flex-col p-5 gap-4 group"
                   [style]="store.activeMedia()?.cardId === card.id ? 'border-color: rgba(255,42,95,0.35);' : ''">
                <div class="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                     style="background: linear-gradient(90deg, #ff2a5f, transparent);"></div>
                @if (store.deleteMode()) {
                  <button class="delete-badge" (click)="onDeleteCard(card)">
                    <app-icon name="trash" [size]="10" style="color:white;"></app-icon>
                  </button>
                }
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h3 class="font-display font-semibold text-base leading-tight text-white">{{ card.title }}</h3>
                    <div class="flex items-center gap-3 mt-1.5">
                      <span class="text-xs text-muted flex items-center gap-1">
                        <app-icon name="image" [size]="12"></app-icon>{{ card.images.length }}
                      </span>
                      <span class="text-xs text-muted flex items-center gap-1">
                        <app-icon name="link" [size]="12"></app-icon>{{ card.links.length }}
                      </span>
                    </div>
                  </div>
                  @if (!store.deleteMode()) {
                    <button (click)="onDeleteCard(card)"
                            class="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 flex-shrink-0"
                            style="color: rgba(255,42,95,0.5);"
                            onmouseenter="this.style.background='rgba(255,42,95,0.12)'; this.style.color='#ff2a5f';"
                            onmouseleave="this.style.background='transparent'; this.style.color='rgba(255,42,95,0.5)';">
                      <app-icon name="trash" [size]="14"></app-icon>
                    </button>
                  }
                </div>
                @if (card.images.length > 0) {
                  <div class="grid grid-cols-3 gap-1 rounded-lg overflow-hidden h-16">
                    @for (img of card.images.slice(0,3); track img.id; let i = $index) {
                      <div class="relative overflow-hidden" style="background: rgba(255,255,255,0.04);">
                        <img [src]="img.url" [alt]="img.caption || card.title"
                             class="w-full h-full object-cover opacity-70 hover:opacity-100 transition-opacity"
                             (error)="onImgError($event)" />
                        @if (i === 2 && card.images.length > 3) {
                          <div class="absolute inset-0 flex items-center justify-center text-xs font-bold text-white"
                               style="background: rgba(0,0,0,0.6);">+{{ card.images.length - 3 }}</div>
                        }
                      </div>
                    }
                  </div>
                }
                <div class="flex gap-2 mt-auto">
                  <button [id]="'view-images-' + card.id" (click)="openPanel(card.id, 'images')"
                          class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300"
                          [style]="store.activeMedia()?.cardId === card.id && store.activeMedia()?.panel === 'images'
                            ? 'background: linear-gradient(135deg,#ff2a5f,#9d00c4); color: white;'
                            : 'background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2); color: rgba(255,42,95,0.8);'">
                    <app-icon name="image" [size]="14"></app-icon> Xem Ảnh
                  </button>
                  <button [id]="'view-links-' + card.id" (click)="openPanel(card.id, 'links')"
                          class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-300"
                          [style]="store.activeMedia()?.cardId === card.id && store.activeMedia()?.panel === 'links'
                            ? 'background: linear-gradient(135deg,#9d00c4,#ff2a5f); color: white;'
                            : 'background: rgba(157,0,196,0.08); border: 1px solid rgba(157,0,196,0.2); color: rgba(157,0,196,0.8);'">
                    <app-icon name="link" [size]="14"></app-icon> Xem Link
                  </button>
                </div>
              </div>
            }
            <button id="add-card-btn" (click)="onAddCard()"
                    class="glass-card flex flex-col items-center justify-center gap-3 p-5 min-h-[160px] transition-all duration-300 cursor-pointer"
                    style="border-style: dashed; border-color: rgba(255,42,95,0.15);"
                    onmouseenter="this.style.borderColor='rgba(255,42,95,0.4)'; this.style.background='rgba(255,42,95,0.05)';"
                    onmouseleave="this.style.borderColor='rgba(255,42,95,0.15)'; this.style.background='rgba(20,20,20,0.6)';">
              <div class="w-10 h-10 rounded-full flex items-center justify-center"
                   style="background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2);">
                <app-icon name="plus" [size]="20" style="color: rgba(255,42,95,0.6);"></app-icon>
              </div>
              <span class="text-sm font-medium" style="color: rgba(255,42,95,0.6); font-family: 'Outfit', sans-serif;">Thêm Thẻ</span>
            </button>
          </div>
        } @else {
          <div class="flex flex-col items-center justify-center py-20 gap-4">
            <div class="w-16 h-16 rounded-2xl flex items-center justify-center"
                 style="background: rgba(255,42,95,0.06); border: 1px solid rgba(255,42,95,0.15);">
              <app-icon name="image" [size]="32" style="color: rgba(255,42,95,0.3);"></app-icon>
            </div>
            <p class="text-muted text-sm">Chưa có thẻ nào trong thể loại này</p>
            <button (click)="onAddCard()" class="btn-primary px-6 py-2.5 text-sm flex items-center gap-2">
              <app-icon name="plus" [size]="16"></app-icon> Thêm Thẻ Đầu Tiên
            </button>
          </div>
        }
      } @else {
        <div class="flex flex-col items-center justify-center py-20">
          <p class="text-muted text-sm">Chọn hoặc tạo một thể loại để bắt đầu</p>
        </div>
      }
    </div>
  `,
})
export class CardGridComponent {
  store = inject(StoreService);
  openPanel(cardId: string, panel: 'images' | 'links') {
    const am = this.store.activeMedia();
    if (am?.cardId === cardId && am?.panel === panel) this.store.closePanel();
    else this.store.openPanel(cardId, panel);
  }
  onAddCard() { this.store.openModal({ type: 'add-card', title: 'Thêm Thẻ Mới' }); }
  onDeleteCard(card: Card) {
    const hasContent = card.images.length > 0 || card.links.length > 0;
    if (!hasContent) this.store.deleteCard(card.id);
    else this.store.openModal({ type: 'confirm-delete', title: 'Xóa Thẻ',
      message: `"${card.title}" có ${card.images.length} ảnh và ${card.links.length} link. Xóa không?`,
      onConfirm: () => this.store.deleteCard(card.id) });
  }
  onImgError(e: Event) { (e.target as HTMLImageElement).style.display = 'none'; }
}
