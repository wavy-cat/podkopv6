import type { ValidationResult } from './types';
import { validateDomain } from './validateDomain';
import { validateIP } from './validateIp';
import { parseHostPort } from '../helpers/parseHostPort';

export function validateSocksUrl(url: string): ValidationResult {
  try {
    if (!/^socks(4|4a|5):\/\//.test(url)) {
      return {
        valid: false,
        message: _(
          'Invalid SOCKS URL: must start with socks4://, socks4a://, or socks5://',
        ),
      };
    }

    if (!url || /\s/.test(url)) {
      return {
        valid: false,
        message: _('Invalid SOCKS URL: must not contain spaces'),
      };
    }

    const body = url.replace(/^socks(4|4a|5):\/\//, '');
    const [authAndHost] = body.split('#'); // отбрасываем hash, если есть
    const atIndex = authAndHost.lastIndexOf('@');
    const credentials = atIndex === -1 ? null : authAndHost.slice(0, atIndex);
    const hostPortPart =
      atIndex === -1 ? authAndHost : authAndHost.slice(atIndex + 1);

    if (credentials) {
      const [username, _password] = credentials.split(':');
      if (!username) {
        return {
          valid: false,
          message: _('Invalid SOCKS URL: missing username'),
        };
      }
    }

    if (!hostPortPart) {
      return {
        valid: false,
        message: _('Invalid SOCKS URL: missing host and port'),
      };
    }

    const parsedHostPort = parseHostPort(hostPortPart);

    if (!parsedHostPort || !parsedHostPort.host) {
      return {
        valid: false,
        message: _('Invalid SOCKS URL: missing hostname or IP'),
      };
    }

    if (!parsedHostPort.port) {
      return { valid: false, message: _('Invalid SOCKS URL: missing port') };
    }

    const host = parsedHostPort.host;
    const portNum = Number(parsedHostPort.port);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      return {
        valid: false,
        message: _('Invalid SOCKS URL: invalid port number'),
      };
    }

    const ipResult = validateIP(host);
    const domainResult = validateDomain(host);

    if (!ipResult.valid && !domainResult.valid) {
      return {
        valid: false,
        message: _('Invalid SOCKS URL: invalid host format'),
      };
    }
  } catch (_e) {
    return { valid: false, message: _('Invalid SOCKS URL: parsing failed') };
  }

  return { valid: true, message: _('Valid') };
}
