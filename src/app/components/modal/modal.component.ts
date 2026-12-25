import { Component, inject, signal, HostListener } from '@angular/core';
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
        <div class="modal-content" (click)="$event.stopPropagation()">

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
                <button (click)="store.closeModal()" class="flex-1 py-2.5 rounded-xl text-sm font-medium btn-ghost">Hủy</button>
                <button (click)="store.confirmModal()"
                        class="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 text-white"
                        style="background:linear-gradient(135deg,#ff2a5f,#c0144a);"
                        onmouseenter="this.style.boxShadow='0 0 20px rgba(255,42,95,0.4)';"
                        onmouseleave="this.style.boxShadow='none';">Xóa</button>
              </div>
            </div>
          }

          @if (store.modal().type === 'add-region' || store.modal().type === 'add-category' || store.modal().type === 'add-card') {
            <div class="flex flex-col gap-6">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                     style="background:linear-gradient(135deg,rgba(255,42,95,0.15),rgba(157,0,196,0.15)); border:1px solid rgba(255,42,95,0.25);">
                  <app-icon name="plus" [size]="20" style="color:#ff2a5f;"></app-icon>
                </div>
                <h2 class="font-display font-bold text-lg text-white">{{ store.modal().title }}</h2>
              </div>
              <input class="input-glass px-4 py-3 text-sm w-full"
                     [placeholder]="getPlaceholder()"
                     [(ngModel)]="inputValue"
                     (keyup.enter)="submitAdd()" />
              <div class="flex gap-3">
                <button (click)="store.closeModal()" class="flex-1 py-2.5 rounded-xl text-sm btn-ghost">Hủy</button>
                <button (click)="submitAdd()" class="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-primary">Thêm</button>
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

  getPlaceholder() {
    const t = this.store.modal().type;
    if (t === 'add-region') return 'Tên vùng (vd: Châu Á, Châu Mỹ...)';
    if (t === 'add-category') return 'Tên thể loại (vd: Hành Động, Tình Cảm...)';
    return 'Tên phim / series...';
  }

  submitAdd() {
    if (!this.inputValue.trim()) return;
    const type = this.store.modal().type;
    if (type === 'add-region') this.store.addRegion(this.inputValue);
    else if (type === 'add-category') this.store.addCategory(this.inputValue);
    else if (type === 'add-card') this.store.addCard(this.inputValue);
    this.inputValue = '';
    this.store.closeModal();
  }

  onBackdropClick() { this.inputValue = ''; this.store.closeModal(); }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.store.modal().type) { this.inputValue = ''; this.store.closeModal(); }
  }
}
