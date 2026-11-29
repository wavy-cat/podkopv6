import type { ValidationResult } from './types';
import { parseHostPort } from '../helpers/parseHostPort';
import { validateIP } from './validateIp';
import { validateDomain } from './validateDomain';

export function validateUrl(
  url: string,
  protocols = ['http:', 'https:'],
): ValidationResult {
  if (!url.length) {
    return { valid: false, message: _('Invalid URL format') };
  }

  const protocol = protocols.find((p) => url.indexOf(p + '//') === 0);

  if (!protocol) {
    return {
      valid: false,
      message:
        _('URL must use one of the following protocols:') +
        ' ' +
        protocols.join(', '),
    };
  }

  if (/\s/.test(url)) {
    return { valid: false, message: _('Invalid URL format') };
  }

  const authority = url.slice(protocol.length + 2).split(/[/?#]/, 1)[0];

  const parsed = parseHostPort(authority);

  if (!parsed) {
    return { valid: false, message: _('Invalid URL format') };
  }

  // URL host syntax requires an IPv6 literal to be enclosed in brackets.
  if (parsed.host.includes(':') && !authority.startsWith('[')) {
    return { valid: false, message: _('Invalid URL format') };
  }

  if (parsed.port) {
    if (!/^\d+$/.test(parsed.port)) {
      return { valid: false, message: _('Invalid URL format') };
    }

    const port = Number(parsed.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { valid: false, message: _('Invalid URL format') };
    }
  }

  if (validateIP(parsed.host).valid || validateDomain(parsed.host).valid) {
    return { valid: true, message: _('Valid') };
  }

  return { valid: false, message: _('Invalid URL format') };
}
