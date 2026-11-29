import { describe, expect, it } from 'vitest';
import { validateDNS } from '../validateDns.js';
import { invalidIPs, validIPs } from './validateIp.test';
import { invalidDomains, validDomains } from './validateDomain.test';

export const additionalValidDns = [
  ['Google DNS (port 53)', '8.8.8.8:53'],
  ['Google DNS (port 5353)', '8.8.8.8:5353'],
  ['Cloudflare DNS (port 853)', '1.1.1.1:853'],
  ['Cloudflare domain (port 853)', 'cloudflare-dns.com:853'],
  ['DoH IP', '1.1.1.1/dns-query'],
  ['DoH IP with port 443', '1.1.1.1:443/dns-query'],
  ['DoH domain', 'cloudflare-dns.com/dns-query'],
  ['DoH domain with port 443', 'cloudflare-dns.com:443/dns-query'],
];

export const validIPv6Dns = [
  ['Bare IPv6', '2606:4700:4700::1111'],
  ['Bracketed IPv6', '[2606:4700:4700::1111]'],
  ['Bracketed IPv6 with port', '[2606:4700:4700::1111]:853'],
  ['Bracketed IPv6 DoH', '[2001:4860:4860::8888]/dns-query'],
  ['Bracketed IPv6 DoH with port', '[2001:4860:4860::8888]:443/dns-query'],
  ['Bracketed loopback', '[::1]'],
  ['Bracketed loopback with port', '[::1]:53'],
];

export const invalidIPv6Dns = [
  ['Unmatched opening bracket', '[2606:4700:4700::1111'],
  ['Unmatched closing bracket', '2606:4700:4700::1111]'],
  ['Empty brackets', '[]'],
  ['Bracketed loopback with empty port', '[::1]:'],
  ['Bracketed loopback with out-of-range port', '[::1]:99999'],
  ['Bracketed loopback with non-numeric port', '[::1]:abc'],
  ['Space before port', '[::1] :53'],
  ['Invalid IPv6 inside brackets', '[zzzz::1]'],
];

const validDns = [
  ...validIPs,
  ...validDomains,
  ...additionalValidDns,
  ...validIPv6Dns,
];

const invalidDns = [...invalidIPs, ...invalidDomains, ...invalidIPv6Dns];

describe('validateDns', () => {
  describe.each(validDns)('Valid dns: %s', (_desc, domain) => {
    it(`returns valid=true for "${domain}"`, () => {
      const res = validateDNS(domain);
      expect(res.valid).toBe(true);
    });
  });

  describe.each(invalidDns)('Invalid dns: %s', (_desc, domain) => {
    it(`returns valid=false for "${domain}"`, () => {
      const res = validateDNS(domain);
      expect(res.valid).toBe(false);
    });
  });
});
