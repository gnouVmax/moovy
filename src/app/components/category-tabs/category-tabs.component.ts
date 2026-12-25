import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex items-center gap-3 flex-wrap">
      @if (store.activeRegion(); as region) {
        <div class="flex items-center gap-1.5 p-0.5 rounded-2xl flex-wrap"
             style="background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.06);">
          @for (cat of region.categories; track cat.id) {
            <div class="relative group flex items-center">
              <button [id]="'cat-tab-' + cat.id" (click)="store.setActiveCategory(cat.id)"
                      class="relative px-4 py-1.5 rounded-xl text-xs font-medium transition-all duration-300 whitespace-nowrap"
                      [style]="store.activeCategory()?.id === cat.id
                        ? 'background: rgba(255,42,95,0.15); color: #ff2a5f; border: 1px solid rgba(255,42,95,0.3);'
                        : 'color: rgba(255,255,255,0.35); border: 1px solid transparent;'">
                {{ cat.name }}
              </button>
              <button (click)="onDeleteCategory(cat.id, $event)"
                      class="absolute -top-1 -right-1 w-4 h-4 rounded-full transition-all duration-200 flex items-center justify-center z-20 cursor-pointer"
                      [style.opacity]="store.deleteMode() ? '1' : ''"
                      [class.opacity-0]="!store.deleteMode()"
                      [class.group-hover:opacity-100]="!store.deleteMode()"
                      style="background: #ff2a5f; border: 1px solid #0a0a0a; box-shadow: 0 2px 6px rgba(0,0,0,0.5);">
                <app-icon name="x" [size]="8" style="color:white;"></app-icon>
              </button>
            </div>
          }
          @if (region.categories.length === 0) {
            <span class="px-4 py-1.5 text-xs italic" style="color:rgba(255,255,255,0.2);">Chưa có thể loại nào</span>
          }
        </div>
        <button id="add-category-btn" (click)="onAddCategory()"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-300"
                style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.35);"
                onmouseenter="this.style.color='rgba(255,255,255,0.7)'; this.style.borderColor='rgba(255,42,95,0.25)';"
                onmouseleave="this.style.color='rgba(255,255,255,0.35)'; this.style.borderColor='rgba(255,255,255,0.08)';">
          <app-icon name="plus" [size]="12"></app-icon>
          Thêm Thể Loại
        </button>
      }
    </div>
  `,
})
export class CategoryTabsComponent {
  store = inject(StoreService);
  onAddCategory() { this.store.openModal({ type: 'add-category', title: 'Thêm Thể Loại Mới' }); }
  onDeleteCategory(id: string, e: Event) {
    e.stopPropagation();
    const cat = this.store.activeRegion()?.categories.find(c => c.id === id);
    if (!cat) return;
    if (cat.cards.length === 0) { this.store.deleteCategory(id); }
    else {
      this.store.openModal({ type: 'confirm-delete', title: 'Xóa Thể Loại',
        message: `"${cat.name}" chứa ${cat.cards.length} thẻ. Xóa tất cả?`,
        onConfirm: () => this.store.deleteCategory(id) });
    }
  }
}
