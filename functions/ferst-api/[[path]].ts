// Same-origin proxy to Ferst's members service (#173): first-party cookies, no CORS.
//
// Template-owned (ferst-template.json `ownedPaths`): `npm run update` syncs it to every site, so
// never edit it in a site. Cloudflare Pages compiles `functions/` when `wrangler pages deploy dist`
// runs from the repo root, so `/ferst-api/*` on the site is answered here and everything else stays
// static.
//
// The members service (docs/MEMBERS.md in the platform repo) relies on three things from this file:
//   - `X-Forwarded-Host` names the site. It is always this request's own host, never the browser's.
//   - `Origin` and `Cookie` pass through untouched: a change is refused unless `Origin` is
//     `https://<X-Forwarded-Host>` (the CSRF guard), and the session is a `__Host-` cookie.
//   - the answer, `Set-Cookie` included, comes back untouched (no redirects followed).
// `X-Forwarded-For` carries the visitor's address, for the service's rate limits.

interface Env {
  /** Overrides the members service's address (e.g. a local members-worker); unset on real sites. */
  FERST_MEMBERS_BASE?: string;
  /** The site's own built files (Cloudflare Pages gives every Function this binding). */
  ASSETS?: { fetch(input: Request | string): Promise<Response> };
}

/** Which Ferst platform the site belongs to, so its members are on that platform's service. */
export type Platform = 'prod' | 'dev';

interface Context {
  request: Request;
  env: Env;
}

export const onRequest = async ({ request, env }: Context): Promise<Response> => {
  const { url, init } = membersRequest(request, env, await sitePlatform(request, env));
  return fetch(url, init);
};

/**
 * The platform the site belongs to, as its own build says: the CMS config's `base_url` (written from
 * ferst-site.json's gitBase on every build) is that platform's sign-in address. A site on the
 * production platform keeps its test copies there too, so the address alone can't tell.
 * null when the build has no CMS config (a local preview): then the address decides.
 */
const known = new Map<string, Platform | null>(); // by the site's address, read once per isolate
async function sitePlatform(request: Request, env: Env): Promise<Platform | null> {
  if (!env.ASSETS) return null;
  const host = new URL(request.url).host;
  if (known.has(host)) return known.get(host)!;
  let platform: Platform | null = null;
  try {
    const res = await env.ASSETS.fetch(new URL('/admin/config.yml', request.url).toString());
    platform = res.ok ? platformOf(await res.text()) : null;
  } catch {
    platform = null;
  }
  known.set(host, platform);
  return platform;
}

/** The platform a CMS config names (`base_url: https://signin[-dev].ferst.co.uk`), if any. */
export function platformOf(cmsConfig: string): Platform | null {
  const base = /^\s*base_url:\s*["']?([^"'\s]+)/m.exec(cmsConfig)?.[1] ?? '';
  if (/^https:\/\/signin-dev\.ferst\.co\.uk\/?$/.test(base)) return 'dev';
  if (/^https:\/\/signin\.ferst\.co\.uk\/?$/.test(base)) return 'prod';
  return null;
}

/**
 * The members service of the site's platform. Without it to go by, the address decides: test copies
 * and previews (dev., stage., a deployment's own hash) talk to the dev service, everything else to
 * production.
 */
export function membersBaseFor(host: string, platform: Platform | null = null): string {
  const dev = platform ? platform === 'dev' : /^(dev|stage|[0-9a-f]{8})\.[^.]+\.pages\.dev$/.test(host);
  return dev ? 'https://members-dev.ferst.co.uk' : 'https://members.ferst.co.uk';
}

/** The request to send the members service for a `/ferst-api/*` request to the site. */
export function membersRequest(request: Request, env: Env = {}, platform: Platform | null = null): { url: string; init: RequestInit } {
  const url = new URL(request.url);
  const target = new URL(env.FERST_MEMBERS_BASE ?? membersBaseFor(url.host, platform));
  // Set the path on the service's own address rather than resolving it against that address: a
  // path like `/ferst-api//elsewhere.example/` must never turn into another host (and take the
  // visitor's cookie with it).
  target.pathname = url.pathname.replace(/^\/ferst-api(?=\/|$)/, '') || '/';
  target.search = url.search;

  const headers = new Headers(request.headers);
  headers.delete('Host');
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') ?? '');

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  return {
    url: target.toString(),
    init: { method: request.method, headers, body: hasBody ? request.body : null, redirect: 'manual' },
  };
}
