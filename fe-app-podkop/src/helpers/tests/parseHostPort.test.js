import { describe, it, expect } from 'vitest';
import { parseHostPort } from '../parseHostPort';

// Cases that must resolve to a host/port pair.
const parsedCases = [
  // Bare host without a port
  ['bare domain', 'example.com', 'example.com', ''],
  ['bare IPv4', '127.0.0.1', '127.0.0.1', ''],
  ['bare IPv6 loopback', '::1', '::1', ''],
  ['bare IPv6', '2001:db8::1', '2001:db8::1', ''],
  ['bare IPv4-mapped IPv6', '::ffff:192.168.1.1', '::ffff:192.168.1.1', ''],
  ['bare full IPv6', '2606:4700:4700::1111', '2606:4700:4700::1111', ''],

  // host:port
  ['domain with port', 'example.com:443', 'example.com', '443'],
  ['IPv4 with port', '127.0.0.1:8080', '127.0.0.1', '8080'],

  // [IPv6] and [IPv6]:port (brackets stripped, no port by default)
  ['bracketed IPv6', '[::1]', '::1', ''],
  ['bracketed IPv6 with port', '[::1]:8080', '::1', '8080'],
  [
    'bracketed full IPv6 with port',
    '[2606:4700:4700::1111]:853',
    '2606:4700:4700::1111',
    '853',
  ],
  ['bracketed IPv6 max port', '[::1]:65535', '::1', '65535'],

  // Userinfo, scheme, path, query and fragment are stripped
  ['userinfo stripped', 'user:pass@example.com:443', 'example.com', '443'],
  [
    'scheme and fragment stripped',
    'vless://uuid@host:443?x=1#frag',
    'host',
    '443',
  ],
  ['scheme and path stripped', 'http://[::1]:8080/path', '::1', '8080'],
  ['path, query and fragment stripped', '[::1]:8080/path?q=1#f', '::1', '8080'],
  ['fragment stripped', 'example.com:443#fragment', 'example.com', '443'],
  ['query stripped', 'example.com:443?query=1', 'example.com', '443'],

  // Surrounding whitespace is trimmed
  ['surrounding whitespace', '  example.com:443  ', 'example.com', '443'],
];

// Cases that must resolve to null.
const nullCases = [
  ['empty string', ''],
  ['whitespace only', '   '],
  ['empty brackets', '[]'],
  ['empty brackets with port', '[]:443'],
  ['bracketed IPv6 with empty port', '[::1]:'],
  ['junk after bracket', '[::1]junk'],
  ['unmatched opening bracket', '[::1'],
  ['missing host with port', ':443'],
  ['internal whitespace', 'exa mple.com:443'],
];

describe('parseHostPort', () => {
  describe.each(parsedCases)(
    'Parses %s',
    (_desc, input, expectedHost, expectedPort) => {
      it(`returns host "${expectedHost}" and port "${expectedPort}" for "${input}"`, () => {
        const result = parseHostPort(input);

        expect(result).not.toBeNull();
        expect(result.host).toBe(expectedHost);
        expect(result.port).toBe(expectedPort);
      });
    },
  );

  describe.each(nullCases)('Rejects %s', (_desc, input) => {
    it(`returns null for "${input}"`, () => {
      expect(parseHostPort(input)).toBeNull();
    });
  });
});
