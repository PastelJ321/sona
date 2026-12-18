export type ProjectAuthorship = 'individual' | 'member-linked' | 'club';

export type ProjectCategory = '게임' | '소프트웨어' | '웹' | '실험';

export type PaperRevealKind =
  | 'folding-box'
  | 'accordion-spread'
  | 'popup-diorama'
  | 'collage-envelope';

export type DetailLayoutKind =
  | 'poster-spread'
  | 'editorial-folio'
  | 'arcade-diorama'
  | 'case-dossier';

export type GalleryTransitionKind =
  | 'paper-flip'
  | 'poster-unfold'
  | 'photo-slide'
  | 'collage-slice';

export type MotionPresetKind = 'playful' | 'precise' | 'energetic' | 'suspenseful';

export type ClayTokenShape =
  | 'star-blob'
  | 'nib-pebble'
  | 'stopwatch-pill'
  | 'keyhole-stamp'
  | 'wave-disc';

export type ProjectSectionKind =
  | 'gallery'
  | 'subItems'
  | 'formats'
  | 'controls'
  | 'overview'
  | 'notes';

export interface ProjectScreenshot {
  id: string;
  src: string;
  alt: string;
  label: string;
  caption: string;
  badge?: string;
  width: number;
  height: number;
}

export interface ProjectSubItem {
  title: string;
  genre: string;
  summary: string;
  url: string;
  ctaLabel: string;
  accent: string;
}

export interface ProjectFormatIcon {
  code: string;
  label: string;
  src: string;
  note: string;
}

export interface ProjectHighlight {
  index: string;
  title: string;
  body: string;
}

export interface ProjectControlItem {
  input: string;
  action: string;
  platform?: 'desktop' | 'mobile' | 'all';
}

export interface ProjectDeviceSupport {
  desktop: boolean;
  mobile: boolean;
  note?: string;
}

export interface ProjectSecondaryLink {
  label: string;
  url: string;
  kind: 'repo' | 'app' | 'info' | 'game';
}

export interface ProjectArtwork {
  posterSrc?: string;
  coverSrc?: string;
  coverAlt?: string;
  wordmarkSrc?: string;
  wordmarkAlt?: string;
  wordmarkLightPlate?: boolean;
  iconSrc?: string;
  iconAlt?: string;
}

export interface ProjectPresentationPalette {
  /** Base paper or dossier tone for this exhibition */
  paper: string;
  /** Elevated inner slip / mount tone */
  surface: string;
  /** Primary editorial ink (WCAG AA >= 4.5:1 on paper & surface) */
  ink: string;
  /** Muted secondary ink (WCAG AA >= 4.5:1 on paper & surface) */
  muted: string;
  /** Signature print / box accent */
  accent: string;
  /** Ink rendered on top of accent button/stamp */
  accentInk: string;
  /** Supporting handcrafted colour */
  secondary: string;
  /** Small wax/clay seal colour */
  seal: string;
  /** Hairline border color */
  border: string;
}

export interface ProjectPresentationConfig {
  layout: DetailLayoutKind;
  reveal: PaperRevealKind;
  galleryTransition: GalleryTransitionKind;
  motion: MotionPresetKind;
  headerTone: 'paper' | 'glass-light' | 'ink';
  paperTreatment: {
    stock: 'warm-paper' | 'soft-chalk' | 'kraft-board' | 'tinted-print';
    edgeStyle: 'clean-cut' | 'deckle' | 'perforated' | 'notched';
    boxLabel: string;
  };
  typography: {
    displayStyle: 'cutout' | 'editorial' | 'pixel-stamp' | 'stencil-dossier';
    stampLabel: string;
  };
  palette: ProjectPresentationPalette;
  clayToken: {
    shape: ClayTokenShape;
    color: string;
    label: string;
  };
}

/**
 * Raw entry authored per project in `src/data/projects/entries/*.ts`.
 * Optional fields may be omitted cleanly when unknown — the exhibition engine
 * adapts gracefully without fabricated copy or broken layouts.
 */
export interface ProjectDefinition {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  englishTitle: string;
  creatorIds: string[];
  creatorRole: string;
  authorship: ProjectAuthorship;
  authorshipLabel: string;
  category: ProjectCategory;
  categoryEn: string;
  tags: string[];
  year: number;
  publishedAt?: string;
  phase: 'public' | 'development' | 'prototype';
  status: string;
  tagline: string;
  description?: string;
  extendedDescription?: string[];
  externalUrl: string;
  externalLabel: string;
  hostingNotice?: string;
  repositoryUrl?: string;
  secondaryLinks?: ProjectSecondaryLink[];
  artwork?: ProjectArtwork;
  screenshots?: ProjectScreenshot[];
  controls?: ProjectControlItem[];
  deviceSupport?: ProjectDeviceSupport;
  highlights?: ProjectHighlight[];
  subItems?: ProjectSubItem[];
  formatIcons?: ProjectFormatIcon[];
  honestNotes?: string[];
  featured: boolean;
  featuredOrder?: number;
  relatedSlugs?: string[];
  contentSections?: ProjectSectionKind[];
  presentation: ProjectPresentationConfig;
}

/**
 * Resolved project record enriched deterministically by the Project Registry.
 */
export interface ProjectRecord extends ProjectDefinition {
  /** Stable deterministic zero-padded index derived from registry order ("01", "02", ...) */
  indexLabel: string;
  /** Order number (1-based) */
  orderNumber: number;
  /** Resolved disambiguated creator display string (e.g. "2학년 7반 최예진") */
  creatorDisplay: string;
  /** Short creator names for compact metadata when needed */
  creatorNames: string[];
  /** Guaranteed array (empty when screenshots are omitted) */
  screenshots: ProjectScreenshot[];
  /** Guaranteed array */
  secondaryLinks: ProjectSecondaryLink[];
  /** Guaranteed array */
  highlights: ProjectHighlight[];
  /** Guaranteed section order */
  contentSections: ProjectSectionKind[];
}
