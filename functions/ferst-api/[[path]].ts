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
}

interface Context {
  request: Request;
  env: Env;
}

export const onRequest = async ({ request, env }: Context): Promise<Response> => {
  const { url, init } = membersRequest(request, env);
  return fetch(url, init);
};

/** Test copies and preview deployments talk to the dev service; everything else to production. */
export function membersBaseFor(host: string): string {
  return /^(dev|stage|[0-9a-f]{8})\.[^.]+\.pages\.dev$/.test(host)
    ? 'https://members-dev.ferst.co.uk'
    : 'https://members.ferst.co.uk';
}

/** The request to send the members service for a `/ferst-api/*` request to the site. */
export function membersRequest(request: Request, env: Env = {}): { url: string; init: RequestInit } {
  const url = new URL(request.url);
  const target = new URL(env.FERST_MEMBERS_BASE ?? membersBaseFor(url.host));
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
