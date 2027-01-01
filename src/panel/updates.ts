import { state } from './runtime';

const RELEASES_API = 'https://api.github.com/repos/rebizzz/openmoka/releases/latest';

interface LatestRelease {
  tag_name?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
}

function parseVersion(value: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(value.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isNewer(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return latest !== current && latest.length > 0;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

let checking = false;

export async function checkForUpdates(): Promise<void> {
  if (checking) return;
  checking = true;
  const button = document.querySelector<HTMLButtonElement>('[data-check-updates]');
  const status = document.querySelector<HTMLElement>('[data-update-status]');
  const download = document.querySelector<HTMLElement>('[data-update-download]');
  if (button) {
    button.disabled = true;
    button.textContent = 'Checking…';
  }
  if (status) {
    status.textContent = 'Checking GitHub Releases…';
    status.className = 'diag-val';
  }
  download?.setAttribute('hidden', '');
  try {
    const response = await fetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    const release = (await response.json()) as LatestRelease;
    const latest = String(release.tag_name || '').replace(/^v/, '');
    const current = String(state.info.version || '');
    if (!latest) throw new Error('release has no version tag');
    if (isNewer(latest, current)) {
      if (status) {
        status.textContent = `v${latest} is available. You have v${current || 'this build'}.`;
        status.className = 'diag-val warn';
      }
      download?.removeAttribute('hidden');
    } else if (status) {
      status.textContent = current
        ? `You are on the latest version (v${current}).`
        : 'You are on the latest version.';
      status.className = 'diag-val ok';
    }
  } catch {
    if (status) {
      status.textContent = 'Could not check GitHub right now. Open Releases to check manually.';
      status.className = 'diag-val warn';
    }
    download?.removeAttribute('hidden');
  } finally {
    checking = false;
    if (button) {
      button.disabled = false;
      button.textContent = 'Check for updates';
    }
  }
}
