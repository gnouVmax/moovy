import { Injectable, signal, computed, inject, effect } from '@angular/core';
import {
  Region,
  Category,
  Card,
  MediaImage,
  MediaLink,
  ModalState,
  ActiveMedia,
} from '../models/media.models';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { SUPABASE_CONFIG } from '../config/supabase.config';

interface DbCardImage {
  id: string;
  url: string;
  storage_path: string | null;
  caption: string | null;
  created_at: string;
}

interface DbCardLink {
  id: string;
  label: string;
  href: string;
  created_at: string;
}

interface DbCard {
  id: string;
  title: string;
  color: string | null;
  created_at: string;
  film_card_images: DbCardImage[] | null;
  film_card_links: DbCardLink[] | null;
}

interface DbCategory {
  id: string;
  name: string;
  created_at: string;
  film_cards: DbCard[] | null;
}

interface DbRegion {
  id: string;
  name: string;
  created_at: string;
  film_categories: DbCategory[] | null;
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  private supabase = inject(SupabaseService).client;
  private auth = inject(AuthService);

  // ── Core State ──────────────────────────────────────────────────────────────
  regions = signal<Region[]>([]);
  activeRegionId = signal<string | null>(null);
  activeCategoryId = signal<string | null>(null);
  deleteMode = signal<boolean>(false);
  modal = signal<ModalState>({ type: null });
  activeMedia = signal<ActiveMedia | null>(null);
  lightboxImages = signal<MediaImage[]>([]);
  lightboxIndex = signal<number>(0);
  lightboxOpen = signal<boolean>(false);
  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // ── Computed ─────────────────────────────────────────────────────────────────
  activeRegion = computed(() => {
    const id = this.activeRegionId();
    const regs = this.regions();
    if (!id) return regs[0] ?? null;
    return regs.find((r) => r.id === id) ?? regs[0] ?? null;
  });

  activeCategory = computed(() => {
    const region = this.activeRegion();
    if (!region) return null;
    const id = this.activeCategoryId();
    if (!id) return region.categories[0] ?? null;
    return region.categories.find((c) => c.id === id) ?? region.categories[0] ?? null;
  });

  activeCards = computed(() => this.activeCategory()?.cards ?? []);

  activePanelCard = computed(() => {
    const am = this.activeMedia();
    if (!am) return null;
    return this.activeCards().find((c) => c.id === am.cardId) ?? null;
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) {
        this.refreshData();
      } else {
        this.resetState();
      }
    });
  }

  private resetState() {
    this.regions.set([]);
    this.activeRegionId.set(null);
    this.activeCategoryId.set(null);
    this.activeMedia.set(null);
    this.deleteMode.set(false);
    this.lightboxOpen.set(false);
    this.errorMessage.set(null);
  }

  // ── Refresh Tree from Supabase ──────────────────────────────────────────────
  async refreshData() {
    const user = this.auth.user();
    if (!user) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const { data, error } = await this.supabase
        .from('film_regions')
        .select(`
          id,
          name,
          created_at,
          film_categories (
            id,
            name,
            created_at,
            film_cards (
              id,
              title,
              color,
              created_at,
              film_card_images ( id, url, storage_path, caption, created_at ),
              film_card_links ( id, label, href, created_at )
            )
          )
        `)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Failed to load film data from Supabase', error);
        this.errorMessage.set(`Không thể tải dữ liệu: ${error.message}`);
        return;
      }

      const formatted = this._formatTree((data as DbRegion[]) ?? []);
      this.regions.set(formatted);

      if (formatted.length > 0) {
        if (!this.activeRegionId() || !formatted.some((r) => r.id === this.activeRegionId())) {
          this.activeRegionId.set(formatted[0].id);
        }
        const currentRegion =
          formatted.find((r) => r.id === this.activeRegionId()) || formatted[0];
        if (currentRegion.categories.length > 0) {
          if (
            !this.activeCategoryId() ||
            !currentRegion.categories.some((c) => c.id === this.activeCategoryId())
          ) {
            this.activeCategoryId.set(currentRegion.categories[0].id);
          }
        } else {
          this.activeCategoryId.set(null);
        }
      } else {
        this.activeRegionId.set(null);
        this.activeCategoryId.set(null);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private _formatTree(rows: DbRegion[]): Region[] {
    const byCreatedAt = <T extends { created_at: string }>(arr: T[] | null | undefined): T[] =>
      [...(arr ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));

    return byCreatedAt(rows).map((r) => ({
      id: r.id,
      name: r.name,
      categories: byCreatedAt(r.film_categories).map(
        (c): Category => ({
          id: c.id,
          name: c.name,
          cards: byCreatedAt(c.film_cards).map(
            (card): Card => ({
              id: card.id,
              title: card.title,
              color: card.color ?? '#ff2a5f',
              images: byCreatedAt(card.film_card_images).map(
                (img): MediaImage => ({
                  id: img.id,
                  url: img.url,
                  storagePath: img.storage_path,
                  caption: img.caption ?? undefined,
                })
              ),
              links: byCreatedAt(card.film_card_links).map(
                (link): MediaLink => ({
                  id: link.id,
                  label: link.label,
                  href: link.href,
                })
              ),
            })
          ),
        })
      ),
    }));
  }

  // ── Seed Sample Data for New Users ──────────────────────────────────────────
  async seedSampleData() {
    const user = this.auth.user();
    if (!user) return;
    this.loading.set(true);
    try {
      const { data: region, error: rErr } = await this.supabase
        .from('film_regions')
        .insert({ user_id: user.id, name: 'Châu Á' })
        .select('id')
        .single();
      if (rErr || !region) return;

      const { data: cat, error: cErr } = await this.supabase
        .from('film_categories')
        .insert({ user_id: user.id, region_id: region.id, name: 'Tình Cảm' })
        .select('id')
        .single();
      if (cErr || !cat) return;

      const { data: card, error: cardErr } = await this.supabase
        .from('film_cards')
        .insert({
          user_id: user.id,
          category_id: cat.id,
          title: 'Your Name',
          color: '#ff2a5f',
        })
        .select('id')
        .single();
      if (cardErr || !card) return;

      await this.supabase.from('film_card_links').insert({
        user_id: user.id,
        card_id: card.id,
        label: 'IMDB',
        href: 'https://www.imdb.com/title/tt5311514/',
      });

      await this.refreshData();
    } finally {
      this.loading.set(false);
    }
  }

  // ── Region ────────────────────────────────────────────────────────────────────
  setActiveRegion(id: string) {
    this.activeRegionId.set(id);
    const region = this.regions().find((r) => r.id === id);
    this.activeCategoryId.set(region?.categories[0]?.id ?? null);
    this.activeMedia.set(null);
  }

  async addRegion(name: string) {
    const user = this.auth.user();
    if (!user || !name.trim()) return;

    const { data, error } = await this.supabase
      .from('film_regions')
      .insert({ user_id: user.id, name: name.trim() })
      .select('id')
      .single();

    if (error) {
      console.error('Failed to add region', error);
      this.errorMessage.set(`Không thể thêm vùng: ${error.message}`);
      return;
    }

    if (data?.id) {
      this.activeRegionId.set(data.id);
      this.activeCategoryId.set(null);
    }
    await this.refreshData();
  }

  async deleteRegion(id: string) {
    const region = this.regions().find((r) => r.id === id);
    const storagePaths =
      region?.categories
        .flatMap((c) => c.cards)
        .flatMap((card) => card.images)
        .map((img) => img.storagePath)
        .filter((p): p is string => !!p) ?? [];

    if (storagePaths.length > 0) {
      await this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove(storagePaths);
    }

    const { error } = await this.supabase.from('film_regions').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete region', error);
      this.errorMessage.set(`Không thể xóa vùng: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  async renameRegion(id: string, name: string) {
    if (!name.trim()) return;
    const { error } = await this.supabase
      .from('film_regions')
      .update({ name: name.trim() })
      .eq('id', id);
    if (error) {
      console.error('Failed to rename region', error);
      return;
    }
    await this.refreshData();
  }

  // ── Category ──────────────────────────────────────────────────────────────────
  setActiveCategory(id: string) {
    this.activeCategoryId.set(id);
    this.activeMedia.set(null);
  }

  async addCategory(name: string) {
    const user = this.auth.user();
    const regionId = this.activeRegion()?.id;
    if (!user || !regionId || !name.trim()) return;

    const { data, error } = await this.supabase
      .from('film_categories')
      .insert({ user_id: user.id, region_id: regionId, name: name.trim() })
      .select('id')
      .single();

    if (error) {
      console.error('Failed to add category', error);
      this.errorMessage.set(`Không thể thêm thể loại: ${error.message}`);
      return;
    }

    if (data?.id) {
      this.activeCategoryId.set(data.id);
    }
    await this.refreshData();
  }

  async deleteCategory(id: string) {
    const cat = this.activeRegion()?.categories.find((c) => c.id === id);
    const storagePaths =
      cat?.cards
        .flatMap((card) => card.images)
        .map((img) => img.storagePath)
        .filter((p): p is string => !!p) ?? [];

    if (storagePaths.length > 0) {
      await this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove(storagePaths);
    }

    const { error } = await this.supabase.from('film_categories').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete category', error);
      this.errorMessage.set(`Không thể xóa thể loại: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  // ── Card ─────────────────────────────────────────────────────────────────────
  async addCard(title: string) {
    const user = this.auth.user();
    const catId = this.activeCategory()?.id;
    if (!user || !catId || !title.trim()) return;

    const colors = ['#ff2a5f', '#9d00c4'];
    const color = colors[Math.floor(Math.random() * colors.length)];

    const { error } = await this.supabase.from('film_cards').insert({
      user_id: user.id,
      category_id: catId,
      title: title.trim(),
      color,
    });

    if (error) {
      console.error('Failed to add card', error);
      this.errorMessage.set(`Không thể thêm phim: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  async deleteCard(cardId: string) {
    const card = this.activeCards().find((c) => c.id === cardId);
    const storagePaths =
      card?.images.map((img) => img.storagePath).filter((p): p is string => !!p) ?? [];

    if (storagePaths.length > 0) {
      await this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove(storagePaths);
    }

    const { error } = await this.supabase.from('film_cards').delete().eq('id', cardId);
    if (error) {
      console.error('Failed to delete card', error);
      this.errorMessage.set(`Không thể xóa phim: ${error.message}`);
      return;
    }
    if (this.activeMedia()?.cardId === cardId) this.activeMedia.set(null);
    await this.refreshData();
  }

  // ── Media ─────────────────────────────────────────────────────────────────────
  async addImage(cardId: string, url: string, caption?: string) {
    const user = this.auth.user();
    if (!user || !url.trim()) return;

    const { error } = await this.supabase.from('film_card_images').insert({
      user_id: user.id,
      card_id: cardId,
      url: url.trim(),
      caption: caption?.trim() || null,
    });

    if (error) {
      console.error('Failed to add image', error);
      this.errorMessage.set(`Không thể thêm ảnh: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  async uploadImage(cardId: string, file: File, caption?: string) {
    const user = this.auth.user();
    if (!user) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const storagePath = `${user.id}/${cardId}/${fileName}`;

    const { error: uploadError } = await this.supabase.storage
      .from(SUPABASE_CONFIG.storageBucket)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Failed to upload image to Supabase Storage', uploadError);
      this.errorMessage.set(`Tải ảnh thất bại: ${uploadError.message}`);
      return;
    }

    const { data: publicUrlData } = this.supabase.storage
      .from(SUPABASE_CONFIG.storageBucket)
      .getPublicUrl(storagePath);

    const { error: dbError } = await this.supabase.from('film_card_images').insert({
      user_id: user.id,
      card_id: cardId,
      url: publicUrlData.publicUrl,
      storage_path: storagePath,
      caption: caption?.trim() || null,
    });

    if (dbError) {
      console.error('Failed to save uploaded image record', dbError);
      this.errorMessage.set(`Lưu thông tin ảnh thất bại: ${dbError.message}`);
      return;
    }

    await this.refreshData();
  }

  async deleteImage(cardId: string, imageId: string) {
    const card = this.activeCards().find((c) => c.id === cardId);
    const img = card?.images.find((i) => i.id === imageId);

    if (img?.storagePath) {
      await this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove([img.storagePath]);
    }

    const { error } = await this.supabase.from('film_card_images').delete().eq('id', imageId);
    if (error) {
      console.error('Failed to delete image', error);
      this.errorMessage.set(`Không thể xóa ảnh: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  async addLink(cardId: string, label: string, href: string) {
    const user = this.auth.user();
    if (!user || !label.trim() || !href.trim()) return;

    const { error } = await this.supabase.from('film_card_links').insert({
      user_id: user.id,
      card_id: cardId,
      label: label.trim(),
      href: href.trim(),
    });

    if (error) {
      console.error('Failed to add link', error);
      this.errorMessage.set(`Không thể thêm link: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  async deleteLink(_cardId: string, linkId: string) {
    const { error } = await this.supabase.from('film_card_links').delete().eq('id', linkId);
    if (error) {
      console.error('Failed to delete link', error);
      this.errorMessage.set(`Không thể xóa link: ${error.message}`);
      return;
    }
    await this.refreshData();
  }

  // ── Panel & Lightbox ──────────────────────────────────────────────────────────
  openPanel(cardId: string, panel: 'images' | 'links') {
    this.activeMedia.set({ cardId, panel });
  }

  closePanel() {
    this.activeMedia.set(null);
  }

  openLightbox(images: MediaImage[], index: number) {
    this.lightboxImages.set(images);
    this.lightboxIndex.set(index);
    this.lightboxOpen.set(true);
  }

  closeLightbox() {
    this.lightboxOpen.set(false);
  }

  lightboxNext() {
    const imgs = this.lightboxImages();
    this.lightboxIndex.update((i) => (i + 1) % imgs.length);
  }

  lightboxPrev() {
    const imgs = this.lightboxImages();
    this.lightboxIndex.update((i) => (i - 1 + imgs.length) % imgs.length);
  }

  // ── Modal ─────────────────────────────────────────────────────────────────────
  openModal(state: ModalState) {
    this.modal.set(state);
  }

  closeModal() {
    this.modal.set({ type: null });
  }

  confirmModal() {
    this.modal()?.onConfirm?.();
    this.closeModal();
  }

  // ── Delete Mode ───────────────────────────────────────────────────────────────
  toggleDeleteMode() {
    this.deleteMode.update((v) => !v);
  }

  clearError() {
    this.errorMessage.set(null);
  }
}
