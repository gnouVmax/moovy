export interface MediaImage {
  id: string;
  url: string;
  storagePath?: string | null;
  caption?: string;
}

export interface MediaLink {
  id: string;
  label: string;
  href: string;
}

export interface FilmMoment {
  id: string;
  timestampLabel: string;
  imageUrl?: string | null;
  storagePath?: string | null;
  note?: string | null;
}

export interface ActorFilmLink {
  id: string;
  label: string;
  href: string;
  cardId: string;
  cardTitle: string;
}

export interface ActorTag {
  id: string;
  name: string;
}

export interface Actor {
  id: string;
  name: string;
  avatarUrl?: string | null;
  storagePath?: string | null;
  regionId?: string | null;
  note?: string | null;
  tags: ActorTag[];
  images: MediaImage[];
}

export interface Card {
  id: string;
  title: string;
  categoryId: string;
  regionId: string;
  regionName?: string;
  categoryName?: string;
  images: MediaImage[];
  links: MediaLink[];
  moments: FilmMoment[];
  actors: Actor[];
  color?: string;
}

export interface Category {
  id: string;
  name: string;
  regionId: string;
  cards: Card[];
  mappedActorTags: ActorTag[];
}

export interface Region {
  id: string;
  name: string;
  categories: Category[];
}

export type DashboardTab = 'films' | 'actors';

export type BulkDeleteType =
  | 'region'
  | 'category'
  | 'card'
  | 'actor'
  | 'actorTag'
  | 'actorImage'
  | 'image'
  | 'link'
  | 'moment';

export type ModalType =
  | 'confirm-delete'
  | 'add-region'
  | 'edit-region'
  | 'add-category'
  | 'edit-category'
  | 'add-card'
  | 'edit-card'
  | 'add-actor'
  | 'edit-actor'
  | 'add-actor-tag'
  | 'edit-actor-tag'
  | null;

export interface ModalState {
  type: ModalType;
  title?: string;
  message?: string;
  onConfirm?: () => void;
  entityId?: string;
  initialValue?: string;
  card?: Card;
  actor?: Actor;
  category?: Category;
  actorTag?: ActorTag;
}

export type ActivePanel = 'images' | 'links' | null;

export interface ActiveMedia {
  targetType: 'card' | 'actor';
  targetId: string;
  panel: ActivePanel;
}
