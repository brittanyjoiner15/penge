import { afterEach, describe, expect, it, vi } from 'vitest';
import { installPlatform } from './install';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';
const IPHONE_INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

function withUA(ua: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
}

describe('installPlatform', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [IPHONE_SAFARI, 'ios-safari'],
    [IPHONE_CHROME, 'ios-browser'],
    [IPHONE_INSTAGRAM, 'ios-in-app'],
    [ANDROID, 'other'],
  ])('%s → %s', (ua, expected) => {
    withUA(ua);
    expect(installPlatform(ua)).toBe(expected);
  });
});
