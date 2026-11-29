export interface HostPort {
  host: string;
  port: string;
}

/**
 * Splits an authority into host and port.
 *
 * Accepts `host:port`, `[IPv6]`, `[IPv6]:port` and a bare IPv6 address without
 * a port. IPv6 hosts are returned without brackets. Paths, queries, fragments,
 * scheme and userinfo are ignored.
 */
export function parseHostPort(hostPort: string): HostPort | null {
  if (!hostPort) return null;

  let rest = hostPort.trim();

  const schemeIndex = rest.indexOf('://');
  if (schemeIndex !== -1) rest = rest.slice(schemeIndex + 3);

  const atIndex = rest.lastIndexOf('@');
  if (atIndex !== -1) rest = rest.slice(atIndex + 1);

  const stopIndex = rest.search(/[/?#]/);
  if (stopIndex !== -1) rest = rest.slice(0, stopIndex);

  if (!rest || /\s/.test(rest)) return null;

  if (rest.startsWith('[')) {
    const closeIndex = rest.indexOf(']');
    if (closeIndex === -1) return null;

    const host = rest.slice(1, closeIndex);
    if (!host) return null;

    const remainder = rest.slice(closeIndex + 1);

    if (remainder === '') return { host, port: '' };
    if (!remainder.startsWith(':')) return null;

    const port = remainder.slice(1);
    if (!port) return null;

    return { host, port };
  }

  // A bare IPv6 literal has more than one colon and cannot carry a port
  const colonCount = (rest.match(/:/g) || []).length;

  if (colonCount === 0) return { host: rest, port: '' };

  if (colonCount === 1) {
    const index = rest.indexOf(':');
    const host = rest.slice(0, index);
    const port = rest.slice(index + 1);

    if (!host || !port) return null;

    return { host, port };
  }

  return { host: rest, port: '' };
}
