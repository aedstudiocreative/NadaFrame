export type AspectRatioId = '9:16' | '1:1' | '16:9' | '4:5';

export interface AspectRatioPreset {
  id: AspectRatioId;
  label: string;
  desc: string;
  width: number;
  height: number;
  ratio: number;
}

export type MediaType = 'image' | 'video';

export interface MediaItem {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  width?: number;
  height?: number;
  duration?: number; // for videos
  isStarter?: boolean;
}

export type FitMode = 'cover' | 'contain' | 'blur-bg';

export interface AudioTrack {
  id: string;
  name: string;
  artist: string;
  url?: string;
  duration: number;
  isDemo?: boolean;
  demoStyle?: 'lofi' | 'synthwave' | 'acoustic' | 'house';
  bpm?: number;
}

export type EqPresetId = 'normal' | 'bass' | 'vocal' | 'lofi' | 'bright';

export interface AudioTrimState {
  start: number; // seconds
  end: number; // seconds
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  volume: number; // 0 to 1.5
  loop: boolean;
  videoVolume: number; // 0 to 1
  playbackRate: number; // 0.5 to 2.0
  bassGain: number; // -12 to 12 dB
  trebleGain: number; // -12 to 12 dB
  eqPreset: EqPresetId;
}

export interface VisualFilterValues {
  presetId: string;
  brightness: number; // 50 - 150
  contrast: number; // 50 - 160
  saturate: number; // 0 - 200
  warmth: number; // -50 - 50 (implemented via sepia/hue/overlay)
  blur: number; // 0 - 20
  sepia: number; // 0 - 100
  hueRotate: number; // -180 - 180
  vignette: number; // 0 - 100
  grain: number; // 0 - 100
  overlayEffect: OverlayEffectId;
}

export type OverlayEffectId =
  | 'none'
  | 'dust'
  | 'vhs'
  | 'light-leak'
  | 'bokeh'
  | 'rain'
  | 'stars'
  | 'pulse-vignette';

export interface FilterPreset {
  id: string;
  name: string;
  values: Omit<VisualFilterValues, 'presetId' | 'overlayEffect'>;
  tint?: string;
}

export type VisualizerCategoryId =
  | 'all'
  | 'trendy'
  | 'retro'
  | 'spectrum'
  | 'radial'
  | 'wave'
  | 'particle'
  | 'player'
  | 'geometric'
  | 'social'
  | 'abstract';

export type VisualizerArchetype =
  | 'bars-rounded'
  | 'bars-peak'
  | 'bars-mirror'
  | 'bars-led'
  | 'bars-stacked'
  | 'bars-needles'
  | 'bars-inverted'
  | 'bars-diagonal'
  | 'bars-isometric'
  | 'bars-helix'
  | 'bars-equalizer'
  | 'bars-glass'
  | 'bars-micro'
  | 'bars-cascade'
  | 'bars-skyline'
  | 'bars-ribbon'
  | 'bars-pyramid'
  | 'bars-subbass'
  | 'radial-halo'
  | 'radial-sunburst'
  | 'radial-vinyl'
  | 'radial-radar'
  | 'radial-pulse'
  | 'radial-orbital'
  | 'radial-eclipse'
  | 'radial-mandala'
  | 'radial-compass'
  | 'radial-dual'
  | 'radial-vortex'
  | 'radial-flower'
  | 'radial-iris'
  | 'radial-harmonic'
  | 'radial-galaxy'
  | 'radial-clock'
  | 'radial-corona'
  | 'radial-crescent'
  | 'wave-silk'
  | 'wave-triple'
  | 'wave-hills'
  | 'wave-dna'
  | 'wave-ribbon'
  | 'wave-electric'
  | 'wave-horizon'
  | 'wave-liquid'
  | 'wave-seismo'
  | 'wave-mirror'
  | 'wave-aurora'
  | 'wave-string'
  | 'wave-mesh'
  | 'wave-ekg'
  | 'wave-echo'
  | 'part-starfield'
  | 'part-firefly'
  | 'part-confetti'
  | 'part-bubbles'
  | 'part-snow'
  | 'part-fountain'
  | 'part-constellation'
  | 'part-meteor'
  | 'part-ember'
  | 'part-plasma'
  | 'part-matrix'
  | 'part-bokeh'
  | 'part-swarm'
  | 'part-ripples'
  | 'part-supernova'
  | 'player-vinyl-card'
  | 'player-minimal'
  | 'player-cassette'
  | 'player-glass'
  | 'player-spotify'
  | 'player-story'
  | 'player-editorial'
  | 'player-polaroid'
  | 'player-lyricbox'
  | 'player-podcast'
  | 'player-boombox'
  | 'player-timecode'
  | 'player-brutalist'
  | 'player-poster'
  | 'geo-hexagon'
  | 'geo-prism'
  | 'geo-sacred'
  | 'geo-tunnel'
  | 'geo-polygon'
  | 'geo-diamond'
  | 'geo-glitch'
  | 'geo-sphere'
  | 'geo-kaleido'
  | 'geo-cubes'
  | 'geo-labyrinth'
  | 'geo-sonar'
  | 'geo-star'
  | 'geo-chevron'
  | 'geo-tesseract'
  | 'soc-tiktok'
  | 'soc-reels'
  | 'soc-border'
  | 'soc-corners'
  | 'soc-letterbox'
  | 'soc-beatvignette'
  | 'soc-ticker'
  | 'soc-split'
  | 'soc-topbottom'
  | 'soc-heart'
  | 'soc-viewfinder'
  | 'soc-beatzoom'
  | 'soc-dualframe'
  | 'abs-blob'
  | 'abs-ink'
  | 'abs-flame'
  | 'abs-lightning'
  | 'abs-smoke'
  | 'abs-aurora'
  | 'abs-lava'
  | 'abs-ferro'
  | 'abs-refract'
  | 'abs-sand'
  | 'abs-ribbon3d'
  | 'abs-energy'
  | 'ret-vu'
  | 'ret-crt'
  | 'ret-reel'
  | 'ret-synthsun'
  | 'ret-vaporgrid'
  | 'ret-radio'
  | 'ret-cassettebar'
  | 'ret-oscillo'
  | 'tr-y2k'
  | 'tr-island'
  | 'tr-dotmatrix'
  | 'tr-liquidmetal'
  | 'tr-glassbar'
  | 'tr-neontube'
  | 'tr-vinylslice'
  | 'tr-beatring';

export interface VisualizerPreset {
  id: string;
  name: string;
  category: Exclude<VisualizerCategoryId, 'all'>;
  archetype: VisualizerArchetype;
  tag: string;
  defaultPrimary: string;
  defaultSecondary: string;
  defaultPosY: number; // 0.15 to 0.88
  defaultScale: number; // 0.5 to 1.5
  barCount?: number;
  variant?: number; // subtle stylistic modifier
}

export type VisualizerBlendMode = 'source-over' | 'screen' | 'lighter' | 'overlay';

export interface VisualizerSettings {
  presetId: string;
  enabled: boolean;
  primaryColor: string;
  secondaryColor: string;
  opacity: number; // 0.1 - 1
  scale: number; // 0.4 - 2.0
  posX: number; // 0 - 1
  posY: number; // 0 - 1
  sensitivity: number; // 0.5 - 2.5
  smoothing: number; // 0.3 - 0.94
  thickness: number; // 0.5 - 2.2
  glow: number; // 0 - 30
  blendMode: VisualizerBlendMode;
  beatReactBg: boolean;
  beatZoomAmount: number; // 0 - 0.12
  mirror: boolean;
}

export interface TextOverlaySettings {
  enabled: boolean;
  title: string;
  subtitle: string;
  fontFamily: 'sans' | 'serif' | 'mono';
  fontSize: number; // 18 - 76
  color: string;
  align: 'left' | 'center' | 'right';
  posY: number; // 0.08 - 0.9
  shadow: boolean;
  backdropBlur: boolean;
}

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
}

export type WorkspaceTab = 'media' | 'audio' | 'visualizer' | 'filter' | 'text';
export type TopNavView = 'editor' | 'gallery' | 'filters';

export interface ExportConfig {
  resolution: '720p' | '1080p';
  fps: 30 | 60;
  format: 'webm' | 'mp4';
}
