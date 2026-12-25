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

export interface Card {
  id: string;
  title: string;
  images: MediaImage[];
  links: MediaLink[];
  color?: string;
}

export interface Category {
  id: string;
  name: string;
  cards: Card[];
}

export interface Region {
  id: string;
  name: string;
  categories: Category[];
}

export type ModalType = 'confirm-delete' | 'add-region' | 'add-category' | 'add-card' | 'add-image' | 'add-link' | null;

export interface ModalState {
  type: ModalType;
  title?: string;
  message?: string;
  onConfirm?: () => void;
}

export type ActivePanel = 'images' | 'links' | null;

export interface ActiveMedia {
  cardId: string;
  panel: ActivePanel;
}
