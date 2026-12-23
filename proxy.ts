import { CANONICAL_DOMAIN, TENANT_HEADER } from '@/lib/tenancy/config';
import { parseHost } from '@/lib/tenancy/host';
import { rootOrigin, tenantOrigin } from '@/lib/tenancy/origin';
import { TENANT_ROUTE_PREFIX, tenantRoute } from '@/lib/tenancy/paths';
import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isProduction = process.env.NODE_ENV === 'production';

const isInternalRoute = (pathname: string) =>
  pathname === TENANT_ROUTE_PREFIX || pathname.startsWith(`${TENANT_ROUTE_PREFIX}/`);

/** The tenant of an internal route (`/s/acme/home` -> `acme`). */
const getRouteTenant = (pathname: string) =>
  isInternalRoute(pathname) ? (pathname.split('/')[2] ?? null) : null;

const isPathnameProtected = (pathname: string) => {
  const pathSegments = pathname.split('/').filter(Boolean);

  // `/s/<tenant>` (the tenant root) is the public page
  if (pathSegments[0] !== 's' || pathSegments.length === 2) {
    return false;
  }

  // Everything under `/s/<tenant>/share` is for visitors: share pages and recipients'
  // personal links. A path with no page there is a 404, not a login. The segment must
  // match exactly: the members-only route is `/share-pages`.
  if (pathSegments[2] === 'share') {
    return false;
  }

  return true;
};

const notFound = () => new NextResponse('Not found', { status: 404 });

export default clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith('/api/webhooks/clerk')) {
    return NextResponse.next();
  }

  const host = request.headers.get('host') ?? '';
  const context = parseHost(host);

  switch (context.kind) {
    case 'alias': {
      const subdomain = context.subdomain ? `${context.subdomain}.` : '';

      return NextResponse.redirect(
        `https://${subdomain}${CANONICAL_DOMAIN}${pathname}${search}`,
        308,
      );
    }
    case 'reserved':
      if (context.subdomain === 'www') {
        return NextResponse.redirect(`${rootOrigin()}${pathname}${search}`, 308);
      }

      return notFound();
    case 'invalid':
      return notFound();
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(TENANT_HEADER);

  let internalPathname = pathname;
  let rewriteTo: string | null = null;

  if (context.kind === 'tenant') {
    if (isInternalRoute(pathname)) {
      return notFound();
    }

    if (!/^\/(api|trpc|__clerk)(\/|$)/.test(pathname)) {
      internalPathname = tenantRoute(context.slug, pathname === '/' ? '' : pathname);
      rewriteTo = internalPathname;
    }
  } else if (context.kind === 'root' && isProduction && isInternalRoute(pathname)) {
    return notFound();
  }

  const tenantSlug =
    context.kind === 'tenant' ? context.slug : getRouteTenant(internalPathname);

  if (tenantSlug) {
    requestHeaders.set(TENANT_HEADER, tenantSlug);
  }

  if (isPathnameProtected(internalPathname)) {
    if (context.kind === 'tenant') {
      const { userId: clerkUserId } = await auth();

      if (!clerkUserId) {
        const loginUrl = new URL('/login', rootOrigin());
        loginUrl.searchParams.set(
          'redirect_url',
          `${tenantOrigin(context.slug)}${pathname}${search}`,
        );

        return NextResponse.redirect(loginUrl);
      }
    } else {
      await auth.protect();
    }
  }

  if (rewriteTo) {
    const url = request.nextUrl.clone();
    url.pathname = rewriteTo;

    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }

  // Pass through without session update to keep middleware Edge-compatible
  return NextResponse.next({ request: { headers: requestHeaders } });
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
    // Always run for Clerk-specific frontend API routes
    '/__clerk/(.*)',
  ],
};
