// Download page: detect the visitor's OS/arch and surface the matching build.
type DetectedOs = 'windows' | 'macos' | 'linux' | 'unknown';
type DetectedArch = 'arm64' | 'x64' | 'unknown';

interface UADataValues {
  architecture?: string;
  bitness?: string;
}

interface NavigatorUAData {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<UADataValues>;
}

type NavigatorWithUAData = Navigator & { userAgentData?: NavigatorUAData };

function detectOs(): DetectedOs {
  const ua = navigator.userAgent || '';
  const platform = (navigator as NavigatorWithUAData).userAgentData?.platform || navigator.platform || '';
  const haystack = `${platform} ${ua}`;
  if (/Android/i.test(ua)) return 'unknown';
  if (/Windows|Win32|Win64/i.test(haystack)) return 'windows';
  if (/Macintosh|Mac OS X|macOS/i.test(haystack)) {
    if (/iPhone|iPad|iPod/i.test(ua) && navigator.maxTouchPoints > 1) return 'unknown';
    return 'macos';
  }
  if (/Linux|X11|CrOS/i.test(haystack)) return 'linux';
  return 'unknown';
}

function detectMacArchSync(): DetectedArch {
  const ua = navigator.userAgent || '';
  if (/arm64|aarch64/i.test(ua)) return 'arm64';
  if (/x86_64|x64/i.test(ua)) return 'x64';
  return 'unknown';
}

async function detectMacArch(): Promise<DetectedArch> {
  const sync = detectMacArchSync();
  if (sync !== 'unknown') return sync;
  const uaData = (navigator as NavigatorWithUAData).userAgentData;
  if (!uaData?.getHighEntropyValues) return 'unknown';
  try {
    const values = await uaData.getHighEntropyValues(['architecture', 'bitness']);
    if (values.architecture === 'arm') return 'arm64';
    if (values.architecture === 'x86') return 'x64';
  } catch {
    // High-entropy hints are optional; keep the safe fallback.
  }
  return 'unknown';
}

function makeLink(label: string, href: string, className: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = href;
  link.className = className;
  if (!href.startsWith('#')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}

function initDownloadPage(): void {
  const banner = document.querySelector<HTMLElement>('[data-os-banner]');
  if (!banner) return;

  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-os-card]'));
  const iconHost = banner.querySelector<HTMLElement>('[data-os-banner-icon]');
  const eyebrow = banner.querySelector<HTMLElement>('[data-os-eyebrow]');
  const title = banner.querySelector<HTMLElement>('[data-os-title]');
  const desc = banner.querySelector<HTMLElement>('[data-os-desc]');
  const actions = banner.querySelector<HTMLElement>('[data-os-actions]');

  const releases = banner.dataset.releases ?? '';
  const winUrl = banner.dataset.win ?? releases;
  const macArmUrl = banner.dataset.macArm ?? releases;
  const macX64Url = banner.dataset.macX64 ?? releases;

  const setBanner = (os: DetectedOs, eyebrowText: string, heading: string, copy: string) => {
    banner.dataset.os = os;
    if (eyebrow) eyebrow.textContent = eyebrowText;
    if (title) title.textContent = heading;
    if (desc) desc.textContent = copy;
    actions?.replaceChildren();
    if (os === 'unknown') return;
    cards.forEach((card) => {
      const active = card.dataset.osCard === os;
      card.classList.toggle('is-detected', active);
      const badge = card.querySelector<HTMLElement>('[data-os-badge]');
      if (badge) badge.hidden = !active;
      if (active && iconHost) {
        const icon = card.querySelector<HTMLElement>('.os-icon');
        if (icon) iconHost.innerHTML = icon.innerHTML;
      }
    });
  };

  const clearCardState = () => {
    cards.forEach((card) => {
      card.classList.remove('is-detected');
      const badge = card.querySelector<HTMLElement>('[data-os-badge]');
      if (badge) badge.hidden = true;
    });
  };

  const renderUnknown = () => {
    clearCardState();
    setBanner(
      'unknown',
      'Choose your platform',
      'Choose your platform',
      'We could not detect your operating system. Pick the matching build below; every download comes from GitHub Releases.'
    );
    actions?.append(
      makeLink('Browse all releases', releases, 'button primary'),
      makeLink('Compare platforms', '#platforms', 'button ghost')
    );
  };

  const renderMac = (arch: DetectedArch) => {
    setBanner(
      'macos',
      arch === 'unknown' ? 'macOS detected' : 'Detected system',
      arch === 'arm64'
        ? 'macOS · Apple Silicon detected'
        : arch === 'x64'
          ? 'macOS · Intel detected'
          : 'macOS detected',
      arch === 'unknown'
        ? 'Choose the DMG for your Mac: Apple Silicon (arm64) or Intel (x64). Both are on GitHub Releases.'
        : arch === 'arm64'
          ? 'Download the arm64 disk image for M1, M2, M3 or newer Macs.'
          : 'Download the Intel x64 disk image for older Macs.'
    );
    if (arch === 'x64') {
      actions?.append(
        makeLink('Download for Intel (.dmg)', macX64Url, 'button primary'),
        makeLink('Apple Silicon (.dmg)', macArmUrl, 'button ghost')
      );
    } else {
      actions?.append(
        makeLink('Download for Apple Silicon (.dmg)', macArmUrl, 'button primary'),
        makeLink('Intel Mac (.dmg)', macX64Url, 'button ghost')
      );
    }
    const macCard = cards.find((card) => card.dataset.osCard === 'macos');
    const armBtn = macCard?.querySelector<HTMLElement>('[data-mac-arm-btn]');
    const x64Btn = macCard?.querySelector<HTMLElement>('[data-mac-x64-btn]');
    if (arch === 'x64') {
      armBtn?.classList.remove('primary');
      armBtn?.classList.add('alt');
      x64Btn?.classList.remove('alt');
      x64Btn?.classList.add('primary');
    } else {
      armBtn?.classList.remove('alt');
      armBtn?.classList.add('primary');
      x64Btn?.classList.remove('primary');
      x64Btn?.classList.add('alt');
    }
  };

  const os = detectOs();
  if (os === 'windows') {
    setBanner(
      'windows',
      'Detected system',
      'Windows detected',
      'Download the 64-bit installer for Windows 10 and 11. It installs for your current user and includes Focus Guard.'
    );
    actions?.append(
      makeLink('Download for Windows (.exe)', winUrl, 'button primary'),
      makeLink('All release files', releases, 'button ghost')
    );
  } else if (os === 'macos') {
    const prelim = detectMacArchSync();
    renderMac(prelim);
    if (prelim === 'unknown') {
      void detectMacArch().then((arch) => {
        if (arch !== 'unknown') renderMac(arch);
      });
    }
  } else if (os === 'linux') {
    setBanner(
      'linux',
      'Detected system',
      'Linux detected',
      'Use the package guide below for .deb, .rpm, AppImage, Arch packages or the AUR. All files are on GitHub Releases.'
    );
    actions?.append(
      makeLink('Open Linux releases', releases, 'button primary'),
      makeLink('Linux install steps', '#linux-install', 'button ghost')
    );
  } else {
    renderUnknown();
  }
}

initDownloadPage();
