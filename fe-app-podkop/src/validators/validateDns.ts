import { validateDomain } from './validateDomain';
import { validateIP } from './validateIp';
import { parseHostPort } from '../helpers/parseHostPort';
import type { ValidationResult } from './types';

function invalidDns(): ValidationResult {
  return {
    valid: false,
    message: _(
      'Invalid DNS server format. Examples: 8.8.8.8 or dns.example.com or dns.example.com/nicedns for DoH',
    ),
  };
}

export function validateDNS(value: string): ValidationResult {
  if (!value) {
    return { valid: false, message: _('DNS server address cannot be empty') };
  }

  // DoH servers may carry a path; the host/port part is everything before it.
  const pathIndex = value.indexOf('/');
  const authority = pathIndex === -1 ? value : value.slice(0, pathIndex);

  const parsed = parseHostPort(authority);

  if (!parsed) {
    return invalidDns();
  }

  if (parsed.port) {
    if (!/^\d+$/.test(parsed.port)) {
      return invalidDns();
    }

    const port = Number(parsed.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return invalidDns();
    }
  }

  if (validateIP(parsed.host).valid || validateDomain(parsed.host).valid) {
    return { valid: true, message: _('Valid') };
  }

  return invalidDns();
}
