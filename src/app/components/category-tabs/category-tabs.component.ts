import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';
import { Category } from '../../models/media.models';

@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-col gap-3">
      <!-- Row 1: Multi-select Film Categories -->
      <div class="flex items-center gap-2.5 flex-wrap">
        @if (store.activeRegion(); as region) {
          <div class="flex items-center gap-1.5 p-0.5 rounded-2xl flex-wrap"
               style="background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.06);">
            <button (click)="store.clearCategoryFilter()"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer"
                    [style]="store.selectedCategoryIds().length === 0
                      ? 'background: rgba(255,42,95,0.15); color: #ff2a5f; border: 1px solid rgba(255,42,95,0.3);'
                      : 'color: rgba(255,255,255,0.4); border: 1px solid transparent;'">
              Tất cả
            </button>

            @for (cat of region.categories; track cat.id) {
              <div class="relative flex items-center">
                <button [id]="'cat-tab-' + cat.id"
                        (click)="store.toggleCategoryFilter(cat.id)"
                        (dblclick)="onEditCategory(cat, $event)"
                        title="Bấm để chọn/bỏ chọn (chọn được nhiều thể loại). Nhấn đúp để đổi tên"
                        class="relative px-4 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer"
                        [style]="isCatSelected(cat.id)
                          ? 'background: rgba(255,42,95,0.15); color: #ff2a5f; border: 1px solid rgba(255,42,95,0.3);'
                          : 'color: rgba(255,255,255,0.4); border: 1px solid transparent;'">
                  {{ cat.name }}
                </button>
                @if (store.deleteMode()) {
                  <button (click)="store.toggleDeleteSelection('category', cat.id, $event)"
                          title="Chọn để xóa thể loại"
                          class="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center z-20 cursor-pointer text-[9px] font-bold transition-all"
                          [style]="store.isSelectedForDelete('category', cat.id)
                            ? 'background:#ff2a5f; border:1px solid white; color:white;'
                            : 'background:#1a151c; border:1px solid rgba(255,42,95,0.7); color:transparent;'">
                    ✓
                  </button>
                }
              </div>
            }
          </div>

          <button id="add-category-btn" (click)="onAddCategory()"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer"
                  style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.45);"
                  onmouseenter="this.style.color='rgba(255,255,255,0.85)'; this.style.borderColor='rgba(255,42,95,0.3)';"
                  onmouseleave="this.style.color='rgba(255,255,255,0.45)'; this.style.borderColor='rgba(255,255,255,0.08)';">
            <app-icon name="plus" [size]="12"></app-icon>
            Thêm Thể Loại
          </button>

          @if (store.activeCategory(); as activeCat) {
            <button (click)="onEditCategory(activeCat, $event)"
                    title="Đổi tên thể loại đang chọn"
                    class="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer flex-shrink-0"
                    style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.5);"
                    onmouseenter="this.style.color='white'; this.style.borderColor='rgba(255,255,255,0.2)';"
                    onmouseleave="this.style.color='rgba(255,255,255,0.5)'; this.style.borderColor='rgba(255,255,255,0.08)';">
              <app-icon name="edit" [size]="13"></app-icon>
            </button>
          }
        }
      </div>

      <!-- Row 2: Multi-select Actor Tags (auto-linked via actors in films) -->
      @if (store.actorTags().length > 0) {
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] text-muted mr-1">Lọc theo thể loại diễn viên:</span>
          <button (click)="store.clearFilmActorTagFilter()"
                  class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all duration-150 cursor-pointer"
                  [style]="store.selectedFilmActorTagIds().length === 0
                    ? 'background:rgba(255,42,95,0.18); border:1px solid rgba(255,42,95,0.38); color:#ff6b8f;'
                    : 'background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); color:rgba(255,255,255,0.45);'">
            Tất cả
          </button>
          @for (tag of store.actorTags(); track tag.id) {
            <button (click)="store.toggleFilmActorTagFilter(tag.id)"
                    class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all duration-150 cursor-pointer"
                    [style]="isFilmTagSelected(tag.id)
                      ? 'background:linear-gradient(135deg,#ff2a5f,#9d00c4); color:white;'
                      : (isTagSuggested(tag.id)
                          ? 'background:rgba(157,0,196,0.16); border:1px solid rgba(157,0,196,0.35); color:#e9d5ff;'
                          : 'background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); color:rgba(255,255,255,0.35);')">
              #{{ tag.name }}
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class CategoryTabsComponent {
  store = inject(StoreService);

  isCatSelected(id: string): boolean {
    return this.store.selectedCategoryIds().includes(id);
  }

  isFilmTagSelected(id: string): boolean {
    return this.store.selectedFilmActorTagIds().includes(id);
  }

  isTagSuggested(id: string): boolean {
    return this.store.suggestedFilmActorTagIds().has(id);
  }

  onAddCategory() {
    this.store.openModal({ type: 'add-category', title: 'Thêm Thể Loại Phim' });
  }

  onEditCategory(category: Category, e: Event) {
    e.stopPropagation();
    this.store.openModal({
      type: 'edit-category',
      title: 'Đổi Tên Thể Loại Phim',
      entityId: category.id,
      initialValue: category.name,
    });
  }
}
