import { Component, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/icon.component';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-lightbox',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    @if (store.lightboxOpen()) {
      <div class="modal-backdrop" (click)="store.closeLightbox()">
        <div class="relative w-full h-full flex items-center justify-center p-4" (click)="$event.stopPropagation()">
          <button (click)="store.closeLightbox()"
                  class="absolute top-4 right-4 z-50 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200"
                  style="background:rgba(255,255,255,0.08); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.12); color:rgba(255,255,255,0.8);"
                  onmouseenter="this.style.background='rgba(255,42,95,0.2)'; this.style.color='#ff2a5f';"
                  onmouseleave="this.style.background='rgba(255,255,255,0.08)'; this.style.color='rgba(255,255,255,0.8)';">
            <app-icon name="x" [size]="20"></app-icon>
          </button>
          <div class="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-xs font-medium z-50"
               style="background:rgba(0,0,0,0.5); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.1); color:rgba(255,255,255,0.6);">
            {{ store.lightboxIndex() + 1 }} / {{ store.lightboxImages().length }}
          </div>
          @if (store.lightboxImages().length > 1) {
            <button (click)="store.lightboxPrev()"
                    class="absolute left-4 z-50 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200"
                    style="background:rgba(255,255,255,0.06); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.1); color:rgba(255,255,255,0.7);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.15)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='rgba(255,255,255,0.06)'; this.style.color='rgba(255,255,255,0.7)';">
              <app-icon name="chevron-left" [size]="24"></app-icon>
            </button>
            <button (click)="store.lightboxNext()"
                    class="absolute right-4 z-50 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200"
                    style="background:rgba(255,255,255,0.06); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.1); color:rgba(255,255,255,0.7);"
                    onmouseenter="this.style.background='rgba(255,42,95,0.15)'; this.style.color='#ff2a5f';"
                    onmouseleave="this.style.background='rgba(255,255,255,0.06)'; this.style.color='rgba(255,255,255,0.7)';">
              <app-icon name="chevron-right" [size]="24"></app-icon>
            </button>
          }
          <div class="relative max-w-5xl max-h-[85vh] w-full flex items-center justify-center">
            @if (currentImage(); as img) {
              <img [src]="img.url" [alt]="img.caption || 'Image'"
                   class="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-xl"
                   style="box-shadow: 0 0 80px rgba(0,0,0,0.8), 0 0 40px rgba(255,42,95,0.1);"
                   (error)="onImgError($event)" />
              @if (img.caption) {
                <div class="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm text-muted whitespace-nowrap">{{ img.caption }}</div>
              }
            }
          </div>
          @if (store.lightboxImages().length > 1) {
            <div class="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 max-w-sm overflow-x-auto pb-1">
              @for (img of store.lightboxImages(); track img.id; let i = $index) {
                <button (click)="store.lightboxIndex.set(i)"
                        class="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden transition-all duration-200"
                        [style]="store.lightboxIndex()===i ? 'border:2px solid #ff2a5f; opacity:1;' : 'border:2px solid transparent; opacity:0.45;'">
                  <img [src]="img.url" class="w-full h-full object-cover" (error)="onImgError($event)" />
                </button>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class LightboxComponent {
  store = inject(StoreService);
  currentImage() { return this.store.lightboxImages()[this.store.lightboxIndex()] ?? null; }
  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (!this.store.lightboxOpen()) return;
    if (e.key === 'ArrowRight') this.store.lightboxNext();
    if (e.key === 'ArrowLeft') this.store.lightboxPrev();
    if (e.key === 'Escape') this.store.closeLightbox();
  }
  onImgError(e: Event) { (e.target as HTMLImageElement).style.display = 'none'; }
}
