import type { ValidationResult } from './types';

const IPV4_OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const IPV4_REGEX = new RegExp(`^(?:${IPV4_OCTET}\\.){3}${IPV4_OCTET}$`);
const HEX_GROUP_REGEX = /^[0-9a-fA-F]{1,4}$/;

export function validateIPV4(ip: string): ValidationResult {
  if (IPV4_REGEX.test(ip)) {
    return { valid: true, message: _('Valid') };
  }

  return { valid: false, message: _('Invalid IP address') };
}

/**
 * Counts the 16-bit groups represented by one colon-separated part of an IPv6
 * address, or returns null when the part is malformed. An embedded IPv4 group
 * counts as two groups and is only allowed in the last position.
 */
function countIPv6Groups(part: string, allowIPv4: boolean): number | null {
  let count = 0;
  let rest = part;

  while (rest.length > 0) {
    const index = rest.indexOf(':');
    let group: string;

    if (index === -1) {
      group = rest;
      rest = '';
    } else {
      group = rest.slice(0, index);
      rest = rest.slice(index + 1);
    }

    if (!group) return null;

    const isIPv4Group = group.includes('.');

    if (allowIPv4 && rest === '' && isIPv4Group) {
      if (!validateIPV4(group).valid) return null;
      count += 2;
    } else {
      if (!HEX_GROUP_REGEX.test(group)) return null;
      count += 1;
    }
  }

  return count;
}

export function validateIPV6(ip: string): ValidationResult {
  const invalid: ValidationResult = {
    valid: false,
    message: _('Invalid IP address'),
  };

  if (!ip || !ip.includes(':')) return invalid;
  if (/[[\]%\s]/.test(ip)) return invalid;

  const firstCompression = ip.indexOf('::');
  const hasCompression = firstCompression !== -1;

  // Only one "::" is allowed
  if (hasCompression && firstCompression !== ip.lastIndexOf('::')) {
    return invalid;
  }

  let left = ip;
  let right = '';

  if (hasCompression) {
    left = ip.slice(0, firstCompression);
    right = ip.slice(firstCompression + 2);
    if (left.endsWith(':') || right.startsWith(':')) return invalid;
  }

  let leftGroups = 0;
  let rightGroups = 0;

  if (left) {
    const count = countIPv6Groups(left, !hasCompression);
    if (count === null) return invalid;
    leftGroups = count;
  }

  if (right) {
    const count = countIPv6Groups(right, true);
    if (count === null) return invalid;
    rightGroups = count;
  }

  if (hasCompression) {
    return leftGroups + rightGroups <= 7
      ? { valid: true, message: _('Valid') }
      : invalid;
  }

  return leftGroups + rightGroups === 8
    ? { valid: true, message: _('Valid') }
    : invalid;
}

export function validateIP(ip: string): ValidationResult {
  if (validateIPV4(ip).valid) {
    return { valid: true, message: _('Valid') };
  }

  return validateIPV6(ip);
}
