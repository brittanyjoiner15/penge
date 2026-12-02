/**
 * "Add to Home Screen" detection. On iPhone/iPad, web push only works once
 * Penge is installed to the Home Screen, so onboarding walks people through it.
 */

export type InstallPlatform =
  // Safari: Share → Add to Home Screen.
  | 'ios-safari'
  // Chrome/Edge/Firefox on iOS 16.4+: same flow, Share button is in the address bar.
  | 'ios-browser'
  // Instagram, Facebook, TikTok etc. can't install anything; open in Safari first.
  | 'ios-in-app'
  | 'other';

export function isIOS(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac; touch support gives it away.
    (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
  );
}

/** True when running as the installed app (opened from the Home Screen). */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function installPlatform(
  ua: string = navigator.userAgent,
): InstallPlatform {
  if (!isIOS()) return 'other';
  if (
    /FBAN|FBAV|Instagram|Line\/|Twitter|LinkedInApp|TikTok|Snapchat|GSA\//.test(
      ua,
    )
  )
    return 'ios-in-app';
  if (/CriOS|FxiOS|EdgiOS/.test(ua)) return 'ios-browser';
  // Real Safari says "Safari"; embedded web views usually don't.
  if (/Safari\//.test(ua)) return 'ios-safari';
  return 'ios-in-app';
}
