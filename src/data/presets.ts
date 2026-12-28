import starterCoastImg from '../assets/images/starter_coastal_drive_1798465669108.jpg';
import starterTokyoImg from '../assets/images/starter_lofi_sunset_1798465667023.jpg';
import starterSeoulImg from '../assets/images/starter_neon_street_1798465666610.jpg';
import starterVinylImg from '../assets/images/starter_vinyl_studio_1798465665619.jpg';
import {
  AspectRatioPreset,
  AudioTrack,
  ColorPalette,
  FilterPreset,
  MediaItem,
  OverlayEffectId,
  VisualizerCategoryId,
} from '../types/studio';

export const ASPECT_RATIOS: AspectRatioPreset[] = [
  { id: '9:16', label: '9:16', desc: 'Reels · TikTok', width: 1080, height: 1920, ratio: 9 / 16 },
  { id: '1:1', label: '1:1', desc: 'Feed IG', width: 1080, height: 1080, ratio: 1 },
  { id: '16:9', label: '16:9', desc: 'YouTube', width: 1920, height: 1080, ratio: 16 / 9 },
  { id: '4:5', label: '4:5', desc: 'Potret IG', width: 1080, height: 1350, ratio: 4 / 5 },
];

export const STARTER_MEDIA: MediaItem[] = [
  {
    id: 'starter-tokyo',
    name: 'Senja Tokyo',
    type: 'image',
    url: starterTokyoImg,
    isStarter: true,
  },
  {
    id: 'starter-vinyl',
    name: 'Studio Vinyl',
    type: 'image',
    url: starterVinylImg,
    isStarter: true,
  },
  {
    id: 'starter-seoul',
    name: 'Gang Malam Seoul',
    type: 'image',
    url: starterSeoulImg,
    isStarter: true,
  },
  {
    id: 'starter-coast',
    name: 'Tebing Pesisir',
    type: 'image',
    url: starterCoastImg,
    isStarter: true,
  },
];

export const DEMO_TRACKS: AudioTrack[] = [
  {
    id: 'demo-lofi',
    name: 'Senja Tokyo',
    artist: 'Lo-Fi Beats',
    duration: 32,
    isDemo: true,
    demoStyle: 'lofi',
    bpm: 84,
  },
  {
    id: 'demo-synthwave',
    name: 'Neon Tengah Malam',
    artist: 'Synth Drive',
    duration: 30,
    isDemo: true,
    demoStyle: 'synthwave',
    bpm: 112,
  },
  {
    id: 'demo-acoustic',
    name: 'Pagi di Pesisir',
    artist: 'Akustik Hangat',
    duration: 32,
    isDemo: true,
    demoStyle: 'acoustic',
    bpm: 92,
  },
  {
    id: 'demo-house',
    name: 'Detak Kota',
    artist: 'Deep House',
    duration: 28,
    isDemo: true,
    demoStyle: 'house',
    bpm: 124,
  },
];

export const VISUALIZER_CATEGORIES: { id: VisualizerCategoryId; label: string; count: number }[] = [
  { id: 'all', label: 'Semua', count: 300 },
  { id: 'trendy', label: 'Kekinian & Y2K', count: 30 },
  { id: 'retro', label: 'Retro & Analog', count: 30 },
  { id: 'spectrum', label: 'Spektrum', count: 40 },
  { id: 'radial', label: 'Orbital', count: 40 },
  { id: 'wave', label: 'Gelombang', count: 32 },
  { id: 'particle', label: 'Partikel', count: 30 },
  { id: 'player', label: 'Pemutar', count: 28 },
  { id: 'geometric', label: 'Geometris', count: 28 },
  { id: 'social', label: 'Sosmed', count: 22 },
  { id: 'abstract', label: 'Abstrak', count: 20 },
];

export const COLOR_PALETTES: ColorPalette[] = [
  { id: 'nada-amber', name: 'Amber Nada', primary: '#D97706', secondary: '#FDE68A' },
  { id: 'gold', name: 'Emas Vinyl', primary: '#F59E0B', secondary: '#FEF3C7' },
  { id: 'copper', name: 'Tembaga Hangat', primary: '#B45309', secondary: '#FDBA74' },
  { id: 'ice', name: 'Putih Bersih', primary: '#FFFFFF', secondary: '#A1A1AA' },
  { id: 'coral', name: 'Koral Senja', primary: '#FF5A36', secondary: '#FFB347' },
  { id: 'cyan', name: 'Biru Samudra', primary: '#38BDF8', secondary: '#818CF8' },
  { id: 'emerald', name: 'Zamrud Segar', primary: '#34D399', secondary: '#A7F3D0' },
  { id: 'rose', name: 'Mawar Neon', primary: '#FB7185', secondary: '#FDE047' },
  { id: 'mint', name: 'Mint Cyber', primary: '#2DD4BF', secondary: '#38BDF8' },
  { id: 'violet', name: 'Ungu Malam', primary: '#C084FC', secondary: '#F472B6' },
  { id: 'sand', name: 'Pasir Pastel', primary: '#FDE68A', secondary: '#FCA5A5' },
  { id: 'mono', name: 'Monokrom', primary: '#E4E4E7', secondary: '#52525B' },
];

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'original',
    name: 'Original',
    values: { brightness: 100, contrast: 100, saturate: 100, warmth: 0, blur: 0, sepia: 0, hueRotate: 0, vignette: 0, grain: 0 },
  },
  {
    id: 'cinematic',
    name: 'Sinematik',
    values: { brightness: 95, contrast: 118, saturate: 90, warmth: 12, blur: 0, sepia: 10, hueRotate: -6, vignette: 42, grain: 18 },
    tint: 'rgba(15, 32, 48, 0.16)',
  },
  {
    id: 'moody',
    name: 'Moody',
    values: { brightness: 84, contrast: 124, saturate: 72, warmth: -10, blur: 0, sepia: 8, hueRotate: 0, vignette: 58, grain: 24 },
    tint: 'rgba(10, 14, 24, 0.2)',
  },
  {
    id: 'golden',
    name: 'Golden Hour',
    values: { brightness: 106, contrast: 108, saturate: 122, warmth: 36, blur: 0, sepia: 20, hueRotate: -4, vignette: 24, grain: 10 },
    tint: 'rgba(255, 160, 50, 0.14)',
  },
  {
    id: 'vintage90',
    name: 'Vintage 90an',
    values: { brightness: 102, contrast: 92, saturate: 82, warmth: 18, blur: 0, sepia: 32, hueRotate: 6, vignette: 38, grain: 42 },
    tint: 'rgba(220, 180, 120, 0.1)',
  },
  {
    id: 'bw',
    name: 'Hitam Putih',
    values: { brightness: 100, contrast: 122, saturate: 0, warmth: 0, blur: 0, sepia: 0, hueRotate: 0, vignette: 36, grain: 22 },
  },
  {
    id: 'noir',
    name: 'Film Noir',
    values: { brightness: 88, contrast: 148, saturate: 0, warmth: 0, blur: 0, sepia: 0, hueRotate: 0, vignette: 68, grain: 35 },
  },
  {
    id: 'cyber',
    name: 'Cyber Neon',
    values: { brightness: 98, contrast: 128, saturate: 158, warmth: -22, blur: 0, sepia: 0, hueRotate: -24, vignette: 34, grain: 8 },
    tint: 'rgba(16, 185, 255, 0.12)',
  },
  {
    id: 'pastel',
    name: 'Pastel Lembut',
    values: { brightness: 112, contrast: 86, saturate: 88, warmth: 14, blur: 0, sepia: 12, hueRotate: 8, vignette: 12, grain: 8 },
    tint: 'rgba(255, 210, 225, 0.14)',
  },
  {
    id: 'teal-orange',
    name: 'Teal & Orange',
    values: { brightness: 96, contrast: 122, saturate: 126, warmth: 20, blur: 0, sepia: 6, hueRotate: -12, vignette: 32, grain: 14 },
    tint: 'rgba(0, 110, 120, 0.16)',
  },
  {
    id: 'polaroid',
    name: 'Polaroid',
    values: { brightness: 108, contrast: 90, saturate: 86, warmth: 26, blur: 0, sepia: 28, hueRotate: -4, vignette: 28, grain: 28 },
    tint: 'rgba(245, 232, 195, 0.14)',
  },
  {
    id: 'warm-analog',
    name: 'Warm Analog',
    values: { brightness: 100, contrast: 110, saturate: 106, warmth: 32, blur: 0, sepia: 24, hueRotate: -2, vignette: 35, grain: 32 },
    tint: 'rgba(180, 95, 45, 0.12)',
  },
  {
    id: 'nordic',
    name: 'Dingin Nordik',
    values: { brightness: 102, contrast: 104, saturate: 74, warmth: -28, blur: 0, sepia: 0, hueRotate: 10, vignette: 22, grain: 12 },
    tint: 'rgba(90, 145, 210, 0.14)',
  },
  {
    id: 'vivid',
    name: 'Vivid Pop',
    values: { brightness: 104, contrast: 116, saturate: 168, warmth: 4, blur: 0, sepia: 0, hueRotate: 0, vignette: 14, grain: 0 },
  },
  {
    id: 'matte',
    name: 'Matte Pudar',
    values: { brightness: 106, contrast: 82, saturate: 78, warmth: 8, blur: 0, sepia: 14, hueRotate: 0, vignette: 28, grain: 20 },
  },
  {
    id: 'retro-vhs',
    name: 'Retro VHS',
    values: { brightness: 96, contrast: 114, saturate: 132, warmth: -8, blur: 1, sepia: 16, hueRotate: 18, vignette: 45, grain: 52 },
    tint: 'rgba(120, 40, 140, 0.12)',
  },
];

export const OVERLAY_EFFECTS: { id: OverlayEffectId; label: string }[] = [
  { id: 'none', label: 'Tanpa Efek' },
  { id: 'dust', label: 'Debu Film' },
  { id: 'vhs', label: 'Scanline VHS' },
  { id: 'light-leak', label: 'Light Leak' },
  { id: 'bokeh', label: 'Bokeh Halus' },
  { id: 'rain', label: 'Rintik Hujan' },
  { id: 'stars', label: 'Bintang Kerlip' },
  { id: 'pulse-vignette', label: 'Vignette Beat' },
];
