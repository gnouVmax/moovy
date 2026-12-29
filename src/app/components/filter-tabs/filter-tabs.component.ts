import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-filter-tabs',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex items-center gap-3 flex-wrap">
      <div class="flex items-center gap-2 p-1 rounded-full flex-wrap"
           style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,42,95,0.1);">
        @for (region of store.regions(); track region.id) {
          <div class="relative flex items-center">
            <button
              [id]="'region-tab-' + region.id"
              (click)="store.setActiveRegion(region.id)"
              (dblclick)="onRenameRegion(region.id, region.name, $event)"
              title="Nhấn đúp để đổi tên vùng"
              class="relative px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap cursor-pointer"
              [style]="store.activeRegion()?.id === region.id
                ? 'background: linear-gradient(135deg,#ff2a5f,#9d00c4); color: white; box-shadow: 0 0 20px rgba(255,42,95,0.35); font-family: Outfit, sans-serif;'
                : 'color: rgba(255,255,255,0.45); font-family: Outfit, sans-serif;'">
              {{ region.name }}
            </button>
            @if (store.deleteMode()) {
              <button
                (click)="store.toggleDeleteSelection('region', region.id, $event)"
                title="Chọn để xóa vùng này"
                class="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center z-20 cursor-pointer text-[10px] font-bold transition-all"
                [style]="store.isSelectedForDelete('region', region.id)
                  ? 'background:#ff2a5f; border:1.5px solid white; color:white;'
                  : 'background:#1a151c; border:1.5px solid rgba(255,42,95,0.7); color:transparent;'">
                ✓
              </button>
            }
          </div>
        }
      </div>
      <button id="add-region-btn" (click)="onAddRegion()"
              class="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 cursor-pointer bg-[#ff2a5f]/10 border border-[#ff2a5f]/20 text-[#ff2a5f]/80 hover:bg-[#ff2a5f]/20 hover:text-[#ff2a5f]"
              style="font-family: Outfit, sans-serif;">
        <app-icon name="plus" [size]="14"></app-icon>
        Thêm Vùng
      </button>
      @if (store.activeRegion(); as activeReg) {
        <button (click)="onRenameRegion(activeReg.id, activeReg.name, $event)"
                title="Đổi tên vùng đang chọn"
                class="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer flex-shrink-0 bg-white/[0.04] border border-white/[0.08] text-white/50 hover:text-white hover:border-[#ff2a5f]/40">
          <app-icon name="edit" [size]="14"></app-icon>
        </button>
      }
    </div>
  `,
})
export class FilterTabsComponent {
  store = inject(StoreService);

  onAddRegion() {
    this.store.openModal({ type: 'add-region', title: 'Thêm Vùng Mới' });
  }

  onRenameRegion(id: string, name: string, e: Event) {
    e.stopPropagation();
    this.store.openModal({
      type: 'edit-region',
      title: 'Đổi Tên Vùng',
      entityId: id,
      initialValue: name,
    });
  }
}
