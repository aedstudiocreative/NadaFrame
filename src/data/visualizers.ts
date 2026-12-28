import { VisualizerPreset } from '../types/studio';

/**
 * Katalog 300 Visualizer Modern, Unik, Retro & Kekinian
 * Terbagi dalam 10 kategori: Kekinian & Y2K, Retro & Analog, Spektrum, Orbital,
 * Gelombang, Partikel, Pemutar, Geometris, Sosmed, dan Abstrak.
 */
const BASE_VISUALIZERS: VisualizerPreset[] = [
  // ===================== 1. SPEKTRUM & BATANG (18) =====================
  { id: 'sp-01', name: 'Batang Bulat Halus', category: 'spectrum', archetype: 'bars-rounded', tag: 'Populer', defaultPrimary: '#D97706', defaultSecondary: '#FDE68A', defaultPosY: 0.78, defaultScale: 1, barCount: 36, variant: 1 },
  { id: 'sp-02', name: 'Puncak Melayang', category: 'spectrum', archetype: 'bars-peak', tag: 'Studio', defaultPrimary: '#FFFFFF', defaultSecondary: '#F59E0B', defaultPosY: 0.76, defaultScale: 1, barCount: 32, variant: 1 },
  { id: 'sp-03', name: 'Cermin Tengah', category: 'spectrum', archetype: 'bars-mirror', tag: 'Reels', defaultPrimary: '#38BDF8', defaultSecondary: '#818CF8', defaultPosY: 0.55, defaultScale: 1, barCount: 44, variant: 1 },
  { id: 'sp-04', name: 'LED Segmen Klasik', category: 'spectrum', archetype: 'bars-led', tag: 'Retro', defaultPrimary: '#34D399', defaultSecondary: '#FDE047', defaultPosY: 0.78, defaultScale: 1, barCount: 24, variant: 1 },
  { id: 'sp-05', name: 'Balok Bertumpuk', category: 'spectrum', archetype: 'bars-stacked', tag: 'Modern', defaultPrimary: '#FB7185', defaultSecondary: '#FDE047', defaultPosY: 0.78, defaultScale: 1, barCount: 20, variant: 1 },
  { id: 'sp-06', name: 'Jarum Frekuensi', category: 'spectrum', archetype: 'bars-needles', tag: 'Minimal', defaultPrimary: '#FFFFFF', defaultSecondary: '#A1A1AA', defaultPosY: 0.75, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'sp-07', name: 'Cakrawala Terbalik', category: 'spectrum', archetype: 'bars-inverted', tag: 'Unik', defaultPrimary: '#F5C451', defaultSecondary: '#FB923C', defaultPosY: 0.24, defaultScale: 1, barCount: 40, variant: 1 },
  { id: 'sp-08', name: 'Garis Miring Dinamis', category: 'spectrum', archetype: 'bars-diagonal', tag: 'Edgy', defaultPrimary: '#FF5A36', defaultSecondary: '#FB7185', defaultPosY: 0.56, defaultScale: 1, barCount: 30, variant: 1 },
  { id: 'sp-09', name: 'Pilar Isometrik', category: 'spectrum', archetype: 'bars-isometric', tag: '3D', defaultPrimary: '#38BDF8', defaultSecondary: '#2DD4BF', defaultPosY: 0.72, defaultScale: 1, barCount: 22, variant: 1 },
  { id: 'sp-10', name: 'Heliks Ganda', category: 'spectrum', archetype: 'bars-helix', tag: 'Futuristik', defaultPrimary: '#C084FC', defaultSecondary: '#38BDF8', defaultPosY: 0.54, defaultScale: 1, barCount: 36, variant: 1 },
  { id: 'sp-11', name: 'Equalizer Hi-Fi', category: 'spectrum', archetype: 'bars-equalizer', tag: 'Klasik', defaultPrimary: '#FDE68A', defaultSecondary: '#D97706', defaultPosY: 0.76, defaultScale: 1, barCount: 16, variant: 1 },
  { id: 'sp-12', name: 'Kaca Neon', category: 'spectrum', archetype: 'bars-glass', tag: 'Estetik', defaultPrimary: '#2DD4BF', defaultSecondary: '#818CF8', defaultPosY: 0.75, defaultScale: 1, barCount: 28, variant: 1 },
  { id: 'sp-13', name: 'Tik Mikro Minimal', category: 'spectrum', archetype: 'bars-micro', tag: 'Estetik', defaultPrimary: '#F4F4F5', defaultSecondary: '#71717A', defaultPosY: 0.82, defaultScale: 1, barCount: 72, variant: 1 },
  { id: 'sp-14', name: 'Kaskade Kapsul', category: 'spectrum', archetype: 'bars-cascade', tag: 'Kekinian', defaultPrimary: '#FB7185', defaultSecondary: '#C084FC', defaultPosY: 0.56, defaultScale: 1, barCount: 30, variant: 1 },
  { id: 'sp-15', name: 'Siluet Gedung Kota', category: 'spectrum', archetype: 'bars-skyline', tag: 'Lo-Fi', defaultPrimary: '#F59E0B', defaultSecondary: '#B45309', defaultPosY: 0.82, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'sp-16', name: 'Pita Spektrum Halus', category: 'spectrum', archetype: 'bars-ribbon', tag: 'Halus', defaultPrimary: '#38BDF8', defaultSecondary: '#F472B6', defaultPosY: 0.72, defaultScale: 1, barCount: 40, variant: 1 },
  { id: 'sp-17', name: 'Piramida Bass', category: 'spectrum', archetype: 'bars-pyramid', tag: 'Tegas', defaultPrimary: '#F5C451', defaultSecondary: '#EF4444', defaultPosY: 0.6, defaultScale: 1, barCount: 35, variant: 1 },
  { id: 'sp-18', name: 'Menara Sub-Bass', category: 'spectrum', archetype: 'bars-subbass', tag: 'Bass', defaultPrimary: '#EF4444', defaultSecondary: '#FB923C', defaultPosY: 0.76, defaultScale: 1, barCount: 12, variant: 1 },

  // ===================== 2. LINGKARAN & ORBITAL (18) =====================
  { id: 'rd-01', name: 'Cincin Halo', category: 'radial', archetype: 'radial-halo', tag: 'Ikonik', defaultPrimary: '#F59E0B', defaultSecondary: '#FEF3C7', defaultPosY: 0.48, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'rd-02', name: 'Sinar Matahari', category: 'radial', archetype: 'radial-sunburst', tag: 'Enerjik', defaultPrimary: '#F5C451', defaultSecondary: '#FB923C', defaultPosY: 0.48, defaultScale: 1, barCount: 72, variant: 1 },
  { id: 'rd-03', name: 'Piringan Vinyl', category: 'radial', archetype: 'radial-vinyl', tag: 'Lo-Fi', defaultPrimary: '#FDE68A', defaultSecondary: '#D97706', defaultPosY: 0.46, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'rd-04', name: 'Radar Sapuan', category: 'radial', archetype: 'radial-radar', tag: 'Tekno', defaultPrimary: '#34D399', defaultSecondary: '#2DD4BF', defaultPosY: 0.48, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'rd-05', name: 'Pulsa Konsentris', category: 'radial', archetype: 'radial-pulse', tag: 'Tenang', defaultPrimary: '#FFFFFF', defaultSecondary: '#38BDF8', defaultPosY: 0.48, defaultScale: 1, barCount: 32, variant: 1 },
  { id: 'rd-06', name: 'Titik Orbital', category: 'radial', archetype: 'radial-orbital', tag: 'Minimal', defaultPrimary: '#38BDF8', defaultSecondary: '#E4E4E7', defaultPosY: 0.48, defaultScale: 1, barCount: 40, variant: 1 },
  { id: 'rd-07', name: 'Busur Gerhana', category: 'radial', archetype: 'radial-eclipse', tag: 'Sinema', defaultPrimary: '#FB923C', defaultSecondary: '#FDE68A', defaultPosY: 0.48, defaultScale: 1, barCount: 56, variant: 1 },
  { id: 'rd-08', name: 'Mandala Mekar', category: 'radial', archetype: 'radial-mandala', tag: 'Artistik', defaultPrimary: '#F472B6', defaultSecondary: '#C084FC', defaultPosY: 0.48, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'rd-09', name: 'Dial Kompas', category: 'radial', archetype: 'radial-compass', tag: 'Presisi', defaultPrimary: '#F4F4F5', defaultSecondary: '#F5C451', defaultPosY: 0.48, defaultScale: 1, barCount: 60, variant: 1 },
  { id: 'rd-10', name: 'Cincin Ganda Kontra', category: 'radial', archetype: 'radial-dual', tag: 'Modern', defaultPrimary: '#2DD4BF', defaultSecondary: '#FB7185', defaultPosY: 0.48, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'rd-11', name: 'Pusaran Portal', category: 'radial', archetype: 'radial-vortex', tag: 'Hipnotik', defaultPrimary: '#818CF8', defaultSecondary: '#38BDF8', defaultPosY: 0.48, defaultScale: 1, barCount: 44, variant: 1 },
  { id: 'rd-12', name: 'Bunga Suara', category: 'radial', archetype: 'radial-flower', tag: 'Estetik', defaultPrimary: '#FB7185', defaultSecondary: '#FDE68A', defaultPosY: 0.48, defaultScale: 1, barCount: 40, variant: 1 },
  { id: 'rd-13', name: 'Iris Lensa', category: 'radial', archetype: 'radial-iris', tag: 'Fotografi', defaultPrimary: '#E4E4E7', defaultSecondary: '#D97706', defaultPosY: 0.48, defaultScale: 1, barCount: 24, variant: 1 },
  { id: 'rd-14', name: 'Cincin Harmonik', category: 'radial', archetype: 'radial-harmonic', tag: 'Halus', defaultPrimary: '#38BDF8', defaultSecondary: '#A7F3D0', defaultPosY: 0.48, defaultScale: 1, barCount: 80, variant: 1 },
  { id: 'rd-15', name: 'Lengan Galaksi', category: 'radial', archetype: 'radial-galaxy', tag: 'Kosmik', defaultPrimary: '#C084FC', defaultSecondary: '#FDE047', defaultPosY: 0.48, defaultScale: 1, barCount: 54, variant: 1 },
  { id: 'rd-16', name: 'Jam Sonik', category: 'radial', archetype: 'radial-clock', tag: 'Unik', defaultPrimary: '#F5C451', defaultSecondary: '#FFFFFF', defaultPosY: 0.48, defaultScale: 1, barCount: 60, variant: 1 },
  { id: 'rd-17', name: 'Korona Aura', category: 'radial', archetype: 'radial-corona', tag: 'Dramatis', defaultPrimary: '#FF5A36', defaultSecondary: '#EF4444', defaultPosY: 0.48, defaultScale: 1, barCount: 72, variant: 1 },
  { id: 'rd-18', name: 'Gema Bulan Sabit', category: 'radial', archetype: 'radial-crescent', tag: 'Mimpi', defaultPrimary: '#FDE68A', defaultSecondary: '#818CF8', defaultPosY: 0.46, defaultScale: 1, barCount: 40, variant: 1 },

  // ===================== 3. GELOMBANG & PITA (15) =====================
  { id: 'wv-01', name: 'Osiloskop Sutra', category: 'wave', archetype: 'wave-silk', tag: 'Populer', defaultPrimary: '#FFFFFF', defaultSecondary: '#F59E0B', defaultPosY: 0.56, defaultScale: 1, barCount: 96, variant: 1 },
  { id: 'wv-02', name: 'Gelombang Tiga Lapis', category: 'wave', archetype: 'wave-triple', tag: 'Modern', defaultPrimary: '#38BDF8', defaultSecondary: '#FB7185', defaultPosY: 0.62, defaultScale: 1, barCount: 80, variant: 1 },
  { id: 'wv-03', name: 'Bukit Bertingkat', category: 'wave', archetype: 'wave-hills', tag: 'Lo-Fi', defaultPrimary: '#F59E0B', defaultSecondary: '#B45309', defaultPosY: 0.78, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'wv-04', name: 'Untai DNA Audio', category: 'wave', archetype: 'wave-dna', tag: 'Sains', defaultPrimary: '#2DD4BF', defaultSecondary: '#38BDF8', defaultPosY: 0.52, defaultScale: 1, barCount: 44, variant: 1 },
  { id: 'wv-05', name: 'Pita Mengalir', category: 'wave', archetype: 'wave-ribbon', tag: 'Halus', defaultPrimary: '#C084FC', defaultSecondary: '#F472B6', defaultPosY: 0.56, defaultScale: 1, barCount: 72, variant: 1 },
  { id: 'wv-06', name: 'Busur Listrik', category: 'wave', archetype: 'wave-electric', tag: 'Intens', defaultPrimary: '#38BDF8', defaultSecondary: '#FFFFFF', defaultPosY: 0.52, defaultScale: 1, barCount: 60, variant: 1 },
  { id: 'wv-07', name: 'Medan Cakrawala', category: 'wave', archetype: 'wave-horizon', tag: 'Synth', defaultPrimary: '#FB7185', defaultSecondary: '#FDE047', defaultPosY: 0.72, defaultScale: 1, barCount: 48, variant: 1 },
  { id: 'wv-08', name: 'Sinus Cair', category: 'wave', archetype: 'wave-liquid', tag: 'Estetik', defaultPrimary: '#34D399', defaultSecondary: '#38BDF8', defaultPosY: 0.68, defaultScale: 1, barCount: 72, variant: 1 },
  { id: 'wv-09', name: 'Seismograf Detak', category: 'wave', archetype: 'wave-seismo', tag: 'Teknis', defaultPrimary: '#F5C451', defaultSecondary: '#FF5A36', defaultPosY: 0.54, defaultScale: 1, barCount: 84, variant: 1 },
  { id: 'wv-10', name: 'Gelombang Cermin', category: 'wave', archetype: 'wave-mirror', tag: 'Reels', defaultPrimary: '#FFFFFF', defaultSecondary: '#38BDF8', defaultPosY: 0.54, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'wv-11', name: 'Lembar Aurora', category: 'wave', archetype: 'wave-aurora', tag: 'Mimpi', defaultPrimary: '#2DD4BF', defaultSecondary: '#C084FC', defaultPosY: 0.45, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'wv-12', name: 'Senar Frekuensi', category: 'wave', archetype: 'wave-string', tag: 'Akustik', defaultPrimary: '#FDE68A', defaultSecondary: '#FFFFFF', defaultPosY: 0.55, defaultScale: 1, barCount: 64, variant: 1 },
  { id: 'wv-13', name: 'Jaring Harmonik', category: 'wave', archetype: 'wave-mesh', tag: '3D', defaultPrimary: '#818CF8', defaultSecondary: '#2DD4BF', defaultPosY: 0.64, defaultScale: 1, barCount: 40, variant: 1 },
  { id: 'wv-14', name: 'Pulsa EKG', category: 'wave', archetype: 'wave-ekg', tag: 'Dramatis', defaultPrimary: '#EF4444', defaultSecondary: '#FFFFFF', defaultPosY: 0.54, defaultScale: 1, barCount: 80, variant: 1 },
  { id: 'wv-15', name: 'Jejak Gema', category: 'wave', archetype: 'wave-echo', tag: 'Retro', defaultPrimary: '#FB923C', defaultSecondary: '#FB7185', defaultPosY: 0.54, defaultScale: 1, barCount: 60, variant: 1 },

  // ===================== 4. PARTIKEL & KOSMIK (15) =====================
  { id: 'pt-01', name: 'Lompatan Bintang', category: 'particle', archetype: 'part-starfield', tag: 'Kosmik', defaultPrimary: '#FFFFFF', defaultSecondary: '#38BDF8', defaultPosY: 0.5, defaultScale: 1, barCount: 64 },
  { id: 'pt-02', name: 'Kunang-Kunang', category: 'particle', archetype: 'part-firefly', tag: 'Lo-Fi', defaultPrimary: '#FDE047', defaultSecondary: '#FB923C', defaultPosY: 0.5, defaultScale: 1, barCount: 42 },
  { id: 'pt-03', name: 'Konfeti Irama', category: 'particle', archetype: 'part-confetti', tag: 'Pesta', defaultPrimary: '#FB7185', defaultSecondary: '#38BDF8', defaultPosY: 0.5, defaultScale: 1, barCount: 48 },
  { id: 'pt-04', name: 'Gelembung Naik', category: 'particle', archetype: 'part-bubbles', tag: 'Santai', defaultPrimary: '#A7F3D0', defaultSecondary: '#38BDF8', defaultPosY: 0.55, defaultScale: 1, barCount: 30 },
  { id: 'pt-05', name: 'Salju Bass', category: 'particle', archetype: 'part-snow', tag: 'Musim', defaultPrimary: '#FFFFFF', defaultSecondary: '#CBD5E1', defaultPosY: 0.5, defaultScale: 1, barCount: 56 },
  { id: 'pt-06', name: 'Air Mancur Percik', category: 'particle', archetype: 'part-fountain', tag: 'Enerjik', defaultPrimary: '#F59E0B', defaultSecondary: '#FDE047', defaultPosY: 0.8, defaultScale: 1, barCount: 48 },
  { id: 'pt-07', name: 'Rasi Bintang', category: 'particle', archetype: 'part-constellation', tag: 'Estetik', defaultPrimary: '#E4E4E7', defaultSecondary: '#818CF8', defaultPosY: 0.5, defaultScale: 1, barCount: 34 },
  { id: 'pt-08', name: 'Hujan Meteor', category: 'particle', archetype: 'part-meteor', tag: 'Epik', defaultPrimary: '#FDE68A', defaultSecondary: '#D97706', defaultPosY: 0.45, defaultScale: 1, barCount: 28 },
  { id: 'pt-09', name: 'Bara Melayang', category: 'particle', archetype: 'part-ember', tag: 'Hangat', defaultPrimary: '#FB923C', defaultSecondary: '#EF4444', defaultPosY: 0.65, defaultScale: 1, barCount: 48 },
  { id: 'pt-10', name: 'Bola Plasma', category: 'particle', archetype: 'part-plasma', tag: 'Modern', defaultPrimary: '#C084FC', defaultSecondary: '#38BDF8', defaultPosY: 0.5, defaultScale: 1, barCount: 20 },
  { id: 'pt-11', name: 'Hujan Digital', category: 'particle', archetype: 'part-matrix', tag: 'Cyber', defaultPrimary: '#34D399', defaultSecondary: '#2DD4BF', defaultPosY: 0.5, defaultScale: 1, barCount: 40 },
  { id: 'pt-12', name: 'Bokeh Berdenyut', category: 'particle', archetype: 'part-bokeh', tag: 'Sinema', defaultPrimary: '#FDE68A', defaultSecondary: '#FB7185', defaultPosY: 0.5, defaultScale: 1, barCount: 22 },
  { id: 'pt-13', name: 'Kawanan Gravitasi', category: 'particle', archetype: 'part-swarm', tag: 'Unik', defaultPrimary: '#38BDF8', defaultSecondary: '#F472B6', defaultPosY: 0.5, defaultScale: 1, barCount: 46 },
  { id: 'pt-14', name: 'Riak Tetesan', category: 'particle', archetype: 'part-ripples', tag: 'Tenang', defaultPrimary: '#FFFFFF', defaultSecondary: '#2DD4BF', defaultPosY: 0.55, defaultScale: 1, barCount: 18 },
  { id: 'pt-15', name: 'Ledakan Supernova', category: 'particle', archetype: 'part-supernova', tag: 'Bass', defaultPrimary: '#F5C451', defaultSecondary: '#FF5A36', defaultPosY: 0.48, defaultScale: 1, barCount: 64 },

  // ===================== 5. TIPOGRAFI & PEMUTAR (14) =====================
  { id: 'pl-01', name: 'Kartu Vinyl Klasik', category: 'player', archetype: 'player-vinyl-card', tag: 'Favorit', defaultPrimary: '#F5C451', defaultSecondary: '#FFFFFF', defaultPosY: 0.72, defaultScale: 1, barCount: 28 },
  { id: 'pl-02', name: 'Sedang Diputar', category: 'player', archetype: 'player-minimal', tag: 'Minimal', defaultPrimary: '#FFFFFF', defaultSecondary: '#F59E0B', defaultPosY: 0.78, defaultScale: 1, barCount: 32 },
  { id: 'pl-03', name: 'Kaset Pita Retro', category: 'player', archetype: 'player-cassette', tag: 'Retro', defaultPrimary: '#FB923C', defaultSecondary: '#FDE68A', defaultPosY: 0.52, defaultScale: 1, barCount: 24 },
  { id: 'pl-04', name: 'Pemutar Kaca Blur', category: 'player', archetype: 'player-glass', tag: 'Kekinian', defaultPrimary: '#FFFFFF', defaultSecondary: '#38BDF8', defaultPosY: 0.76, defaultScale: 1, barCount: 24 },
  { id: 'pl-05', name: 'Bar Streaming', category: 'player', archetype: 'player-spotify', tag: 'Populer', defaultPrimary: '#34D399', defaultSecondary: '#FFFFFF', defaultPosY: 0.8, defaultScale: 1, barCount: 28 },
  { id: 'pl-06', name: 'Bingkai Stiker Story', category: 'player', archetype: 'player-story', tag: 'IG Story', defaultPrimary: '#F59E0B', defaultSecondary: '#FFFFFF', defaultPosY: 0.72, defaultScale: 1, barCount: 20 },
  { id: 'pl-07', name: 'Majalah Editorial', category: 'player', archetype: 'player-editorial', tag: 'Editorial', defaultPrimary: '#F4F4F5', defaultSecondary: '#F5C451', defaultPosY: 0.74, defaultScale: 1, barCount: 32 },
  { id: 'pl-08', name: 'Kartu Polaroid Musik', category: 'player', archetype: 'player-polaroid', tag: 'Estetik', defaultPrimary: '#FFFFFF', defaultSecondary: '#D97706', defaultPosY: 0.5, defaultScale: 1, barCount: 24 },
  { id: 'pl-09', name: 'Kotak Lirik Wave', category: 'player', archetype: 'player-lyricbox', tag: 'Reels', defaultPrimary: '#FDE68A', defaultSecondary: '#FFFFFF', defaultPosY: 0.74, defaultScale: 1, barCount: 30 },
  { id: 'pl-10', name: 'Lencana Podcast', category: 'player', archetype: 'player-podcast', tag: 'Podcast', defaultPrimary: '#38BDF8', defaultSecondary: '#FFFFFF', defaultPosY: 0.76, defaultScale: 1, barCount: 36 },
  { id: 'pl-11', name: 'Boombox Jalanan', category: 'player', archetype: 'player-boombox', tag: '90an', defaultPrimary: '#D97706', defaultSecondary: '#E4E4E7', defaultPosY: 0.54, defaultScale: 1, barCount: 16 },
  { id: 'pl-12', name: 'Kode Waktu Kamera', category: 'player', archetype: 'player-timecode', tag: 'Sinema', defaultPrimary: '#FFFFFF', defaultSecondary: '#EF4444', defaultPosY: 0.84, defaultScale: 1, barCount: 28 },
  { id: 'pl-13', name: 'Poster Brutalis', category: 'player', archetype: 'player-brutalist', tag: 'Berani', defaultPrimary: '#F5C451', defaultSecondary: '#18181B', defaultPosY: 0.52, defaultScale: 1, barCount: 20 },
  { id: 'pl-14', name: 'Poster Kinetik', category: 'player', archetype: 'player-poster', tag: 'Modern', defaultPrimary: '#F59E0B', defaultSecondary: '#F4F4F5', defaultPosY: 0.5, defaultScale: 1, barCount: 24 },

  // ===================== 6. GEOMETRIS & FUTURISTIK (15) =====================
  { id: 'ge-01', name: 'Heksagon Siber', category: 'geometric', archetype: 'geo-hexagon', tag: 'Cyber', defaultPrimary: '#38BDF8', defaultSecondary: '#2DD4BF', defaultPosY: 0.48, defaultScale: 1, barCount: 36 },
  { id: 'ge-02', name: 'Prisma Segitiga', category: 'geometric', archetype: 'geo-prism', tag: 'Ikonik', defaultPrimary: '#FFFFFF', defaultSecondary: '#F472B6', defaultPosY: 0.48, defaultScale: 1, barCount: 30 },
  { id: 'ge-03', name: 'Grid Sakral', category: 'geometric', archetype: 'geo-sacred', tag: 'Artistik', defaultPrimary: '#F5C451', defaultSecondary: '#FFFFFF', defaultPosY: 0.48, defaultScale: 1, barCount: 36 },
  { id: 'ge-04', name: 'Terowongan Zoom', category: 'geometric', archetype: 'geo-tunnel', tag: 'EDM', defaultPrimary: '#F59E0B', defaultSecondary: '#818CF8', defaultPosY: 0.48, defaultScale: 1, barCount: 16 },
  { id: 'ge-05', name: 'Poligon Morfosis', category: 'geometric', archetype: 'geo-polygon', tag: 'Unik', defaultPrimary: '#2DD4BF', defaultSecondary: '#FDE047', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },
  { id: 'ge-06', name: 'Denyut Berlian', category: 'geometric', archetype: 'geo-diamond', tag: 'Elegan', defaultPrimary: '#E4E4E7', defaultSecondary: '#F5C451', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },
  { id: 'ge-07', name: 'Irisan Glitch', category: 'geometric', archetype: 'geo-glitch', tag: 'Edgy', defaultPrimary: '#FB7185', defaultSecondary: '#38BDF8', defaultPosY: 0.5, defaultScale: 1, barCount: 20 },
  { id: 'ge-08', name: 'Bola Kawat 3D', category: 'geometric', archetype: 'geo-sphere', tag: '3D', defaultPrimary: '#38BDF8', defaultSecondary: '#C084FC', defaultPosY: 0.48, defaultScale: 1, barCount: 28 },
  { id: 'ge-09', name: 'Kaleidoskop', category: 'geometric', archetype: 'geo-kaleido', tag: 'Hipnotik', defaultPrimary: '#F472B6', defaultSecondary: '#FDE047', defaultPosY: 0.48, defaultScale: 1, barCount: 32 },
  { id: 'ge-10', name: 'Gelombang Kubus', category: 'geometric', archetype: 'geo-cubes', tag: 'Modern', defaultPrimary: '#F59E0B', defaultSecondary: '#FDE68A', defaultPosY: 0.6, defaultScale: 1, barCount: 18 },
  { id: 'ge-11', name: 'Cincin Labirin', category: 'geometric', archetype: 'geo-labyrinth', tag: 'Tekno', defaultPrimary: '#34D399', defaultSecondary: '#FFFFFF', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },
  { id: 'ge-12', name: 'Ping Sonar', category: 'geometric', archetype: 'geo-sonar', tag: 'Minimal', defaultPrimary: '#2DD4BF', defaultSecondary: '#34D399', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },
  { id: 'ge-13', name: 'Bintang Vektor', category: 'geometric', archetype: 'geo-star', tag: 'Pop', defaultPrimary: '#FDE047', defaultSecondary: '#D97706', defaultPosY: 0.48, defaultScale: 1, barCount: 32 },
  { id: 'ge-14', name: 'Aliran Chevron', category: 'geometric', archetype: 'geo-chevron', tag: 'Dinamis', defaultPrimary: '#38BDF8', defaultSecondary: '#FFFFFF', defaultPosY: 0.56, defaultScale: 1, barCount: 14 },
  { id: 'ge-15', name: 'Cahaya Tesseract', category: 'geometric', archetype: 'geo-tesseract', tag: 'Futuristik', defaultPrimary: '#C084FC', defaultSecondary: '#38BDF8', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },

  // ===================== 7. KHAS SOSIAL MEDIA (13) =====================
  { id: 'sc-01', name: 'Bingkai Pulse TikTok', category: 'social', archetype: 'soc-tiktok', tag: 'TikTok', defaultPrimary: '#2DD4BF', defaultSecondary: '#FB7185', defaultPosY: 0.5, defaultScale: 1, barCount: 36 },
  { id: 'sc-02', name: 'Cahaya Tepi Reels', category: 'social', archetype: 'soc-reels', tag: 'Reels', defaultPrimary: '#F59E0B', defaultSecondary: '#FDE047', defaultPosY: 0.5, defaultScale: 1, barCount: 40 },
  { id: 'sc-03', name: 'Border EQ Story', category: 'social', archetype: 'soc-border', tag: 'Story', defaultPrimary: '#FFFFFF', defaultSecondary: '#38BDF8', defaultPosY: 0.5, defaultScale: 1, barCount: 48 },
  { id: 'sc-04', name: 'Siku Sudut Minimal', category: 'social', archetype: 'soc-corners', tag: 'Clean', defaultPrimary: '#F4F4F5', defaultSecondary: '#F59E0B', defaultPosY: 0.5, defaultScale: 1, barCount: 24 },
  { id: 'sc-05', name: 'Letterbox Sinema', category: 'social', archetype: 'soc-letterbox', tag: 'Film', defaultPrimary: '#FFFFFF', defaultSecondary: '#F5C451', defaultPosY: 0.5, defaultScale: 1, barCount: 32 },
  { id: 'sc-06', name: 'Kilat Vignette Beat', category: 'social', archetype: 'soc-beatvignette', tag: 'Bass', defaultPrimary: '#D97706', defaultSecondary: '#000000', defaultPosY: 0.5, defaultScale: 1, barCount: 24 },
  { id: 'sc-07', name: 'Pita Bawah Ticker', category: 'social', archetype: 'soc-ticker', tag: 'Info', defaultPrimary: '#F5C451', defaultSecondary: '#FFFFFF', defaultPosY: 0.88, defaultScale: 1, barCount: 32 },
  { id: 'sc-08', name: 'Stereo Sisi Kiri-Kanan', category: 'social', archetype: 'soc-split', tag: 'Unik', defaultPrimary: '#38BDF8', defaultSecondary: '#F472B6', defaultPosY: 0.5, defaultScale: 1, barCount: 28 },
  { id: 'sc-09', name: 'Bar Atas & Bawah', category: 'social', archetype: 'soc-topbottom', tag: 'Simetris', defaultPrimary: '#FFFFFF', defaultSecondary: '#F59E0B', defaultPosY: 0.5, defaultScale: 1, barCount: 36 },
  { id: 'sc-10', name: 'Detak Hati Melayang', category: 'social', archetype: 'soc-heart', tag: 'Romantis', defaultPrimary: '#FB7185', defaultSecondary: '#FDE68A', defaultPosY: 0.48, defaultScale: 1, barCount: 24 },
  { id: 'sc-11', name: 'Jendela Bidik Kamera', category: 'social', archetype: 'soc-viewfinder', tag: 'Vlog', defaultPrimary: '#FFFFFF', defaultSecondary: '#EF4444', defaultPosY: 0.5, defaultScale: 1, barCount: 24 },
  { id: 'sc-12', name: 'Bingkai Beat Zoom', category: 'social', archetype: 'soc-beatzoom', tag: 'Hype', defaultPrimary: '#FDE047', defaultSecondary: '#D97706', defaultPosY: 0.5, defaultScale: 1, barCount: 32 },
  { id: 'sc-13', name: 'Ganda Neon Frame', category: 'social', archetype: 'soc-dualframe', tag: 'Estetik', defaultPrimary: '#2DD4BF', defaultSecondary: '#C084FC', defaultPosY: 0.5, defaultScale: 1, barCount: 32 },

  // ===================== 8. KINETIK & ABSTRAK (12) =====================
  { id: 'ab-01', name: 'Gumpalan Cair', category: 'abstract', archetype: 'abs-blob', tag: 'Organik', defaultPrimary: '#F59E0B', defaultSecondary: '#C084FC', defaultPosY: 0.48, defaultScale: 1, barCount: 48 },
  { id: 'ab-02', name: 'Percikan Tinta', category: 'abstract', archetype: 'abs-ink', tag: 'Seni', defaultPrimary: '#F4F4F5', defaultSecondary: '#D97706', defaultPosY: 0.5, defaultScale: 1, barCount: 36 },
  { id: 'ab-03', name: 'Api Suara', category: 'abstract', archetype: 'abs-flame', tag: 'Panas', defaultPrimary: '#D97706', defaultSecondary: '#FDE047', defaultPosY: 0.72, defaultScale: 1, barCount: 40 },
  { id: 'ab-04', name: 'Petir Frekuensi', category: 'abstract', archetype: 'abs-lightning', tag: 'Intens', defaultPrimary: '#38BDF8', defaultSecondary: '#FFFFFF', defaultPosY: 0.48, defaultScale: 1, barCount: 32 },
  { id: 'ab-05', name: 'Sulur Asap', category: 'abstract', archetype: 'abs-smoke', tag: 'Moody', defaultPrimary: '#E4E4E7', defaultSecondary: '#818CF8', defaultPosY: 0.62, defaultScale: 1, barCount: 28 },
  { id: 'ab-06', name: 'Cincin Gradien Aurora', category: 'abstract', archetype: 'abs-aurora', tag: 'Populer', defaultPrimary: '#2DD4BF', defaultSecondary: '#F472B6', defaultPosY: 0.48, defaultScale: 1, barCount: 64 },
  { id: 'ab-07', name: 'Lampu Lava', category: 'abstract', archetype: 'abs-lava', tag: 'Retro', defaultPrimary: '#FB923C', defaultSecondary: '#FB7185', defaultPosY: 0.5, defaultScale: 1, barCount: 16 },
  { id: 'ab-08', name: 'Duri Ferrofluid', category: 'abstract', archetype: 'abs-ferro', tag: 'Futuristik', defaultPrimary: '#E4E4E7', defaultSecondary: '#38BDF8', defaultPosY: 0.48, defaultScale: 1, barCount: 64 },
  { id: 'ab-09', name: 'Refraksi Prisma', category: 'abstract', archetype: 'abs-refract', tag: 'Modern', defaultPrimary: '#38BDF8', defaultSecondary: '#FDE047', defaultPosY: 0.48, defaultScale: 1, barCount: 36 },
  { id: 'ab-10', name: 'Pasir Akustik', category: 'abstract', archetype: 'abs-sand', tag: 'Unik', defaultPrimary: '#FDE68A', defaultSecondary: '#F4F4F5', defaultPosY: 0.5, defaultScale: 1, barCount: 60 },
  { id: 'ab-11', name: 'Pita Ruang 3D', category: 'abstract', archetype: 'abs-ribbon3d', tag: 'Halus', defaultPrimary: '#C084FC', defaultSecondary: '#2DD4BF', defaultPosY: 0.52, defaultScale: 1, barCount: 48 },
  { id: 'ab-12', name: 'Medan Energi', category: 'abstract', archetype: 'abs-energy', tag: 'Epik', defaultPrimary: '#38BDF8', defaultSecondary: '#F59E0B', defaultPosY: 0.48, defaultScale: 1, barCount: 52 },
];

// Palet warna estetik & kekinian untuk variasi unik
const COLORWAYS: [string, string, string][] = [
  ['#F59E0B', '#FEF3C7', 'Amber'],
  ['#D97706', '#FDBA74', 'Tembaga'],
  ['#EC4899', '#FDE68A', 'Mawar'],
  ['#22D3EE', '#A5F3FC', 'Arktik'],
  ['#A3E635', '#10B981', 'Limau'],
  ['#C084FC', '#F472B6', 'Lila'],
  ['#F43F5E', '#FB923C', 'Senja'],
  ['#FFFFFF', '#A1A1AA', 'Perak'],
  ['#FBBF24', '#F87171', 'Koral'],
  ['#2DD4BF', '#818CF8', 'Aurora'],
  ['#E7E5E4', '#D97706', 'Krem'],
  ['#38BDF8', '#E0F2FE', 'Langit'],
  ['#86EFAC', '#FDE047', 'Matcha'],
  ['#FB7185', '#FDA4AF', 'Sakura'],
  ['#F5C451', '#78350F', 'Emas'],
];

function buildPack(
  prefix: string,
  category: VisualizerPreset['category'],
  archetypes: VisualizerPreset['archetype'][],
  names: string[],
  tags: string[],
  defaultPosY: number,
  barBase: number,
  startColorIdx = 0
): VisualizerPreset[] {
  return names.map((name, i) => {
    const [primary, secondary] = COLORWAYS[(i + startColorIdx) % COLORWAYS.length];
    return {
      id: `${prefix}-${String(i + 1).padStart(2, '0')}`,
      name,
      category,
      archetype: archetypes[i % archetypes.length],
      tag: tags[i % tags.length],
      defaultPrimary: primary,
      defaultSecondary: secondary,
      defaultPosY,
      defaultScale: 0.94 + (i % 3) * 0.08,
      barCount: barBase + (i % 4) * 8,
      variant: (i % 4) + 1,
    };
  });
}

// ===================== 9. KEKINIAN & Y2K (30 BARU!) =====================
const TRENDY_PACK = buildPack(
  'tr',
  'trendy',
  ['tr-y2k', 'tr-island', 'tr-dotmatrix', 'tr-liquidmetal', 'tr-glassbar', 'tr-neontube', 'tr-vinylslice', 'tr-beatring'],
  [
    'Cincin Y2K Krom', 'Kapsul Dynamic Island', 'Matriks LED Pop', 'Cincin Logam Cair',
    'Dek Kaca Estetik', 'Lengkung Neon Arktik', 'Piringan Vinyl Separuh', 'Orbit Titik Minimal',
    'Bintang Krom Perak', 'Pil Lagu Tengah', 'Dot Matriks Amber', 'Halo Merkuri Halus',
    'Bar Kaca Aurora', 'Gapura Neon Senja', 'Vinyl Split Kopi', 'Cincin Editorial Emas',
    'Orbit Y2K Sakura', 'Island Mini Malam', 'Grid Titik Cyber', 'Cincin Krom Berkilau',
    'Kaca Frosted Limau', 'Busur Neon Ungu', 'Split Vinyl Pastel', 'Ring Tipis Monokrom',
    'Starburst Y2K Emas', 'Kapsul Musik Bersih', 'Titik Matriks Matcha', 'Liquid Halo Biru',
    'Bar Transparan Modern', 'Cincin Kinetik Fokus',
  ],
  ['Y2K', 'Viral', 'Kekinian', 'Estetik', 'Reels', 'TikTok'],
  0.52,
  24,
  0
);

// ===================== 10. RETRO & ANALOG (30 BARU!) =====================
const RETRO_PACK = buildPack(
  'rt',
  'retro',
  ['ret-vu', 'ret-crt', 'ret-reel', 'ret-synthsun', 'ret-vaporgrid', 'ret-radio', 'ret-cassettebar', 'ret-oscillo'],
  [
    'Meter VU Hangat', 'Osiloskop CRT Hijau', 'Gulungan Pita Reel', 'Mentari Synthwave',
    'Grid Vaporwave Senja', 'Tuner Radio FM', 'Meter Kaset Amber', 'Lissajous Klasik',
    'Dial VU Studio Gelap', 'Layar CRT Amber', 'Tape Deck Tembaga', 'Surya 80an Neon',
    'Cakrawala Grid Retro', 'Skala Radio Klasik', 'LED Deck 90an', 'Loop Harmonik Emas',
    'Jarum VU Krem', 'Scope Fosfor Biru', 'Spool Analog Perak', 'Sunset Iris Mawar',
    'Lantai Grid Cyber', 'Jarum Frekuensi Hangat', 'Stereo Bar Vintage', 'Fase Osiloskop Lila',
    'VU Klasik Kopi', 'Monitor CRT Minimal', 'Pita Reel Emas', 'Mentari Terbelah Ungu',
    'Jalanan Vaporwave', 'Dial FM Nostalgia',
  ],
  ['Analog', 'Retro', '80an', '90an', 'Lo-Fi', 'Vinyl'],
  0.54,
  20,
  1
);

// ===================== TAMBAHAN MODERN DI 8 KATEGORI (+120!) =====================
const EXTRA_SPECTRUM = buildPack(
  'spx',
  'spectrum',
  ['bars-rounded', 'bars-peak', 'bars-mirror', 'bars-led', 'bars-stacked', 'bars-needles', 'bars-glass', 'bars-cascade', 'bars-skyline', 'bars-pyramid', 'bars-subbass'],
  [
    'Kapsul Amber Halus', 'Puncak Emas Studio', 'Cermin Arktik Tipis', 'LED Matrix Hangat',
    'Tumpukan Pastel Pop', 'Jarum Perak Presisi', 'Kaca Senja Lembut', 'Kaskade Lila Modern',
    'Skyline Kota Malam', 'Piramida Kopi Emas', 'Sub-Bass Guncang', 'Spektrum Matcha Clean',
    'Peak Cap Koral', 'Cermin Monokrom Tajam', 'Equalizer Club Neon', 'Balok Sakura Minimal',
    'Jarum Akustik Halus', 'Glass Deck Biru', 'Kapsul Gelombang Emas', 'Kota Lo-Fi Amber',
    'Piramida Simetris', 'Bass Drop Tebal',
  ],
  ['Baru', 'Populer', 'Clean', 'Bass', 'Studio'],
  0.74,
  28,
  2
);

const EXTRA_RADIAL = buildPack(
  'rdx',
  'radial',
  ['radial-halo', 'radial-sunburst', 'radial-vinyl', 'radial-radar', 'radial-pulse', 'radial-orbital', 'radial-eclipse', 'radial-mandala', 'radial-compass', 'radial-dual', 'radial-vortex', 'radial-galaxy'],
  [
    'Halo Tembaga Hangat', 'Sinar Pagi Emas', 'Vinyl Hitam Elegan', 'Radar Siber Arktik',
    'Pulsa Tenang Krem', 'Orbital Sakura Halus', 'Gerhana Amber Dramatis', 'Mandala Senja Artistik',
    'Kompas Perak Presisi', 'Kontra Ring Neon', 'Vortex Malam Lila', 'Galaksi Emas Kosmik',
    'Halo Minimal Putih', 'Surya Meledak Koral', 'Piringan Kopi Klasik', 'Radar Hijau Limau',
    'Gelombang Ring Biru', 'Orbit Titik Matcha', 'Gerhana Biru Dalam', 'Mandala Simetris',
    'Dial Jam Vintage', 'Spiral Galaksi Biru',
  ],
  ['Estetik', 'Ikonik', 'Kosmik', 'Minimal', 'Baru'],
  0.48,
  48,
  4
);

const EXTRA_WAVE = buildPack(
  'wvx',
  'wave',
  ['wave-silk', 'wave-triple', 'wave-hills', 'wave-dna', 'wave-ribbon', 'wave-electric', 'wave-horizon', 'wave-liquid', 'wave-seismo', 'wave-mirror', 'wave-aurora', 'wave-string'],
  [
    'Sutra Amber Mengalir', 'Tiga Ombak Pastel', 'Bukit Senja Tenang', 'Untai DNA Neon',
    'Pita Lila Elegan', 'Petir Arktik Halus', 'Horizon Malam Gelap', 'Ombak Cair Matcha',
    'Seismo Emas Akurat', 'Cermin Suara Bersih', 'Aurora Borealis', 'Senar Gitar Akustik',
    'Sutra Perak Minimal', 'Gelombang Triple Kopi', 'Bukit Kabut Biru', 'DNA Tembaga Unik',
    'Pita Koral Halus',
  ],
  ['Halus', 'Akustik', 'Lo-Fi', 'Mimpi', 'Baru'],
  0.58,
  64,
  6
);

const EXTRA_PARTICLE = buildPack(
  'ptx',
  'particle',
  ['part-starfield', 'part-firefly', 'part-confetti', 'part-bubbles', 'part-snow', 'part-fountain', 'part-constellation', 'part-meteor', 'part-ember', 'part-bokeh'],
  [
    'Bintang Warp Amber', 'Kunang Malam Hangat', 'Konfeti Pastel Pop', 'Gelembung Kaca Biru',
    'Salju Halus Perak', 'Air Mancur Emas', 'Rasi Bintang Lila', 'Meteor Senja Cepat',
    'Bara Api Tembaga', 'Bokeh Sinema Kopi', 'Bintang Arktik Jauh', 'Cahaya Hutan Matcha',
    'Konfeti Pesta Neon', 'Riak Gelembung Pink', 'Bara Malam Gelap',
  ],
  ['Kosmik', 'Estetik', 'Sinema', 'Pesta', 'Baru'],
  0.5,
  36,
  8
);

const EXTRA_PLAYER = buildPack(
  'plx',
  'player',
  ['player-vinyl-card', 'player-minimal', 'player-cassette', 'player-glass', 'player-spotify', 'player-story', 'player-editorial', 'player-polaroid', 'player-lyricbox', 'player-podcast', 'player-timecode', 'player-brutalist', 'player-poster'],
  [
    'Kartu Vinyl Amber', 'Minimal Tanpa Bingkai', 'Kaset Kopi Klasik', 'Kaca Blur Pastel',
    'Streaming Bar Gelap', 'Stiker Story Emas', 'Editorial Majalah', 'Polaroid Kenangan',
    'Kotak Lirik Hangat', 'Kartu Podcast Bersih', 'Timecode Film 35mm', 'Poster Berani Koral',
    'Tipografi Kinetik', 'Vinyl Putih Minimal',
  ],
  ['Story', 'Reels', 'Editorial', 'Populer', 'Baru'],
  0.72,
  24,
  10
);

const EXTRA_GEO = buildPack(
  'gex',
  'geometric',
  ['geo-hexagon', 'geo-prism', 'geo-sacred', 'geo-tunnel', 'geo-polygon', 'geo-diamond', 'geo-glitch', 'geo-sphere', 'geo-kaleido', 'geo-cubes', 'geo-labyrinth', 'geo-star', 'geo-tesseract'],
  [
    'Heksagon Amber Tech', 'Prisma Kaca Arktik', 'Geometri Sakral Emas', 'Terowongan Bass Neon',
    'Poligon Dinamis Pink', 'Berlian Minimal Perak', 'Glitch Potong Cepat', 'Bola Kawat Lila',
    'Kaleidoskop Mawar', 'Kubus Ritme Tembaga', 'Labirin Hijau Limau', 'Bintang Vektor Emas',
    'Tesseract Dimensi',
  ],
  ['3D', 'Cyber', 'Futuristik', 'Edgy', 'Baru'],
  0.48,
  24,
  12
);

const EXTRA_SOCIAL = buildPack(
  'scx',
  'social',
  ['soc-tiktok', 'soc-reels', 'soc-border', 'soc-corners', 'soc-letterbox', 'soc-ticker', 'soc-split', 'soc-topbottom', 'soc-viewfinder'],
  [
    'Pulse Frame Amber', 'Glow Tepi Sakura', 'Border EQ Bersih', 'Sudut Kamera Minimal',
    'Letterbox Layar Lebar', 'Ticker Berjalan Emas', 'Stereo Sisi Neon', 'Simetris Atas-Bawah',
    'Viewfinder Vlogger',
  ],
  ['TikTok', 'Reels', 'Story', 'Vlog', 'Baru'],
  0.5,
  32,
  3
);

const EXTRA_ABSTRACT = buildPack(
  'abx',
  'abstract',
  ['abs-blob', 'abs-ink', 'abs-flame', 'abs-lightning', 'abs-smoke', 'abs-aurora', 'abs-lava', 'abs-ferro'],
  [
    'Blob Amber Organik', 'Tinta Emas Mengalir', 'Api Senja Menyala', 'Petir Arktik Tajam',
    'Asap Lembut Moody', 'Cincin Aurora Pastel', 'Lava Lampu Hangat', 'Ferrofluid Perak',
  ],
  ['Seni', 'Organik', 'Moody', 'Epik', 'Baru'],
  0.5,
  40,
  5
);

export const VISUALIZER_PRESETS: VisualizerPreset[] = [
  ...BASE_VISUALIZERS,
  ...TRENDY_PACK,
  ...RETRO_PACK,
  ...EXTRA_SPECTRUM,
  ...EXTRA_RADIAL,
  ...EXTRA_WAVE,
  ...EXTRA_PARTICLE,
  ...EXTRA_PLAYER,
  ...EXTRA_GEO,
  ...EXTRA_SOCIAL,
  ...EXTRA_ABSTRACT,
];

export const TOTAL_VISUALIZERS = VISUALIZER_PRESETS.length; // 300
