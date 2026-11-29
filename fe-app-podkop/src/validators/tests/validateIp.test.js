import { describe, it, expect } from 'vitest';
import { validateIPV4, validateIPV6, validateIP } from '../validateIp';

export const validIPs = [
  ['Private LAN', '192.168.1.1'],
  ['All zeros', '0.0.0.0'],
  ['Broadcast', '255.255.255.255'],
  ['Simple', '1.2.3.4'],
  ['Loopback', '127.0.0.1'],
];

export const invalidIPs = [
  ['Octet too large', '256.0.0.1'],
  ['Too few octets', '192.168.1'],
  ['Too many octets', '1.2.3.4.5'],
  ['Leading zero (1st octet)', '01.2.3.4'],
  ['Leading zero (2nd octet)', '1.02.3.4'],
  ['Leading zero (3rd octet)', '1.2.003.4'],
  ['Leading zero (4th octet)', '1.2.3.004'],
  ['Four digits in octet', '1.2.3.0004'],
  ['Trailing dot', '1.2.3.'],
];

export const validIPV6Addresses = [
  ['Unspecified', '::'],
  ['Loopback', '::1'],
  ['Link-local', 'fe80::1'],
  ['Documentation prefix', '2001:db8::1'],
  ['Fully expanded', '2001:0db8:0000:0000:0000:0000:0000:0001'],
  ['Uppercase hex', '2001:DB8::1'],
  ['IPv4-mapped', '::ffff:192.168.1.1'],
  ['NAT64 prefix with embedded IPv4', '64:ff9b::192.0.2.33'],
  ['Eight groups without compression', '1:2:3:4:5:6:7:8'],
  ['Trailing compression', '2001:db8::'],
  ['Compression filling remaining groups', '2001:db8::1:2:3'],
];

export const invalidIPV6Addresses = [
  ['Nine groups', '1:2:3:4:5:6:7:8:9'],
  ['Seven groups without compression', '1:2:3:4:5:6:7'],
  ['Two compressions', '1::2::3'],
  ['Triple colon', '1:::2'],
  ['Leading single colon', ':1:2:3:4:5:6:7'],
  ['Trailing single colon', '1:2:3:4:5:6:7:'],
  ['Only a colon', ':'],
  ['Group longer than four hex digits', '12345::'],
  ['Non-hex group', 'gggg::'],
  ['Zone identifier', 'fe80::1%eth0'],
  ['Bracketed', '[::1]'],
  ['Embedded IPv4 not last', '::ffff:192.168.1.1:1'],
  ['Eight explicit groups with compression', '1:2:3:4:5:6:7:8::'],
  ['Empty string', ''],
  ['Whitespace inside', ' ::1'],
];

describe('validateIPV4', () => {
  describe.each(validIPs)('Valid IP: %s', (_desc, ip) => {
    it(`returns {valid:true} for "${ip}"`, () => {
      const res = validateIPV4(ip);
      expect(res.valid).toBe(true);
    });
  });

  describe.each(invalidIPs)('Invalid IP: %s', (_desc, ip) => {
    it(`returns {valid:false} for "${ip}"`, () => {
      const res = validateIPV4(ip);
      expect(res.valid).toBe(false);
    });
  });
});

describe('validateIPV6', () => {
  describe.each(validIPV6Addresses)('Valid IPv6: %s', (_desc, ip) => {
    it(`returns {valid:true} for "${ip}"`, () => {
      const res = validateIPV6(ip);
      expect(res.valid).toBe(true);
    });
  });

  describe.each(invalidIPV6Addresses)('Invalid IPv6: %s', (_desc, ip) => {
    it(`returns {valid:false} for "${ip}"`, () => {
      const res = validateIPV6(ip);
      expect(res.valid).toBe(false);
    });
  });
});

describe('validateIP', () => {
  describe.each([...validIPs, ...validIPV6Addresses])(
    'Valid IP (v4 or v6): %s',
    (_desc, ip) => {
      it(`returns {valid:true} for "${ip}"`, () => {
        const res = validateIP(ip);
        expect(res.valid).toBe(true);
      });
    },
  );

  describe.each([...invalidIPs, ...invalidIPV6Addresses])(
    'Invalid IP (v4 or v6): %s',
    (_desc, ip) => {
      it(`returns {valid:false} for "${ip}"`, () => {
        const res = validateIP(ip);
        expect(res.valid).toBe(false);
      });
    },
  );
});
