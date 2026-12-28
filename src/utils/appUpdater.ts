import { isNativeApp } from './nativeBridge';

export interface AppUpdateInfo {
  latestVersion: string;
  currentVersion: string;
  downloadUrl: string;
  notes: string;
}

function normalizeVersion(v: string): number[] {
  return v
    .replace(/^v/i, '')
    .split(/[^\d]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10) || 0);
}

function isNewerVersion(latest: string, current: string): boolean {
  const a = normalizeVersion(latest);
  const b = normalizeVersion(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

/**
 * Checks GitHub Releases (when configured via VITE_GITHUB_REPO at build time)
 * to notify installed APK users when a newer signed APK update is available.
 */
export async function checkForApkUpdate(): Promise<AppUpdateInfo | null> {
  if (!isNativeApp()) return null;

  const repo = (import.meta.env.VITE_GITHUB_REPO || '').trim();
  const currentVersion = (import.meta.env.VITE_APP_VERSION || '1.0.0').trim();
  if (!repo || !repo.includes('/')) return null;

  try {
    const resp = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!resp.ok) return null;

    const data = (await resp.json()) as {
      tag_name?: string;
      html_url?: string;
      body?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };

    const tag = (data.tag_name || '').trim();
    if (!tag || !isNewerVersion(tag, currentVersion)) return null;

    const apkAsset = data.assets?.find((a) => (a.name || '').toLowerCase().endsWith('.apk'));
    const downloadUrl = apkAsset?.browser_download_url || data.html_url;
    if (!downloadUrl) return null;

    return {
      latestVersion: tag.replace(/^v/i, ''),
      currentVersion: currentVersion.replace(/^v/i, ''),
      downloadUrl,
      notes: (data.body || 'Pembaruan performa dan fitur terbaru NadaFrame.').trim(),
    };
  } catch {
    return null;
  }
}
