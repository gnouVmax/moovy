import { Injectable, signal, computed, inject, effect } from '@angular/core';
import {
  Region,
  Category,
  Card,
  CardCategoryRef,
  Actor,
  ActorTag,
  FilmMoment,
  MediaImage,
  MediaLink,
  ModalState,
  ActiveMedia,
  DashboardTab,
  BulkDeleteType,
} from '../models/media.models';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { SUPABASE_CONFIG, isLocalTestMode } from '../config/supabase.config';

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

interface DbCardActor {
  actor_id: string;
}

interface DbCardCategory {
  category_id: string;
}

interface DbCardMoment {
  id: string;
  timestamp_label: string;
  image_url: string | null;
  storage_path: string | null;
  note: string | null;
  created_at: string;
}

interface DbCard {
  id: string;
  title: string;
  color: string | null;
  created_at: string;
  film_card_images: DbCardImage[] | null;
  film_card_links: DbCardLink[] | null;
  film_card_moments: DbCardMoment[] | null;
  film_card_actors: DbCardActor[] | null;
  film_card_categories: DbCardCategory[] | null;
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

interface DbActorTagLink {
  tag_id: string;
}

interface DbActor {
  id: string;
  name: string;
  avatar_url: string | null;
  storage_path: string | null;
  region_id: string | null;
  note: string | null;
  created_at: string;
  film_actor_tag_links: DbActorTagLink[] | null;
  film_actor_images: DbCardImage[] | null;
}

interface DbActorTag {
  id: string;
  name: string;
  created_at: string;
}

export interface ActorPayload {
  name: string;
  regionId?: string | null;
  avatarUrl?: string | null;
  note?: string | null;
  file?: File | null;
  tagIds?: string[];
  newTagNames?: string[];
}

export interface CardUpdatePayload {
  title: string;
  regionId?: string;
  categoryIds: string[];
  newCategoryNames?: string[];
  actorIds: string[];
  newActorNames?: string[];
  posterUrl?: string | null;
  posterFile?: File | null;
  clearPoster?: boolean;
  filmUrl?: string | null;
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  private supabase = inject(SupabaseService).client;
  private auth = inject(AuthService);
  private readonly isLocalMode = isLocalTestMode();
  private readonly LOCAL_STORAGE_KEY = 'moovy_local_test_v1';
  private localHydrated = false;
  private loadedUserId: string | null = null;

  // ── Core State ──────────────────────────────────────────────────────────────
  activeTab = signal<DashboardTab>('films');
  regions = signal<Region[]>([]);
  actors = signal<Actor[]>([]);
  actorTags = signal<ActorTag[]>([]);
  activeRegionId = signal<string | null>(null);

  // Multi-select filters & search
  searchQuery = signal<string>('');
  selectedCategoryIds = signal<string[]>([]);
  selectedFilmActorTagIds = signal<string[]>([]);

  // Multi-select filters for Actors tab
  selectedActorTagIds = signal<string[]>([]);
  selectedActorCategoryIds = signal<string[]>([]);

  // Bulk delete & UI state
  deleteMode = signal<boolean>(false);
  selectedDeleteKeys = signal<Set<string>>(new Set());
  modal = signal<ModalState>({ type: null });
  activeMedia = signal<ActiveMedia | null>(null);
  lightboxImages = signal<MediaImage[]>([]);
  lightboxIndex = signal<number>(0);
  lightboxOpen = signal<boolean>(false);
  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // ── Computed ─────────────────────────────────────────────────────────────────
  selectedDeleteCount = computed(() => this.selectedDeleteKeys().size);

  activeRegion = computed(() => {
    const id = this.activeRegionId();
    const regs = this.regions();
    if (!id) return regs[0] ?? null;
    return regs.find((r) => r.id === id) ?? regs[0] ?? null;
  });

  activeCategory = computed(() => {
    const region = this.activeRegion();
    if (!region) return null;
    const selected = this.selectedCategoryIds();
    if (selected.length === 1) {
      return region.categories.find((c) => c.id === selected[0]) ?? null;
    }
    return null;
  });

  activeRegionCards = computed(() => {
    const region = this.activeRegion();
    if (!region) return [];
    const allRegionCards = region.categories.flatMap((c) => c.cards);
    const selectedCats = this.selectedCategoryIds();
    if (selectedCats.length === 0) return allRegionCards;
    return allRegionCards.filter((card) =>
      selectedCats.every((cid) => card.categoryIds.includes(cid))
    );
  });

  suggestedFilmActorTagIds = computed(() => {
    const set = new Set<string>();
    for (const card of this.activeRegionCards()) {
      for (const actor of card.actors) {
        for (const tag of actor.tags) {
          set.add(tag.id);
        }
      }
    }
    return set;
  });

  filteredActiveCards = computed(() => {
    let cards = this.activeRegionCards();
    const tagIds = this.selectedFilmActorTagIds();
    if (tagIds.length > 0) {
      cards = cards.filter((c) =>
        c.actors.some((actor) => tagIds.every((tid) => actor.tags.some((t) => t.id === tid)))
      );
    }
    const q = this.searchQuery().trim().toLocaleLowerCase('vi-VN');
    if (q) {
      cards = cards.filter(
        (c) =>
          c.title.toLocaleLowerCase('vi-VN').includes(q) ||
          c.categories.some((cat) => cat.name.toLocaleLowerCase('vi-VN').includes(q)) ||
          c.actors.some((a) => a.name.toLocaleLowerCase('vi-VN').includes(q)) ||
          c.moments.some(
            (m) =>
              (m.note?.toLocaleLowerCase('vi-VN').includes(q) ?? false) ||
              m.timestampLabel.toLocaleLowerCase('vi-VN').includes(q)
          )
      );
    }
    return cards;
  });

  allCards = computed(() =>
    this.regions().flatMap((r) => r.categories.flatMap((c) => c.cards))
  );

  allCategories = computed(() =>
    this.regions().flatMap((r) =>
      r.categories.map((c) => ({
        id: c.id,
        name: c.name,
        regionId: r.id,
        regionName: r.name,
      }))
    )
  );

  activeRegionActors = computed(() => {
    const region = this.activeRegion();
    if (!region) return this.actors();
    const validRegionIds = new Set(this.regions().map((r) => r.id));
    return this.actors().filter(
      (a) => a.regionId === region.id || !a.regionId || !validRegionIds.has(a.regionId)
    );
  });

  filteredRegionActors = computed(() => {
    let list = this.activeRegionActors();
    const tagIds = this.selectedActorTagIds();
    if (tagIds.length > 0) {
      list = list.filter((a) => tagIds.every((tid) => a.tags.some((t) => t.id === tid)));
    }
    const catIds = this.selectedActorCategoryIds();
    if (catIds.length > 0) {
      const cards = this.allCards();
      list = list.filter((a) =>
        catIds.every((cid) =>
          cards.some((card) => card.categoryIds.includes(cid) && card.actors.some((ca) => ca.id === a.id))
        )
      );
    }
    const q = this.searchQuery().trim().toLocaleLowerCase('vi-VN');
    if (q) {
      list = list.filter(
        (a) =>
          a.name.toLocaleLowerCase('vi-VN').includes(q) ||
          (a.note?.toLocaleLowerCase('vi-VN').includes(q) ?? false) ||
          a.tags.some((t) => t.name.toLocaleLowerCase('vi-VN').includes(q))
      );
    }
    return list;
  });

  activeActorTag = computed(() => {
    const selected = this.selectedActorTagIds();
    if (selected.length === 1) {
      return this.actorTags().find((t) => t.id === selected[0]) ?? null;
    }
    return null;
  });

  activePanelCard = computed(() => {
    const am = this.activeMedia();
    if (!am || am.targetType !== 'card') return null;
    return this.allCards().find((c) => c.id === am.targetId) ?? null;
  });

  activePanelActor = computed(() => {
    const am = this.activeMedia();
    if (!am || am.targetType !== 'actor') return null;
    return this.actors().find((a) => a.id === am.targetId) ?? null;
  });

  activePanelActorCards = computed(() => {
    const actor = this.activePanelActor();
    if (!actor) return [];
    return this.allCards().filter((c) => c.actors.some((a) => a.id === actor.id));
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) {
        if (this.loadedUserId !== user.id) {
          this.loadedUserId = user.id;
          this.refreshData();
        }
      } else {
        this.loadedUserId = null;
        this.resetState();
      }
    });

    if (this.isLocalMode) {
      effect(() => {
        const regions = this.regions();
        const actors = this.actors();
        const actorTags = this.actorTags();
        if (!this.localHydrated) return;
        try {
          localStorage.setItem(
            this.LOCAL_STORAGE_KEY,
            JSON.stringify({ regions, actors, actorTags })
          );
        } catch {
          this.errorMessage.set(
            'Bộ nhớ trình duyệt (localStorage) đã đầy trong chế độ Local Test. Hãy xóa bớt ảnh hoặc dùng URL ảnh để tránh mất dữ liệu khi tải lại trang.'
          );
        }
      });
    }
  }

  private async compressImageFile(file: File, maxDim = 1400, quality = 0.84): Promise<File> {
    if (
      file.type === 'image/svg+xml' ||
      file.type === 'image/gif' ||
      !file.type.startsWith('image/')
    ) {
      return file;
    }

    return new Promise<File>((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl);
              if (blob && blob.size < file.size) {
                const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
                resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
              } else {
                resolve(file);
              }
            },
            'image/jpeg',
            quality
          );
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  }

  private async uploadCompressedToStorage(
    pathPrefix: string,
    file: File
  ): Promise<{ publicUrl: string; storagePath: string } | { error: string }> {
    const readyFile = await this.compressImageFile(file);
    const ext = readyFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const storagePath = `${pathPrefix}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await this.supabase.storage
      .from(SUPABASE_CONFIG.storageBucket)
      .upload(storagePath, readyFile, { cacheControl: '31536000', upsert: false });
    if (uploadError) {
      return { error: uploadError.message };
    }
    const publicUrl = this.supabase.storage
      .from(SUPABASE_CONFIG.storageBucket)
      .getPublicUrl(storagePath).data.publicUrl;
    return { publicUrl, storagePath };
  }

  private fileToDataUrl(file: File): Promise<string> {
    const readRaw = () =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });

    // Skip canvas compression for SVG / GIF so vector & animation stay intact
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      return readRaw();
    }

    return new Promise<string>((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            readRaw().then(resolve, reject);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          URL.revokeObjectURL(objectUrl);
          resolve(dataUrl);
        } catch {
          URL.revokeObjectURL(objectUrl);
          readRaw().then(resolve, reject);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        readRaw().then(resolve, reject);
      };
      img.src = objectUrl;
    });
  }

  normalizeUrl(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  deriveTitleFromUrl(rawUrl: string): string {
    const normalized = this.normalizeUrl(rawUrl);
    if (!normalized) return '';
    try {
      const url = new URL(normalized);

      // 1. Query-param video/film IDs (e.g. YouTube ?v=oIsCnxzssVA)
      for (const key of ['v', 'vid', 'id', 'code', 'movie', 'film']) {
        const val = url.searchParams.get(key)?.trim();
        if (val) return val.toLocaleUpperCase('vi-VN');
      }

      // 2. Meaningful last path segment
      const genericSegments = new Set(['watch', 'play', 'embed', 'video', 'videos', 'movie', 'movies', 'film', 'films', 'tag', 'title', 'detail', 'index']);
      const segments = url.pathname
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);

      let candidate = '';
      for (let i = segments.length - 1; i >= 0; i--) {
        const cleaned = segments[i].replace(/\.(html?|php|aspx?|jsp|mp4|mkv|webm)$/i, '');
        if (cleaned && !genericSegments.has(cleaned.toLowerCase())) {
          candidate = cleaned;
          break;
        }
      }

      if (candidate) {
        try {
          candidate = decodeURIComponent(candidate);
        } catch {
          // keep raw if malformed URI encoding
        }

        // Preserve alphanumeric code patterns like ABC-123 or single-token IDs like oIsCnxzssVA / tt5311514
        if (/^[a-zA-Z]{1,8}[-_]\d{2,8}$/.test(candidate) || !/[-_\s+]/.test(candidate)) {
          return candidate.toLocaleUpperCase('vi-VN');
        }

        const words = candidate.replace(/[-_+]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (words) {
          return words.toLocaleUpperCase('vi-VN');
        }
      }

      // 3. Fallback to hostname without www.
      return url.hostname.replace(/^www\./i, '').toLocaleUpperCase('vi-VN');
    } catch {
      return '';
    }
  }

  private resetState() {
    this.activeTab.set('films');
    this.regions.set([]);
    this.actors.set([]);
    this.actorTags.set([]);
    this.activeRegionId.set(null);
    this.searchQuery.set('');
    this.selectedCategoryIds.set([]);
    this.selectedFilmActorTagIds.set([]);
    this.selectedActorTagIds.set([]);
    this.selectedActorCategoryIds.set([]);
    this.activeMedia.set(null);
    this.deleteMode.set(false);
    this.selectedDeleteKeys.set(new Set());
    this.lightboxOpen.set(false);
    this.errorMessage.set(null);
  }

  private handleSyncError(msg: string, err?: { message?: string } | null) {
    console.error(msg, err);
    this.errorMessage.set(err?.message ? `${msg}: ${err.message}` : msg);
    this.refreshData();
  }

  normalizeName(raw: string): string {
    return raw
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((w) => w.charAt(0).toLocaleUpperCase('vi-VN') + w.slice(1).toLocaleLowerCase('vi-VN'))
      .join(' ');
  }

  // ── Navigation & Multi-select Filters ───────────────────────────────────────
  setActiveTab(tab: DashboardTab) {
    this.activeTab.set(tab);
    this.activeMedia.set(null);
  }

  setSearchQuery(query: string) {
    this.searchQuery.set(query);
  }

  clearSearch() {
    this.searchQuery.set('');
  }

  toggleCategoryFilter(categoryId: string) {
    this.selectedCategoryIds.update((list) =>
      list.includes(categoryId) ? list.filter((id) => id !== categoryId) : [...list, categoryId]
    );
    this.activeMedia.set(null);
  }

  clearCategoryFilter() {
    this.selectedCategoryIds.set([]);
    this.activeMedia.set(null);
  }

  toggleFilmActorTagFilter(tagId: string) {
    this.selectedFilmActorTagIds.update((list) =>
      list.includes(tagId) ? list.filter((id) => id !== tagId) : [...list, tagId]
    );
    this.activeMedia.set(null);
  }

  clearFilmActorTagFilter() {
    this.selectedFilmActorTagIds.set([]);
  }

  toggleActorTagFilter(tagId: string) {
    this.selectedActorTagIds.update((list) =>
      list.includes(tagId) ? list.filter((id) => id !== tagId) : [...list, tagId]
    );
    this.activeMedia.set(null);
  }

  clearActorTagFilter() {
    this.selectedActorTagIds.set([]);
    this.activeMedia.set(null);
  }

  toggleActorCategoryFilter(categoryId: string) {
    this.selectedActorCategoryIds.update((list) =>
      list.includes(categoryId) ? list.filter((id) => id !== categoryId) : [...list, categoryId]
    );
    this.activeMedia.set(null);
  }

  clearActorCategoryFilter() {
    this.selectedActorCategoryIds.set([]);
    this.activeMedia.set(null);
  }

  openActorProfile(actorId: string) {
    const actor = this.actors().find((a) => a.id === actorId);
    if (actor?.regionId && this.regions().some((r) => r.id === actor.regionId)) {
      this.activeRegionId.set(actor.regionId);
    }
    this.selectedActorTagIds.set([]);
    this.selectedActorCategoryIds.set([]);
    this.searchQuery.set('');
    this.activeTab.set('actors');
    this.activeMedia.set({ targetType: 'actor', targetId: actorId, panel: 'links' });
  }

  openFilmCategory(regionId: string, categoryId: string) {
    this.activeRegionId.set(regionId);
    this.selectedCategoryIds.set([categoryId]);
    this.selectedFilmActorTagIds.set([]);
    this.searchQuery.set('');
    this.activeTab.set('films');
    this.activeMedia.set(null);
  }

  // ── Bulk Delete Selection ───────────────────────────────────────────────────
  private keyOf(type: BulkDeleteType, id: string): string {
    return `${type}:${id}`;
  }

  isSelectedForDelete(type: BulkDeleteType, id: string): boolean {
    return this.selectedDeleteKeys().has(this.keyOf(type, id));
  }

  toggleDeleteSelection(type: BulkDeleteType, id: string, event?: Event) {
    event?.stopPropagation();
    const key = this.keyOf(type, id);
    this.selectedDeleteKeys.update((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  clearDeleteSelection() {
    this.selectedDeleteKeys.set(new Set());
  }

  toggleDeleteMode() {
    this.deleteMode.update((v) => {
      if (v) this.selectedDeleteKeys.set(new Set());
      return !v;
    });
  }

  confirmBulkDelete() {
    const count = this.selectedDeleteCount();
    if (count === 0) return;
    this.openModal({
      type: 'confirm-delete',
      title: 'Xóa hàng loạt',
      message: `Bạn có chắc muốn xóa ${count} mục đã chọn? Hành động này không thể hoàn tác.`,
      onConfirm: () => this.deleteSelectedBulk(),
    });
  }

  async deleteSelectedBulk() {
    const keys = Array.from(this.selectedDeleteKeys());
    if (keys.length === 0) return;

    const grouped: Record<BulkDeleteType, string[]> = {
      region: [],
      category: [],
      card: [],
      actor: [],
      actorTag: [],
      actorImage: [],
      image: [],
      link: [],
      moment: [],
    };

    for (const k of keys) {
      const idx = k.indexOf(':');
      const type = k.slice(0, idx) as BulkDeleteType;
      const id = k.slice(idx + 1);
      if (grouped[type]) grouped[type].push(id);
    }

    const delRegions = new Set(grouped.region);
    const delCats = new Set(grouped.category);
    const delCards = new Set(grouped.card);
    const delActors = new Set(grouped.actor);
    const delTags = new Set(grouped.actorTag);
    const delActorImgs = new Set(grouped.actorImage);
    const delImgs = new Set(grouped.image);
    const delLinks = new Set(grouped.link);
    const delMoments = new Set(grouped.moment);

    // Collect storage paths before optimistic removal
    const storagePaths = new Set<string>();
    for (const r of this.regions()) {
      for (const c of r.categories) {
        for (const card of c.cards) {
          const removeWholeCard = delRegions.has(r.id) || delCats.has(c.id) || delCards.has(card.id);
          for (const img of card.images) {
            if ((removeWholeCard || delImgs.has(img.id)) && img.storagePath) {
              storagePaths.add(img.storagePath);
            }
          }
          for (const m of card.moments) {
            if ((removeWholeCard || delMoments.has(m.id)) && m.storagePath) {
              storagePaths.add(m.storagePath);
            }
          }
        }
      }
    }
    for (const a of this.actors()) {
      if (delActors.has(a.id) && a.storagePath) storagePaths.add(a.storagePath);
      for (const img of a.images) {
        if ((delActors.has(a.id) || delActorImgs.has(img.id)) && img.storagePath) {
          storagePaths.add(img.storagePath);
        }
      }
    }

    // 1. Optimistic UI removal (0ms!)
    this.clearDeleteSelection();
    if (delTags.size > 0) {
      this.actorTags.update((list) => list.filter((t) => !delTags.has(t.id)));
      this.selectedActorTagIds.update((l) => l.filter((id) => !delTags.has(id)));
      this.selectedFilmActorTagIds.update((l) => l.filter((id) => !delTags.has(id)));
    }
    if (delActors.size > 0 || delTags.size > 0 || delActorImgs.size > 0) {
      this.actors.update((list) =>
        list
          .filter((a) => !delActors.has(a.id))
          .map((a) => ({
            ...a,
            tags: a.tags.filter((t) => !delTags.has(t.id)),
            images: a.images.filter((img) => !delActorImgs.has(img.id)),
          }))
      );
    }
    this.regions.update((regs) =>
      regs
        .filter((r) => !delRegions.has(r.id))
        .map((r) => ({
          ...r,
          categories: r.categories
            .filter((c) => !delCats.has(c.id))
            .map((c) => ({
              ...c,
              cards: c.cards
                .filter((card) => !delCards.has(card.id))
                .map((card) => {
                  const nextCatIds = card.categoryIds.filter((cid) => !delCats.has(cid));
                  const nextCats = card.categories.filter((cat) => !delCats.has(cat.id));
                  return {
                    ...card,
                    categoryIds: nextCatIds.length > 0 ? nextCatIds : [card.categoryId],
                    categories: nextCats,
                    images: card.images.filter((img) => !delImgs.has(img.id)),
                    links: card.links.filter((l) => !delLinks.has(l.id)),
                    moments: card.moments.filter((m) => !delMoments.has(m.id)),
                    actors: card.actors
                      .filter((a) => !delActors.has(a.id))
                      .map((a) => ({
                        ...a,
                        tags: a.tags.filter((t) => !delTags.has(t.id)),
                        images: a.images.filter((img) => !delActorImgs.has(img.id)),
                      })),
                  };
                }),
            })),
        }))
    );
    const am = this.activeMedia();
    if (am) {
      if (am.targetType === 'card' && delCards.has(am.targetId)) this.activeMedia.set(null);
      if (am.targetType === 'actor' && delActors.has(am.targetId)) this.activeMedia.set(null);
    }
    if (delCats.size > 0) {
      this.selectedCategoryIds.update((l) => l.filter((id) => !delCats.has(id)));
      this.selectedActorCategoryIds.update((l) => l.filter((id) => !delCats.has(id)));
    }

    // 2. Background Supabase deletes in parallel batches
    if (this.isLocalMode) return;
    try {
      const leafOps: PromiseLike<unknown>[] = [];
      if (storagePaths.size > 0) {
        leafOps.push(
          this.supabase.storage
            .from(SUPABASE_CONFIG.storageBucket)
            .remove(Array.from(storagePaths))
        );
      }
      if (grouped.image.length > 0) {
        leafOps.push(this.supabase.from('film_card_images').delete().in('id', grouped.image));
      }
      if (grouped.actorImage.length > 0) {
        leafOps.push(this.supabase.from('film_actor_images').delete().in('id', grouped.actorImage));
      }
      if (grouped.link.length > 0) {
        leafOps.push(this.supabase.from('film_card_links').delete().in('id', grouped.link));
      }
      if (grouped.moment.length > 0) {
        leafOps.push(this.supabase.from('film_card_moments').delete().in('id', grouped.moment));
      }
      if (grouped.actorTag.length > 0) {
        leafOps.push(this.supabase.from('film_actor_tags').delete().in('id', grouped.actorTag));
      }
      if (grouped.actor.length > 0) {
        leafOps.push(this.supabase.from('film_actors').delete().in('id', grouped.actor));
      }
      if (leafOps.length > 0) await Promise.all(leafOps);

      if (grouped.card.length > 0) {
        await this.supabase.from('film_cards').delete().in('id', grouped.card);
      }
      if (grouped.category.length > 0) {
        await this.supabase.from('film_categories').delete().in('id', grouped.category);
      }
      if (grouped.region.length > 0) {
        await this.supabase.from('film_regions').delete().in('id', grouped.region);
      }
    } catch (e: any) {
      this.handleSyncError('Lỗi khi xóa hàng loạt', e);
    }
  }

  // ── Refresh Tree, Actors & Tags from Supabase ───────────────────────────────
  async refreshData() {
    const user = this.auth.user();
    if (!user) return;

    if (this.isLocalMode) {
      this.localHydrated = false;
      try {
        const raw = localStorage.getItem(this.LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.actorTags.set(parsed.actorTags ?? []);
          this.actors.set(parsed.actors ?? []);
          const rawRegions: Region[] = parsed.regions ?? [];
          const normalizedRegions: Region[] = rawRegions.map((r) => {
            const catNameMap = new Map(r.categories.map((c) => [c.id, c.name]));
            return {
              ...r,
              categories: r.categories.map((c) => ({
                ...c,
                cards: c.cards.map((card) => {
                  const rawIds =
                    Array.isArray(card.categoryIds) && card.categoryIds.length > 0
                      ? card.categoryIds
                      : [card.categoryId || c.id];
                  const uniqueIds = Array.from(new Set(rawIds));
                  const cats: CardCategoryRef[] = uniqueIds
                    .map((id) => ({ id, name: catNameMap.get(id) ?? (id === c.id ? c.name : '') }))
                    .filter((x) => !!x.name);
                  return {
                    ...card,
                    categoryId: uniqueIds[0],
                    categoryIds: uniqueIds,
                    categories: cats.length > 0 ? cats : [{ id: c.id, name: c.name }],
                    categoryName: cats[0]?.name ?? c.name,
                  };
                }),
              })),
            };
          });
          this.regions.set(normalizedRegions);
          if (normalizedRegions.length > 0 && !this.activeRegionId()) {
            this.activeRegionId.set(normalizedRegions[0].id);
          }
        } else {
          this.actorTags.set([]);
          this.actors.set([]);
          this.regions.set([]);
        }
      } catch {
        this.actorTags.set([]);
        this.actors.set([]);
        this.regions.set([]);
      } finally {
        this.localHydrated = true;
      }
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const [regionsRes, actorsRes, tagsRes] = await Promise.all([
        this.supabase
          .from('film_regions')
          .select(`
            id,
            name,
            created_at,
            film_categories (
              id,
              name,
              created_at,
              film_cards!film_cards_category_id_fkey (
                id,
                title,
                color,
                created_at,
                film_card_images ( id, url, storage_path, caption, created_at ),
                film_card_links ( id, label, href, created_at ),
                film_card_moments ( id, timestamp_label, image_url, storage_path, note, created_at ),
                film_card_actors ( actor_id ),
                film_card_categories ( category_id )
              )
            )
          `)
          .order('created_at', { ascending: true }),
        this.supabase
          .from('film_actors')
          .select(`
            id,
            name,
            avatar_url,
            storage_path,
            region_id,
            note,
            created_at,
            film_actor_tag_links ( tag_id ),
            film_actor_images ( id, url, storage_path, caption, created_at )
          `)
          .order('name', { ascending: true }),
        this.supabase
          .from('film_actor_tags')
          .select('id, name, created_at')
          .order('name', { ascending: true }),
      ]);

      if (regionsRes.error) {
        this.errorMessage.set(`Không thể tải dữ liệu: ${regionsRes.error.message}`);
        return;
      }
      if (actorsRes.error) {
        this.errorMessage.set(`Không thể tải diễn viên: ${actorsRes.error.message}`);
        return;
      }
      if (tagsRes.error) {
        this.errorMessage.set(`Không thể tải thể loại diễn viên: ${tagsRes.error.message}`);
        return;
      }

      const tagList: ActorTag[] = ((tagsRes.data as DbActorTag[]) ?? []).map((t) => ({
        id: t.id,
        name: t.name,
      }));
      this.actorTags.set(tagList);
      const tagMap = new Map(tagList.map((t) => [t.id, t]));

      const actorList: Actor[] = ((actorsRes.data as DbActor[]) ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        avatarUrl: a.avatar_url,
        storagePath: a.storage_path,
        regionId: a.region_id,
        note: a.note,
        tags: (a.film_actor_tag_links ?? [])
          .map((tl) => tagMap.get(tl.tag_id))
          .filter((t): t is ActorTag => !!t),
        images: [...(a.film_actor_images ?? [])]
          .sort((x, y) => x.created_at.localeCompare(y.created_at))
          .map((img): MediaImage => ({
            id: img.id,
            url: img.url,
            storagePath: img.storage_path,
            caption: img.caption ?? undefined,
          })),
      }));
      this.actors.set(actorList);

      const actorMap = new Map(actorList.map((a) => [a.id, a]));
      const formatted = this._formatTree((regionsRes.data as DbRegion[]) ?? [], actorMap);
      this.regions.set(formatted);

      if (formatted.length > 0) {
        if (!this.activeRegionId() || !formatted.some((r) => r.id === this.activeRegionId())) {
          this.activeRegionId.set(formatted[0].id);
        }
        const currentRegion =
          formatted.find((r) => r.id === this.activeRegionId()) || formatted[0];
        const validCatIds = new Set(currentRegion.categories.map((c) => c.id));
        this.selectedCategoryIds.update((l) => l.filter((id) => validCatIds.has(id)));
      } else {
        this.activeRegionId.set(null);
        this.selectedCategoryIds.set([]);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private _formatTree(rows: DbRegion[], actorMap: Map<string, Actor>): Region[] {
    const byCreatedAt = <T extends { created_at: string }>(arr: T[] | null | undefined): T[] =>
      [...(arr ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));

    return byCreatedAt(rows).map((r) => {
      const catNameMap = new Map((r.film_categories ?? []).map((cat) => [cat.id, cat.name]));
      return {
        id: r.id,
        name: r.name,
        categories: byCreatedAt(r.film_categories).map(
          (c): Category => ({
            id: c.id,
            name: c.name,
            regionId: r.id,
            cards: byCreatedAt(c.film_cards).map((card): Card => {
              const linkedIds = (card.film_card_categories ?? [])
                .map((cc) => cc.category_id)
                .filter((cid) => catNameMap.has(cid));
              const uniqueCatIds = Array.from(new Set([c.id, ...linkedIds]));
              const catRefs: CardCategoryRef[] = uniqueCatIds.map((cid) => ({
                id: cid,
                name: catNameMap.get(cid) ?? c.name,
              }));
              return {
                id: card.id,
                title: card.title,
                categoryId: c.id,
                categoryIds: uniqueCatIds,
                categories: catRefs,
                regionId: r.id,
                regionName: r.name,
                categoryName: c.name,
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
                moments: byCreatedAt(card.film_card_moments).map(
                  (m): FilmMoment => ({
                    id: m.id,
                    timestampLabel: m.timestamp_label,
                    imageUrl: m.image_url,
                    storagePath: m.storage_path,
                    note: m.note,
                  })
                ),
                actors: (card.film_card_actors ?? [])
                  .map((ca) => actorMap.get(ca.actor_id))
                  .filter((a): a is Actor => !!a),
              };
            }),
          })
        ),
      };
    });
  }

  // ── Seed Sample Data ────────────────────────────────────────────────────────
  async seedSampleData() {
    const user = this.auth.user();
    if (!user) return;
    const regionId = crypto.randomUUID();
    const catId = crypto.randomUUID();
    const cardId = crypto.randomUUID();
    const linkId = crypto.randomUUID();

    this.regions.set([
      {
        id: regionId,
        name: 'Châu Á',
        categories: [
          {
            id: catId,
            name: 'Tình Cảm',
            regionId,
            cards: [
              {
                id: cardId,
                title: 'Your Name',
                categoryId: catId,
                categoryIds: [catId],
                categories: [{ id: catId, name: 'Tình Cảm' }],
                regionId,
                regionName: 'Châu Á',
                categoryName: 'Tình Cảm',
                color: '#ff2a5f',
                images: [],
                links: [{ id: linkId, label: 'IMDB', href: 'https://www.imdb.com/title/tt5311514/' }],
                moments: [],
                actors: [],
              },
            ],
          },
        ],
      },
    ]);
    this.activeRegionId.set(regionId);
    if (this.isLocalMode) return;

    const { error: rErr } = await this.supabase
      .from('film_regions')
      .insert({ id: regionId, user_id: user.id, name: 'Châu Á' });
    if (rErr) return this.handleSyncError('Tạo dữ liệu mẫu thất bại', rErr);

    const { error: cErr } = await this.supabase
      .from('film_categories')
      .insert({ id: catId, user_id: user.id, region_id: regionId, name: 'Tình Cảm' });
    if (cErr) return this.handleSyncError('Tạo dữ liệu mẫu thất bại', cErr);

    const { error: cardErr } = await this.supabase
      .from('film_cards')
      .insert({ id: cardId, user_id: user.id, category_id: catId, title: 'Your Name', color: '#ff2a5f' });
    if (cardErr) return this.handleSyncError('Tạo dữ liệu mẫu thất bại', cardErr);

    await this.supabase.from('film_card_categories').insert({
      user_id: user.id,
      card_id: cardId,
      category_id: catId,
    });

    await this.supabase.from('film_card_links').insert({
      id: linkId,
      user_id: user.id,
      card_id: cardId,
      label: 'IMDB',
      href: 'https://www.imdb.com/title/tt5311514/',
    });
  }

  // ── Optimistic Tag & Actor Preparation ──────────────────────────────────────
  private prepareTagsOptimistically(
    tagIds: string[] = [],
    newTagNames: string[] = []
  ): { resolvedTags: ActorTag[]; newRows: { id: string; name: string }[] } {
    const existingById = new Map(this.actorTags().map((t) => [t.id, t]));
    const existingByLower = new Map(
      this.actorTags().map((t) => [t.name.trim().toLowerCase(), t])
    );

    const finalMap = new Map<string, ActorTag>();
    for (const id of tagIds) {
      const t = existingById.get(id);
      if (t) finalMap.set(t.id, t);
    }

    const newRows: { id: string; name: string }[] = [];
    for (const raw of newTagNames) {
      const clean = this.normalizeName(raw);
      if (!clean) continue;
      const existing = existingByLower.get(clean.toLocaleLowerCase('vi-VN'));
      if (existing) {
        finalMap.set(existing.id, existing);
      } else {
        const tag: ActorTag = { id: crypto.randomUUID(), name: clean };
        finalMap.set(tag.id, tag);
        existingByLower.set(clean.toLocaleLowerCase('vi-VN'), tag);
        newRows.push(tag);
      }
    }

    if (newRows.length > 0) {
      this.actorTags.update((list) =>
        [...list, ...newRows].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
      );
    }

    return { resolvedTags: Array.from(finalMap.values()), newRows };
  }

  private prepareActorsOptimistically(
    actorIds: string[] = [],
    newActorNames: string[] = [],
    regionId: string | null = null
  ): { resolvedActors: Actor[]; newRows: Actor[] } {
    const existingById = new Map(this.actors().map((a) => [a.id, a]));
    const existingByLower = new Map(
      this.actors().map((a) => [a.name.trim().toLowerCase(), a])
    );

    const finalMap = new Map<string, Actor>();
    for (const id of actorIds) {
      const a = existingById.get(id);
      if (a) finalMap.set(a.id, a);
    }

    const newRows: Actor[] = [];
    const targetRegionId = regionId || this.activeRegion()?.id || null;
    for (const raw of newActorNames) {
      const clean = this.normalizeName(raw);
      if (!clean) continue;
      const existing = existingByLower.get(clean.toLocaleLowerCase('vi-VN'));
      if (existing) {
        finalMap.set(existing.id, existing);
      } else {
        const actor: Actor = {
          id: crypto.randomUUID(),
          name: clean,
          regionId: targetRegionId,
          avatarUrl: null,
          storagePath: null,
          note: null,
          tags: [],
          images: [],
        };
        finalMap.set(actor.id, actor);
        existingByLower.set(clean.toLocaleLowerCase('vi-VN'), actor);
        newRows.push(actor);
      }
    }

    if (newRows.length > 0) {
      this.actors.update((list) =>
        [...list, ...newRows].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
      );
    }

    return { resolvedActors: Array.from(finalMap.values()), newRows };
  }

  private prepareCategoriesOptimistically(
    categoryIds: string[] = [],
    newCategoryNames: string[] = [],
    regionId: string | null = null
  ): {
    resolvedCategories: CardCategoryRef[];
    newRows: { id: string; name: string; regionId: string }[];
    targetRegionId: string;
  } {
    const targetRegion =
      this.regions().find((r) => r.id === regionId) ?? this.activeRegion() ?? this.regions()[0];
    const targetRegionId = targetRegion?.id ?? regionId ?? '';
    const regionCats = targetRegion?.categories ?? [];

    const existingById = new Map(regionCats.map((c) => [c.id, c]));
    const existingByLower = new Map(
      regionCats.map((c) => [c.name.trim().toLocaleLowerCase('vi-VN'), c])
    );

    const finalMap = new Map<string, CardCategoryRef>();
    for (const id of categoryIds) {
      const c = existingById.get(id);
      if (c) finalMap.set(c.id, { id: c.id, name: c.name });
    }

    const newRows: { id: string; name: string; regionId: string }[] = [];
    for (const raw of newCategoryNames) {
      const clean = this.normalizeName(raw);
      if (!clean || !targetRegionId) continue;
      const lower = clean.toLocaleLowerCase('vi-VN');
      const existing = existingByLower.get(lower);
      if (existing) {
        finalMap.set(existing.id, { id: existing.id, name: existing.name });
      } else {
        const created = { id: crypto.randomUUID(), name: clean, regionId: targetRegionId };
        finalMap.set(created.id, { id: created.id, name: created.name });
        existingByLower.set(lower, { id: created.id, name: created.name, regionId: targetRegionId, cards: [] });
        newRows.push(created);
      }
    }

    if (newRows.length > 0 && targetRegionId) {
      this.regions.update((regs) =>
        regs.map((r) =>
          r.id !== targetRegionId
            ? r
            : {
                ...r,
                categories: [
                  ...r.categories,
                  ...newRows.map((c): Category => ({
                    id: c.id,
                    name: c.name,
                    regionId: r.id,
                    cards: [],
                  })),
                ],
              }
        )
      );
    }

    return { resolvedCategories: Array.from(finalMap.values()), newRows, targetRegionId };
  }

  // ── Actor Tags ──────────────────────────────────────────────────────────────
  async addActorTag(name: string) {
    const user = this.auth.user();
    const clean = this.normalizeName(name);
    if (!user || !clean) return;

    const id = crypto.randomUUID();
    this.actorTags.update((list) =>
      [...list, { id, name: clean }].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    );
    if (this.isLocalMode) return;

    const { error } = await this.supabase
      .from('film_actor_tags')
      .insert({ id, user_id: user.id, name: clean });
    if (error) this.handleSyncError('Không thể thêm thể loại diễn viên', error);
  }

  async renameActorTag(id: string, name: string) {
    const clean = this.normalizeName(name);
    if (!clean) return;

    this.actorTags.update((list) =>
      list
        .map((t) => (t.id === id ? { ...t, name: clean } : t))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    );
    this.actors.update((list) =>
      list.map((a) => ({
        ...a,
        tags: a.tags.map((t) => (t.id === id ? { ...t, name: clean } : t)),
      }))
    );
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          cards: c.cards.map((card) => ({
            ...card,
            actors: card.actors.map((a) => ({
              ...a,
              tags: a.tags.map((t) => (t.id === id ? { ...t, name: clean } : t)),
            })),
          })),
        })),
      }))
    );

    if (this.isLocalMode) return;
    const { error } = await this.supabase
      .from('film_actor_tags')
      .update({ name: clean })
      .eq('id', id);
    if (error) this.handleSyncError('Không thể đổi tên thể loại diễn viên', error);
  }

  // ── Region ────────────────────────────────────────────────────────────────────
  setActiveRegion(id: string) {
    this.activeRegionId.set(id);
    this.selectedCategoryIds.set([]);
    this.selectedFilmActorTagIds.set([]);
    this.selectedActorTagIds.set([]);
    this.selectedActorCategoryIds.set([]);
    this.activeMedia.set(null);
  }

  async addRegion(name: string) {
    const user = this.auth.user();
    const clean = name.trim();
    if (!user || !clean) return;

    const id = crypto.randomUUID();
    this.regions.update((list) => [...list, { id, name: clean, categories: [] }]);
    this.activeRegionId.set(id);
    this.selectedCategoryIds.set([]);
    if (this.isLocalMode) return;

    const { error } = await this.supabase
      .from('film_regions')
      .insert({ id, user_id: user.id, name: clean });
    if (error) this.handleSyncError('Không thể thêm vùng', error);
  }

  async renameRegion(id: string, name: string) {
    const clean = name.trim();
    if (!clean) return;

    this.regions.update((regs) =>
      regs.map((r) =>
        r.id !== id
          ? r
          : {
              ...r,
              name: clean,
              categories: r.categories.map((c) => ({
                ...c,
                cards: c.cards.map((card) => ({ ...card, regionName: clean })),
              })),
            }
      )
    );

    if (this.isLocalMode) return;
    const { error } = await this.supabase
      .from('film_regions')
      .update({ name: clean })
      .eq('id', id);
    if (error) this.handleSyncError('Không thể đổi tên vùng', error);
  }

  // ── Category ──────────────────────────────────────────────────────────────────
  async addCategory(name: string) {
    const user = this.auth.user();
    const region = this.activeRegion();
    const clean = this.normalizeName(name);
    if (!user || !region || !clean) return;

    const id = crypto.randomUUID();
    this.regions.update((regs) =>
      regs.map((r) =>
        r.id !== region.id
          ? r
          : {
              ...r,
              categories: [
                ...r.categories,
                { id, name: clean, regionId: r.id, cards: [] },
              ],
            }
      )
    );
    this.selectedCategoryIds.set([id]);
    if (this.isLocalMode) return;

    const { error } = await this.supabase
      .from('film_categories')
      .insert({ id, user_id: user.id, region_id: region.id, name: clean });
    if (error) this.handleSyncError('Không thể thêm thể loại', error);
  }

  async renameCategory(id: string, name: string) {
    const clean = this.normalizeName(name);
    if (!clean) return;

    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          name: c.id === id ? clean : c.name,
          cards: c.cards.map((card) => ({
            ...card,
            categoryName: card.categoryId === id ? clean : card.categoryName,
            categories: card.categories.map((cat) =>
              cat.id === id ? { ...cat, name: clean } : cat
            ),
          })),
        })),
      }))
    );

    if (this.isLocalMode) return;
    const { error } = await this.supabase
      .from('film_categories')
      .update({ name: clean })
      .eq('id', id);
    if (error) this.handleSyncError('Không thể đổi tên thể loại', error);
  }

  // ── Card ─────────────────────────────────────────────────────────────────────
  async addCard(
    title: string,
    categoryIds: string[],
    actorIds: string[] = [],
    newActorNames: string[] = [],
    posterUrl?: string | null,
    posterFile?: File | null,
    filmUrl?: string | null,
    newCategoryNames: string[] = [],
    regionId?: string | null
  ) {
    const user = this.auth.user();
    const clean = title.trim();
    if (!user || !clean) return;

    const { resolvedCategories, newRows: newCategories, targetRegionId } =
      this.prepareCategoriesOptimistically(categoryIds, newCategoryNames, regionId ?? null);

    let finalCategories = resolvedCategories;
    if (finalCategories.length === 0) {
      const fallbackCat = this.activeCategory() ?? this.activeRegion()?.categories[0];
      if (!fallbackCat) return;
      finalCategories = [{ id: fallbackCat.id, name: fallbackCat.name }];
    }
    const finalCatIds = finalCategories.map((c) => c.id);
    const targetCatId = finalCatIds[0];

    const cardId = crypto.randomUUID();
    let finalPosterUrl = posterUrl?.trim() || null;
    let tempPosterBlobUrl: string | null = null;
    let posterStoragePath: string | null = null;

    if (posterFile) {
      if (this.isLocalMode) {
        finalPosterUrl = await this.fileToDataUrl(posterFile);
      } else {
        tempPosterBlobUrl = URL.createObjectURL(posterFile);
        finalPosterUrl = tempPosterBlobUrl;
      }
    }

    const regionName = this.regions().find((r) => r.id === targetRegionId)?.name;
    const { resolvedActors, newRows: newActors } = this.prepareActorsOptimistically(
      actorIds,
      newActorNames,
      targetRegionId
    );

    const colors = ['#ff2a5f', '#9d00c4'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const posterImg: MediaImage | null = finalPosterUrl
      ? { id: crypto.randomUUID(), url: finalPosterUrl, storagePath: posterStoragePath }
      : null;
    const cleanFilmUrl = this.normalizeUrl(filmUrl ?? '');
    const singleLink: MediaLink | null = cleanFilmUrl
      ? { id: crypto.randomUUID(), label: 'Link phim', href: cleanFilmUrl }
      : null;

    const newCard: Card = {
      id: cardId,
      title: clean,
      categoryId: targetCatId,
      categoryIds: finalCatIds,
      categories: finalCategories,
      regionId: targetRegionId,
      regionName,
      categoryName: finalCategories[0]?.name,
      color,
      images: posterImg ? [posterImg] : [],
      links: singleLink ? [singleLink] : [],
      moments: [],
      actors: resolvedActors,
    };

    // Optimistic UI update (0ms!)
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) =>
          c.id !== targetCatId ? c : { ...c, cards: [...c.cards, newCard] }
        ),
      }))
    );

    // Background batched sync + compressed image upload in parallel
    if (this.isLocalMode) return;
    if (newCategories.length > 0) {
      const { error: catErr } = await this.supabase.from('film_categories').insert(
        newCategories.map((c) => ({
          id: c.id,
          user_id: user.id,
          region_id: c.regionId,
          name: c.name,
        }))
      );
      if (catErr) return this.handleSyncError('Không thể tạo thể loại phim mới', catErr);
    }

    const uploadPromise = posterFile
      ? this.uploadCompressedToStorage(`${user.id}/${cardId}`, posterFile)
      : Promise.resolve(null);

    const ops: PromiseLike<{ error: any }>[] = [
      this.supabase.from('film_cards').insert({
        id: cardId,
        user_id: user.id,
        category_id: targetCatId,
        title: clean,
        color,
      }),
    ];
    if (newActors.length > 0) {
      ops.push(
        this.supabase.from('film_actors').insert(
          newActors.map((a) => ({
            id: a.id,
            user_id: user.id,
            name: a.name,
            region_id: a.regionId,
          }))
        )
      );
    }

    const [results, uploadRes] = await Promise.all([Promise.all(ops), uploadPromise]);
    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) {
      if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
      return this.handleSyncError('Không thể thêm phim', firstErr);
    }

    let persistedPosterImg = posterImg;
    if (uploadRes) {
      if ('error' in uploadRes) {
        if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
        this.errorMessage.set(`Tải ảnh bìa thất bại: ${uploadRes.error}`);
        persistedPosterImg = null;
      } else if (posterImg) {
        persistedPosterImg = {
          ...posterImg,
          url: uploadRes.publicUrl,
          storagePath: uploadRes.storagePath,
        };
        this.regions.update((regs) =>
          regs.map((r) => ({
            ...r,
            categories: r.categories.map((c) => ({
              ...c,
              cards: c.cards.map((card) =>
                card.id !== cardId
                  ? card
                  : {
                      ...card,
                      images: card.images.map((img) =>
                        img.id === posterImg.id ? persistedPosterImg! : img
                      ),
                    }
              ),
            })),
          }))
        );
        if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
      }
    }

    const childOps: PromiseLike<{ error: any }>[] = [
      this.supabase.from('film_card_categories').insert(
        finalCatIds.map((cid) => ({
          user_id: user.id,
          card_id: cardId,
          category_id: cid,
        }))
      ),
    ];
    if (resolvedActors.length > 0) {
      childOps.push(
        this.supabase.from('film_card_actors').insert(
          resolvedActors.map((a) => ({
            user_id: user.id,
            card_id: cardId,
            actor_id: a.id,
          }))
        )
      );
    }
    if (persistedPosterImg) {
      childOps.push(
        this.supabase.from('film_card_images').insert({
          id: persistedPosterImg.id,
          user_id: user.id,
          card_id: cardId,
          url: persistedPosterImg.url,
          storage_path: persistedPosterImg.storagePath ?? null,
        })
      );
    }
    if (singleLink) {
      childOps.push(
        this.supabase.from('film_card_links').insert({
          id: singleLink.id,
          user_id: user.id,
          card_id: cardId,
          label: singleLink.label,
          href: singleLink.href,
        })
      );
    }
    if (childOps.length > 0) {
      const childRes = await Promise.all(childOps);
      const childErr = childRes.find((r) => r.error)?.error;
      if (childErr) this.handleSyncError('Không thể lưu đầy đủ thông tin phim', childErr);
    }
  }

  async updateCard(cardId: string, payload: CardUpdatePayload) {
    const user = this.auth.user();
    const clean = payload.title.trim();
    if (!user || !clean) return;

    const existingCard = this.allCards().find((c) => c.id === cardId);
    if (!existingCard) return;

    let nextImages = existingCard.images;
    let posterChanged = false;
    let newPosterImg: MediaImage | null = null;
    let tempPosterBlobUrl: string | null = null;
    const oldPosterPaths = existingCard.images
      .map((i) => i.storagePath)
      .filter((p): p is string => !!p);

    if (payload.posterFile) {
      if (this.isLocalMode) {
        const url = await this.fileToDataUrl(payload.posterFile);
        newPosterImg = { id: crypto.randomUUID(), url, storagePath: null };
      } else {
        tempPosterBlobUrl = URL.createObjectURL(payload.posterFile);
        newPosterImg = { id: crypto.randomUUID(), url: tempPosterBlobUrl, storagePath: null };
      }
      nextImages = [newPosterImg];
      posterChanged = true;
    } else if (payload.clearPoster) {
      nextImages = [];
      posterChanged = true;
    } else if (payload.posterUrl !== undefined) {
      const trimmedUrl = payload.posterUrl?.trim() || '';
      const currentUrl = existingCard.images[0]?.url ?? '';
      if (trimmedUrl !== currentUrl) {
        posterChanged = true;
        if (trimmedUrl) {
          newPosterImg = { id: crypto.randomUUID(), url: trimmedUrl, storagePath: null };
          nextImages = [newPosterImg];
        } else {
          nextImages = [];
        }
      }
    }

    let nextLinks = existingCard.links;
    let linkChanged = false;
    let newSingleLink: MediaLink | null = null;
    if (payload.filmUrl !== undefined) {
      const trimmedFilmUrl = this.normalizeUrl(payload.filmUrl ?? '');
      const currentHref = existingCard.links[0]?.href ?? '';
      if (trimmedFilmUrl !== currentHref) {
        linkChanged = true;
        if (trimmedFilmUrl) {
          newSingleLink = { id: crypto.randomUUID(), label: 'Link phim', href: trimmedFilmUrl };
          nextLinks = [newSingleLink];
        } else {
          nextLinks = [];
        }
      }
    }

    const { resolvedCategories, newRows: newCategories, targetRegionId } =
      this.prepareCategoriesOptimistically(
        payload.categoryIds,
        payload.newCategoryNames ?? [],
        payload.regionId ?? existingCard.regionId
      );
    const finalCategories =
      resolvedCategories.length > 0 ? resolvedCategories : existingCard.categories;
    const finalCatIds = finalCategories.map((c) => c.id);
    const primaryCatId = finalCatIds[0] ?? existingCard.categoryId;
    const regionName =
      this.regions().find((r) => r.id === targetRegionId)?.name ?? existingCard.regionName;
    const { resolvedActors, newRows: newActors } = this.prepareActorsOptimistically(
      payload.actorIds,
      payload.newActorNames ?? [],
      targetRegionId
    );

    const updatedCard: Card = {
      ...existingCard,
      title: clean,
      categoryId: primaryCatId,
      categoryIds: finalCatIds,
      categories: finalCategories,
      regionId: targetRegionId,
      regionName,
      categoryName: finalCategories[0]?.name ?? existingCard.categoryName,
      images: nextImages,
      links: nextLinks,
      actors: resolvedActors,
    };

    // Optimistic UI update (0ms!)
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => {
          const withoutCard = c.cards.filter((card) => card.id !== cardId);
          if (c.id === primaryCatId) {
            if (existingCard.categoryId === primaryCatId) {
              return {
                ...c,
                cards: c.cards.map((card) => (card.id === cardId ? updatedCard : card)),
              };
            }
            return { ...c, cards: [...withoutCard, updatedCard] };
          }
          return { ...c, cards: withoutCard };
        }),
      }))
    );

    // Background parallel sync
    if (this.isLocalMode) return;
    if (newCategories.length > 0) {
      const { error: catErr } = await this.supabase.from('film_categories').insert(
        newCategories.map((c) => ({
          id: c.id,
          user_id: user.id,
          region_id: c.regionId,
          name: c.name,
        }))
      );
      if (catErr) return this.handleSyncError('Không thể tạo thể loại phim mới', catErr);
    }

    const ops: PromiseLike<{ error: any }>[] = [
      this.supabase
        .from('film_cards')
        .update({ title: clean, category_id: primaryCatId })
        .eq('id', cardId),
      this.supabase.from('film_card_actors').delete().eq('card_id', cardId),
      this.supabase.from('film_card_categories').delete().eq('card_id', cardId),
    ];
    if (posterChanged) {
      ops.push(this.supabase.from('film_card_images').delete().eq('card_id', cardId));
      if (oldPosterPaths.length > 0) {
        this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove(oldPosterPaths);
      }
    }
    if (linkChanged) {
      ops.push(this.supabase.from('film_card_links').delete().eq('card_id', cardId));
    }
    if (newActors.length > 0) {
      ops.push(
        this.supabase.from('film_actors').insert(
          newActors.map((a) => ({
            id: a.id,
            user_id: user.id,
            name: a.name,
            region_id: a.regionId,
          }))
        )
      );
    }

    const uploadPromise = payload.posterFile
      ? this.uploadCompressedToStorage(`${user.id}/${cardId}`, payload.posterFile)
      : Promise.resolve(null);

    const [results, uploadRes] = await Promise.all([Promise.all(ops), uploadPromise]);
    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) {
      if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
      return this.handleSyncError('Không thể cập nhật phim', firstErr);
    }

    let persistedPosterImg = newPosterImg;
    if (uploadRes) {
      if ('error' in uploadRes) {
        if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
        this.errorMessage.set(`Tải ảnh bìa thất bại: ${uploadRes.error}`);
        persistedPosterImg = null;
      } else if (newPosterImg) {
        persistedPosterImg = {
          ...newPosterImg,
          url: uploadRes.publicUrl,
          storagePath: uploadRes.storagePath,
        };
        this.regions.update((regs) =>
          regs.map((r) => ({
            ...r,
            categories: r.categories.map((c) => ({
              ...c,
              cards: c.cards.map((card) =>
                card.id !== cardId
                  ? card
                  : {
                      ...card,
                      images: card.images.map((img) =>
                        img.id === newPosterImg!.id ? persistedPosterImg! : img
                      ),
                    }
              ),
            })),
          }))
        );
        if (tempPosterBlobUrl) URL.revokeObjectURL(tempPosterBlobUrl);
      }
    }

    const childOps: PromiseLike<{ error: any }>[] = [
      this.supabase.from('film_card_categories').insert(
        updatedCard.categoryIds.map((cid) => ({
          user_id: user.id,
          card_id: cardId,
          category_id: cid,
        }))
      ),
    ];
    if (resolvedActors.length > 0) {
      childOps.push(
        this.supabase.from('film_card_actors').insert(
          resolvedActors.map((a) => ({
            user_id: user.id,
            card_id: cardId,
            actor_id: a.id,
          }))
        )
      );
    }
    if (posterChanged && persistedPosterImg) {
      childOps.push(
        this.supabase.from('film_card_images').insert({
          id: persistedPosterImg.id,
          user_id: user.id,
          card_id: cardId,
          url: persistedPosterImg.url,
          storage_path: persistedPosterImg.storagePath ?? null,
        })
      );
    }
    if (linkChanged && newSingleLink) {
      childOps.push(
        this.supabase.from('film_card_links').insert({
          id: newSingleLink.id,
          user_id: user.id,
          card_id: cardId,
          label: newSingleLink.label,
          href: newSingleLink.href,
        })
      );
    }
    if (childOps.length > 0) {
      const childRes = await Promise.all(childOps);
      const childErr = childRes.find((r) => r.error)?.error;
      if (childErr) this.handleSyncError('Không thể cập nhật đầy đủ phim', childErr);
    }
  }

  // ── Actor CRUD ────────────────────────────────────────────────────────────────
  async addActor(payload: ActorPayload) {
    const user = this.auth.user();
    const clean = this.normalizeName(payload.name);
    if (!user || !clean) return;

    let avatarUrl = payload.avatarUrl?.trim() || null;
    let tempBlobUrl: string | null = null;
    let storagePath: string | null = null;

    if (payload.file) {
      if (this.isLocalMode) {
        avatarUrl = await this.fileToDataUrl(payload.file);
      } else {
        tempBlobUrl = URL.createObjectURL(payload.file);
        avatarUrl = tempBlobUrl;
      }
    }

    const { resolvedTags, newRows: newTags } = this.prepareTagsOptimistically(
      payload.tagIds ?? [],
      payload.newTagNames ?? []
    );

    const actorId = crypto.randomUUID();
    const regionId = payload.regionId || this.activeRegion()?.id || null;
    const newActor: Actor = {
      id: actorId,
      name: clean,
      regionId,
      avatarUrl,
      storagePath,
      note: payload.note?.trim() || null,
      tags: resolvedTags,
      images: [],
    };

    // Optimistic UI update (0ms!)
    this.actors.update((list) =>
      [...list, newActor].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    );
    if (this.isLocalMode) return;

    if (payload.file) {
      const uploadRes = await this.uploadCompressedToStorage(`${user.id}/actors`, payload.file);
      if ('error' in uploadRes) {
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
        this.errorMessage.set(`Tải ảnh diễn viên thất bại: ${uploadRes.error}`);
        avatarUrl = null;
      } else {
        avatarUrl = uploadRes.publicUrl;
        storagePath = uploadRes.storagePath;
        this.actors.update((list) =>
          list.map((a) => (a.id === actorId ? { ...a, avatarUrl, storagePath } : a))
        );
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
      }
    }

    const ops: PromiseLike<{ error: any }>[] = [
      this.supabase.from('film_actors').insert({
        id: actorId,
        user_id: user.id,
        name: clean,
        region_id: regionId,
        avatar_url: avatarUrl,
        storage_path: storagePath,
        note: newActor.note,
      }),
    ];
    if (newTags.length > 0) {
      ops.push(
        this.supabase.from('film_actor_tags').insert(
          newTags.map((t) => ({ id: t.id, user_id: user.id, name: t.name }))
        )
      );
    }

    const results = await Promise.all(ops);
    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) return this.handleSyncError('Không thể thêm diễn viên', firstErr);

    if (resolvedTags.length > 0) {
      const { error: linkErr } = await this.supabase.from('film_actor_tag_links').insert(
        resolvedTags.map((t) => ({
          user_id: user.id,
          actor_id: actorId,
          tag_id: t.id,
        }))
      );
      if (linkErr) this.handleSyncError('Không thể gắn thể loại cho diễn viên', linkErr);
    }
  }

  async updateActor(actorId: string, payload: ActorPayload) {
    const user = this.auth.user();
    const clean = this.normalizeName(payload.name);
    if (!user || !clean) return;

    const existing = this.actors().find((a) => a.id === actorId);
    let avatarUrl = payload.avatarUrl?.trim() || null;
    let tempBlobUrl: string | null = null;
    let storagePath = existing?.storagePath ?? null;
    const oldStoragePath = existing?.storagePath ?? null;
    let removeOldStorage = false;

    if (payload.file) {
      if (this.isLocalMode) {
        avatarUrl = await this.fileToDataUrl(payload.file);
        storagePath = null;
      } else {
        tempBlobUrl = URL.createObjectURL(payload.file);
        avatarUrl = tempBlobUrl;
        if (oldStoragePath) removeOldStorage = true;
      }
    } else if (avatarUrl !== existing?.avatarUrl && oldStoragePath) {
      removeOldStorage = true;
      storagePath = null;
    }

    const { resolvedTags, newRows: newTags } = this.prepareTagsOptimistically(
      payload.tagIds ?? [],
      payload.newTagNames ?? []
    );

    const updatedActor: Actor = {
      id: actorId,
      name: clean,
      regionId: payload.regionId || null,
      avatarUrl,
      storagePath,
      note: payload.note?.trim() || null,
      tags: resolvedTags,
      images: existing?.images ?? [],
    };

    // Optimistic UI update (0ms!) across both actors list & all cards referencing this actor
    this.actors.update((list) =>
      list
        .map((a) => (a.id === actorId ? updatedActor : a))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    );
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          cards: c.cards.map((card) => ({
            ...card,
            actors: card.actors.map((a) => (a.id === actorId ? updatedActor : a)),
          })),
        })),
      }))
    );

    if (this.isLocalMode) return;
    if (removeOldStorage && oldStoragePath) {
      this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove([oldStoragePath]);
    }
    if (payload.file) {
      const uploadRes = await this.uploadCompressedToStorage(`${user.id}/actors`, payload.file);
      if ('error' in uploadRes) {
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
        this.errorMessage.set(`Tải ảnh diễn viên thất bại: ${uploadRes.error}`);
        return;
      }
      avatarUrl = uploadRes.publicUrl;
      storagePath = uploadRes.storagePath;
      const syncedActor: Actor = { ...updatedActor, avatarUrl, storagePath };
      this.actors.update((list) => list.map((a) => (a.id === actorId ? syncedActor : a)));
      this.regions.update((regs) =>
        regs.map((r) => ({
          ...r,
          categories: r.categories.map((c) => ({
            ...c,
            cards: c.cards.map((card) => ({
              ...card,
              actors: card.actors.map((a) => (a.id === actorId ? syncedActor : a)),
            })),
          })),
        }))
      );
      if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
    }

    const ops: PromiseLike<{ error: any }>[] = [
      this.supabase
        .from('film_actors')
        .update({
          name: clean,
          region_id: updatedActor.regionId,
          avatar_url: avatarUrl,
          storage_path: storagePath,
          note: updatedActor.note,
        })
        .eq('id', actorId),
      this.supabase.from('film_actor_tag_links').delete().eq('actor_id', actorId),
    ];
    if (newTags.length > 0) {
      ops.push(
        this.supabase.from('film_actor_tags').insert(
          newTags.map((t) => ({ id: t.id, user_id: user.id, name: t.name }))
        )
      );
    }

    const results = await Promise.all(ops);
    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) return this.handleSyncError('Không thể cập nhật diễn viên', firstErr);

    if (resolvedTags.length > 0) {
      const { error: linkErr } = await this.supabase.from('film_actor_tag_links').insert(
        resolvedTags.map((t) => ({
          user_id: user.id,
          actor_id: actorId,
          tag_id: t.id,
        }))
      );
      if (linkErr) this.handleSyncError('Không thể cập nhật thể loại diễn viên', linkErr);
    }
  }

  // ── Media ─────────────────────────────────────────────────────────────────────
  async setCardSingleLink(cardId: string, href: string) {
    const user = this.auth.user();
    if (!user) return;
    const cleanHref = this.normalizeUrl(href);
    const newLink: MediaLink | null = cleanHref
      ? { id: crypto.randomUUID(), label: 'Link phim', href: cleanHref }
      : null;

    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          cards: c.cards.map((card) =>
            card.id !== cardId ? card : { ...card, links: newLink ? [newLink] : [] }
          ),
        })),
      }))
    );

    if (this.isLocalMode) return;
    const { error: delErr } = await this.supabase
      .from('film_card_links')
      .delete()
      .eq('card_id', cardId);
    if (delErr) return this.handleSyncError('Không thể cập nhật link phim', delErr);

    if (newLink) {
      const { error: insErr } = await this.supabase.from('film_card_links').insert({
        id: newLink.id,
        user_id: user.id,
        card_id: cardId,
        label: newLink.label,
        href: newLink.href,
      });
      if (insErr) this.handleSyncError('Không thể lưu link phim', insErr);
    }
  }

  // ── Actor Gallery Images ──────────────────────────────────────────────────────
  async addActorImage(actorId: string, url: string, caption?: string) {
    const user = this.auth.user();
    const cleanUrl = url.trim();
    if (!user || !cleanUrl) return;

    const id = crypto.randomUUID();
    const img: MediaImage = { id, url: cleanUrl, caption: caption?.trim() || undefined };

    this.actors.update((list) =>
      list.map((a) => (a.id !== actorId ? a : { ...a, images: [...a.images, img] }))
    );

    if (this.isLocalMode) return;
    const { error } = await this.supabase.from('film_actor_images').insert({
      id,
      user_id: user.id,
      actor_id: actorId,
      url: cleanUrl,
      caption: caption?.trim() || null,
    });
    if (error) this.handleSyncError('Không thể thêm ảnh diễn viên', error);
  }

  async uploadActorImage(actorId: string, file: File, caption?: string) {
    const user = this.auth.user();
    if (!user) return;

    const id = crypto.randomUUID();
    let publicUrl = '';
    let tempBlobUrl: string | null = null;
    let storagePath: string | null = null;

    if (this.isLocalMode) {
      publicUrl = await this.fileToDataUrl(file);
    } else {
      tempBlobUrl = URL.createObjectURL(file);
      publicUrl = tempBlobUrl;
    }

    const img: MediaImage = {
      id,
      url: publicUrl,
      storagePath,
      caption: caption?.trim() || undefined,
    };

    // Optimistic UI update (0ms!)
    this.actors.update((list) =>
      list.map((a) => (a.id !== actorId ? a : { ...a, images: [...a.images, img] }))
    );

    if (this.isLocalMode) return;
    const uploadRes = await this.uploadCompressedToStorage(`${user.id}/actors/${actorId}`, file);
    if ('error' in uploadRes) {
      if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
      this.actors.update((list) =>
        list.map((a) =>
          a.id !== actorId ? a : { ...a, images: a.images.filter((x) => x.id !== id) }
        )
      );
      this.errorMessage.set(`Tải ảnh diễn viên thất bại: ${uploadRes.error}`);
      return;
    }
    publicUrl = uploadRes.publicUrl;
    storagePath = uploadRes.storagePath;
    this.actors.update((list) =>
      list.map((a) =>
        a.id !== actorId
          ? a
          : {
              ...a,
              images: a.images.map((x) =>
                x.id === id ? { ...x, url: publicUrl, storagePath } : x
              ),
            }
      )
    );
    if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);

    const { error: dbError } = await this.supabase.from('film_actor_images').insert({
      id,
      user_id: user.id,
      actor_id: actorId,
      url: publicUrl,
      storage_path: storagePath,
      caption: caption?.trim() || null,
    });
    if (dbError) this.handleSyncError('Lưu thông tin ảnh diễn viên thất bại', dbError);
  }

  // ── Film Timestamped Moments ──────────────────────────────────────────────────
  async addCardMoment(
    cardId: string,
    payload: { timestampLabel: string; imageUrl?: string | null; file?: File | null; note?: string | null }
  ) {
    const user = this.auth.user();
    if (!user) return;

    const cleanTime = payload.timestampLabel.trim();
    const cleanNote = payload.note?.trim() || null;
    let finalImageUrl = payload.imageUrl?.trim() || null;
    let tempBlobUrl: string | null = null;
    let storagePath: string | null = null;

    if (!cleanTime && !finalImageUrl && !payload.file && !cleanNote) return;

    if (payload.file) {
      if (this.isLocalMode) {
        finalImageUrl = await this.fileToDataUrl(payload.file);
      } else {
        tempBlobUrl = URL.createObjectURL(payload.file);
        finalImageUrl = tempBlobUrl;
      }
    }

    const id = crypto.randomUUID();
    const moment: FilmMoment = {
      id,
      timestampLabel: cleanTime,
      imageUrl: finalImageUrl,
      storagePath,
      note: cleanNote,
    };

    // Optimistic UI update (0ms!)
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          cards: c.cards.map((card) =>
            card.id !== cardId ? card : { ...card, moments: [...card.moments, moment] }
          ),
        })),
      }))
    );

    if (this.isLocalMode) return;
    if (payload.file) {
      const uploadRes = await this.uploadCompressedToStorage(
        `${user.id}/${cardId}/moments`,
        payload.file
      );
      if ('error' in uploadRes) {
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
        this.errorMessage.set(`Tải ảnh khoảnh khắc thất bại: ${uploadRes.error}`);
        finalImageUrl = null;
      } else {
        finalImageUrl = uploadRes.publicUrl;
        storagePath = uploadRes.storagePath;
        this.regions.update((regs) =>
          regs.map((r) => ({
            ...r,
            categories: r.categories.map((c) => ({
              ...c,
              cards: c.cards.map((card) =>
                card.id !== cardId
                  ? card
                  : {
                      ...card,
                      moments: card.moments.map((m) =>
                        m.id === id ? { ...m, imageUrl: finalImageUrl, storagePath } : m
                      ),
                    }
              ),
            })),
          }))
        );
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
      }
    }

    const { error } = await this.supabase.from('film_card_moments').insert({
      id,
      user_id: user.id,
      card_id: cardId,
      timestamp_label: cleanTime,
      image_url: finalImageUrl,
      storage_path: storagePath,
      note: cleanNote,
    });
    if (error) this.handleSyncError('Không thể lưu ghi chú khoảnh khắc', error);
  }

  async updateCardMoment(
    cardId: string,
    momentId: string,
    payload: {
      timestampLabel: string;
      imageUrl?: string | null;
      file?: File | null;
      clearImage?: boolean;
      note?: string | null;
    }
  ) {
    const user = this.auth.user();
    if (!user) return;

    const card = this.allCards().find((c) => c.id === cardId);
    const existing = card?.moments.find((m) => m.id === momentId);
    if (!existing) return;

    const cleanTime = payload.timestampLabel.trim();
    const cleanNote = payload.note?.trim() || null;
    let finalImageUrl: string | null = existing.imageUrl ?? null;
    let tempBlobUrl: string | null = null;
    let storagePath: string | null = existing.storagePath ?? null;
    const oldStoragePath = existing.storagePath ?? null;
    let removeOldStorage = false;

    if (payload.file) {
      if (this.isLocalMode) {
        finalImageUrl = await this.fileToDataUrl(payload.file);
        storagePath = null;
      } else {
        tempBlobUrl = URL.createObjectURL(payload.file);
        finalImageUrl = tempBlobUrl;
        if (oldStoragePath) removeOldStorage = true;
      }
    } else if (payload.clearImage) {
      finalImageUrl = null;
      storagePath = null;
      if (oldStoragePath) removeOldStorage = true;
    } else if (payload.imageUrl !== undefined) {
      const trimmed = payload.imageUrl?.trim() || null;
      if (trimmed !== (existing.imageUrl ?? null)) {
        finalImageUrl = trimmed;
        storagePath = null;
        if (oldStoragePath) removeOldStorage = true;
      }
    }

    if (!cleanTime && !finalImageUrl && !cleanNote) return;

    const updated: FilmMoment = {
      id: momentId,
      timestampLabel: cleanTime,
      imageUrl: finalImageUrl,
      storagePath,
      note: cleanNote,
    };

    // Optimistic UI update (0ms!)
    this.regions.update((regs) =>
      regs.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          cards: c.cards.map((item) =>
            item.id !== cardId
              ? item
              : { ...item, moments: item.moments.map((m) => (m.id === momentId ? updated : m)) }
          ),
        })),
      }))
    );

    if (this.isLocalMode) return;
    if (removeOldStorage && oldStoragePath) {
      this.supabase.storage.from(SUPABASE_CONFIG.storageBucket).remove([oldStoragePath]);
    }
    if (payload.file) {
      const uploadRes = await this.uploadCompressedToStorage(
        `${user.id}/${cardId}/moments`,
        payload.file
      );
      if ('error' in uploadRes) {
        if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
        this.errorMessage.set(`Tải ảnh khoảnh khắc thất bại: ${uploadRes.error}`);
        return;
      }
      finalImageUrl = uploadRes.publicUrl;
      storagePath = uploadRes.storagePath;
      this.regions.update((regs) =>
        regs.map((r) => ({
          ...r,
          categories: r.categories.map((c) => ({
            ...c,
            cards: c.cards.map((item) =>
              item.id !== cardId
                ? item
                : {
                    ...item,
                    moments: item.moments.map((m) =>
                      m.id === momentId ? { ...m, imageUrl: finalImageUrl, storagePath } : m
                    ),
                  }
            ),
          })),
        }))
      );
      if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
    }

    const { error } = await this.supabase
      .from('film_card_moments')
      .update({
        timestamp_label: cleanTime,
        image_url: finalImageUrl,
        storage_path: storagePath,
        note: cleanNote,
      })
      .eq('id', momentId);
    if (error) this.handleSyncError('Không thể cập nhật ghi chú khoảnh khắc', error);
  }

  // ── Panel & Lightbox ──────────────────────────────────────────────────────────
  openPanel(cardId: string, panel: 'images' | 'links') {
    this.activeMedia.set({ targetType: 'card', targetId: cardId, panel });
  }

  openActorPanel(actorId: string, panel: 'images' | 'links') {
    const am = this.activeMedia();
    if (am?.targetType === 'actor' && am.targetId === actorId && am.panel === panel) {
      this.activeMedia.set(null);
    } else {
      this.activeMedia.set({ targetType: 'actor', targetId: actorId, panel });
    }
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

  clearError() {
    this.errorMessage.set(null);
  }
}
