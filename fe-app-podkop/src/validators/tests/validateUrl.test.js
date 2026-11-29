import { describe, it, expect } from 'vitest';
import { validateUrl } from '../validateUrl';

const validUrls = [
  ['Simple HTTP', 'http://example.com'],
  ['Simple HTTPS', 'https://example.com'],
  ['With path', 'https://example.com/path/to/page'],
  ['With query', 'https://example.com/?q=test'],
  ['With port', 'http://example.com:8080'],
  ['With subdomain', 'https://sub.example.com'],
];

const invalidUrls = [
  ['Invalid format', 'not a url'],
  ['Missing protocol', 'example.com'],
  ['Unsupported protocol (ftp)', 'ftp://example.com'],
  ['Unsupported protocol (ws)', 'ws://example.com'],
  ['Empty string', ''],
  ['Without tld', 'https://google'],
];

const validIPv6Urls = [
  ['IPv6 loopback', 'http://[::1]'],
  ['IPv6 documentation prefix', 'https://[2001:db8::1]'],
  ['IPv6 with port', 'https://[2001:db8::1]:8443'],
  ['IPv6 with port, path and query', 'https://[2001:db8::1]:8443/path/to?q=1'],
  ['IPv4-mapped IPv6', 'https://[::ffff:192.168.1.1]'],
  ['IPv6 with minimal port', 'https://[::1]:1'],
];

const invalidIPv6Urls = [
  ['Unbracketed IPv6', 'https://2001:db8::1'],
  ['Missing closing bracket', 'https://[2001:db8::1'],
  ['Missing opening bracket', 'https://2001:db8::1]:443'],
  ['Non-numeric port', 'https://[::1]:abc'],
  ['Port out of range', 'https://[::1]:99999'],
  ['Zero port', 'https://[::1]:0'],
  ['Non-hex bracket content', 'https://[zzzz::1]'],
  ['Empty brackets', 'https://[]:443'],
];

describe('validateUrl', () => {
  describe.each(validUrls)('Valid URL: %s', (_desc, url) => {
    it(`returns valid=true for "${url}"`, () => {
      const res = validateUrl(url);
      expect(res.valid).toBe(true);
    });
  });

  describe.each(invalidUrls)('Invalid URL: %s', (_desc, url) => {
    it(`returns valid=false for "${url}"`, () => {
      const res = validateUrl(url);
      expect(res.valid).toBe(false);
    });
  });

  describe.each(validIPv6Urls)('Valid IPv6 URL: %s', (_desc, url) => {
    it(`returns valid=true for "${url}"`, () => {
      const res = validateUrl(url);
      expect(res.valid).toBe(true);
    });
  });

  describe.each(invalidIPv6Urls)('Invalid IPv6 URL: %s', (_desc, url) => {
    it(`returns valid=false for "${url}"`, () => {
      const res = validateUrl(url);
      expect(res.valid).toBe(false);
    });
  });

  it('allows custom protocol list (ftp)', () => {
    const res = validateUrl('ftp://example.com', ['ftp:']);
    expect(res.valid).toBe(true);
  });
});
