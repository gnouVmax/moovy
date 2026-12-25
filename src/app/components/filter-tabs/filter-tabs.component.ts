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
          <div class="relative group flex items-center">
            <button
              [id]="'region-tab-' + region.id"
              (click)="store.setActiveRegion(region.id)"
              class="relative px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap"
              [style]="store.activeRegion()?.id === region.id
                ? 'background: linear-gradient(135deg,#ff2a5f,#9d00c4); color: white; box-shadow: 0 0 20px rgba(255,42,95,0.35); font-family: Outfit, sans-serif;'
                : 'color: rgba(255,255,255,0.45); font-family: Outfit, sans-serif;'">
              {{ region.name }}
            </button>
            <button
              (click)="onDeleteRegion(region.id, $event)"
              class="absolute -top-1 -right-1 w-5 h-5 rounded-full transition-all duration-200 flex items-center justify-center z-20 cursor-pointer"
              [style.opacity]="store.deleteMode() ? '1' : ''"
              [class.opacity-0]="!store.deleteMode()"
              [class.group-hover:opacity-100]="!store.deleteMode()"
              style="background: #ff2a5f; border: 1.5px solid #0a0a0a; box-shadow: 0 2px 6px rgba(0,0,0,0.5);">
              <app-icon name="x" [size]="10" style="color:white;"></app-icon>
            </button>

          </div>
        }
      </div>
      <button id="add-region-btn" (click)="onAddRegion()"
              class="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300"
              style="background: rgba(255,42,95,0.08); border: 1px solid rgba(255,42,95,0.2); color: rgba(255,42,95,0.8); font-family: Outfit, sans-serif;"
              onmouseenter="this.style.background='rgba(255,42,95,0.15)'; this.style.color='#ff2a5f';"
              onmouseleave="this.style.background='rgba(255,42,95,0.08)'; this.style.color='rgba(255,42,95,0.8)';">
        <app-icon name="plus" [size]="14"></app-icon>
        Thêm Vùng
      </button>
    </div>
  `,
})
export class FilterTabsComponent {
  store = inject(StoreService);
  onAddRegion() { this.store.openModal({ type: 'add-region', title: 'Thêm Vùng Mới' }); }
  onDeleteRegion(id: string, e: Event) {
    e.stopPropagation();
    const region = this.store.regions().find(r => r.id === id);
    if (!region) return;
    if (region.categories.length === 0) { this.store.deleteRegion(id); }
    else {
      this.store.openModal({ type: 'confirm-delete', title: 'Xóa Vùng',
        message: `"${region.name}" chứa ${region.categories.length} thể loại. Xóa tất cả?`,
        onConfirm: () => this.store.deleteRegion(id) });
    }
  }
}
