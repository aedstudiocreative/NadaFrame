interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    App?: {
      addListener?: (
        eventName: string,
        listenerFunc: (data: { canGoBack?: boolean }) => void
      ) => Promise<{ remove: () => void }>;
      exitApp?: () => void;
    };
    SplashScreen?: {
      hide?: (opts?: { fadeOutDuration?: number }) => Promise<void>;
    };
    Filesystem?: {
      writeFile?: (opts: {
        path: string;
        data: string;
        directory: string;
        recursive?: boolean;
      }) => Promise<{ uri?: string }>;
      getUri?: (opts: { path: string; directory: string }) => Promise<{ uri: string }>;
    };
    Share?: {
      share?: (opts: {
        title?: string;
        text?: string;
        url?: string;
        files?: string[];
        dialogTitle?: string;
      }) => Promise<void>;
    };
  };
}

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  return ((window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor) || null;
}

export function isNativeApp(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.());
}

export function hideNativeSplash(): void {
  const cap = getCapacitor();
  if (!cap?.isNativePlatform?.()) return;
  cap.Plugins?.SplashScreen?.hide?.({ fadeOutDuration: 280 }).catch(() => {});
}

export function exitNativeApp(): boolean {
  const cap = getCapacitor();
  if (cap?.isNativePlatform?.() && cap.Plugins?.App?.exitApp) {
    cap.Plugins.App.exitApp();
    return true;
  }
  return false;
}

export function subscribeNativeBackButton(handler: () => void): () => void {
  const cap = getCapacitor();
  const addListener = cap?.Plugins?.App?.addListener;
  if (!cap?.isNativePlatform?.() || !addListener) {
    return () => {};
  }

  let removed = false;
  let removeFn: (() => void) | null = null;

  addListener('backButton', () => {
    handler();
  })
    .then((handle) => {
      if (removed) {
        handle.remove();
      } else {
        removeFn = handle.remove;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    removeFn?.();
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Gagal membaca data file.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal mengonversi file untuk disimpan.'));
    reader.readAsDataURL(blob);
  });
}

export interface SaveFileResult {
  saved: boolean;
  location: string;
  uri?: string;
  method: 'native' | 'web';
}

/**
 * Saves a Blob reliably on both Web browsers and Capacitor Android APKs.
 * On Android APK, writes directly to Documents/NadaFrame/<filename> using
 * Capacitor Filesystem (Scoped Storage compatible on Android 10–15).
 */
export async function saveBlobFile(blob: Blob, filename: string): Promise<SaveFileResult> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
  const cap = getCapacitor();
  const fsPlugin = cap?.Plugins?.Filesystem;

  if (cap?.isNativePlatform?.() && fsPlugin?.writeFile) {
    const base64Data = await blobToBase64(blob);
    const targetPath = `NadaFrame/${safeName}`;
    const res = await fsPlugin.writeFile({
      path: targetPath,
      data: base64Data,
      directory: 'DOCUMENTS',
      recursive: true,
    });
    return {
      saved: true,
      location: `Dokumen/NadaFrame/${safeName}`,
      uri: res?.uri,
      method: 'native',
    };
  }

  // Web / PWA download fallback
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  return {
    saved: true,
    location: safeName,
    method: 'web',
  };
}

export async function shareFileUri(uri: string, title: string): Promise<boolean> {
  const cap = getCapacitor();
  const sharePlugin = cap?.Plugins?.Share;
  if (cap?.isNativePlatform?.() && sharePlugin?.share) {
    await sharePlugin.share({
      title,
      text: `Dibuat dengan NadaFrame — ${title}`,
      url: uri,
      dialogTitle: 'Bagikan atau Simpan ke Galeri',
    });
    return true;
  }
  return false;
}

export function openExternalUrl(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
