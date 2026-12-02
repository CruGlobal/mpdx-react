const PLACEHOLDER_ORIGIN = 'https://placeholder.invalid';

// Compare the address's own scheme, host and port, not `URL.origin`: a `blob:` address takes the
// origin of the address inside it, and every opaque origin is the same string, 'null'.
const originOf = (url: URL): string | undefined =>
  url.host ? `${url.protocol}//${url.host}` : undefined;

const parseOrigin = (url: string | undefined): string | undefined => {
  if (!url) {
    return undefined;
  }
  try {
    return originOf(new URL(url));
  } catch {
    return undefined;
  }
};

// Must read NEXTAUTH_URL the way next-auth's utils/parse-url does, so both agree on the site.
const parseSiteOrigin = (siteUrl: string | undefined): string | undefined =>
  parseOrigin(
    siteUrl && !siteUrl.startsWith('http') ? `https://${siteUrl}` : siteUrl,
  );

const parseOnOrigin = (value: string, origin: string): URL | undefined => {
  try {
    const parsed = value.startsWith('/')
      ? new URL(value, origin)
      : new URL(value);
    return originOf(parsed) === origin ? parsed : undefined;
  } catch {
    return undefined;
  }
};

// The result is always a path that a browser resolves on the site's origin, so it never starts
// with `//` or `/\`, even when normalizing produces one (`/.//host` becomes `//host`).
export const sameSitePath = (
  value: string | undefined,
  siteUrl: string | undefined,
): string | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const siteOrigin = parseSiteOrigin(siteUrl);
  if (!siteOrigin && !value.startsWith('/')) {
    return undefined;
  }
  const origin = siteOrigin ?? PLACEHOLDER_ORIGIN;
  const parsed = parseOnOrigin(value, origin);
  if (!parsed) {
    return undefined;
  }
  const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  const leavesSite =
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.startsWith('/\\') ||
    !parseOnOrigin(path, origin);
  return leavesSite ? undefined : path;
};

export const sameOriginUrl = (
  url: string,
  baseUrl: string,
): string | undefined => {
  const origin = parseOrigin(baseUrl);
  return origin ? parseOnOrigin(url, origin)?.href : undefined;
};
