import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { NOT_FOUND_PAGE } from "./lib/not-found-page";
import { SECURITY_HEADERS } from "./lib/security-headers";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Tolak permintaan bot pemindai (wp-login.php, .env, .git, dll.) sebelum menyentuh SSR.
 * Situs ini hanya punya halaman GET dan server function, jadi sisanya pasti bukan pengunjung.
 */
const SCANNER_PATH =
  /\.(?:php\d?|aspx?|jsp|cgi|env|ini|sql|bak|old|zip|gz|tar|rar|ya?ml|log)(?:$|[/.])|\/\.(?!well-known\/)|^\/(?:wp-|wordpress|phpmyadmin|cgi-bin)/i;

function rejectEarly(request: Request): Response | undefined {
  const { pathname } = new URL(request.url);
  if (SCANNER_PATH.test(pathname)) return new Response("Not Found", { status: 404 });
  const isRead = request.method === "GET" || request.method === "HEAD";
  if (!isRead && !pathname.startsWith("/_serverFn")) {
    return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }
  return undefined;
}

type AssetsBinding = { fetch: (request: Request) => Promise<Response> };

/**
 * Halaman yang tidak punya HTML statis dijawab tanpa merender React di Worker: detail
 * berita memakai kerangka `_shell.html` (dirender di browser), alamat lain mendapat 404.
 * Aman karena SSR di situs ini memang tidak pernah memuat data berita. Halaman baru
 * otomatis ikut di-prerender, jadi tidak perlu didaftarkan di sini — kecuali rute dengan
 * parameter (`$...`) atau rute server.
 */
async function serveStatic(request: Request): Promise<Response | undefined> {
  const { pathname, origin } = new URL(request.url);
  if (pathname === "/sitemap.xml" || pathname.startsWith("/_serverFn")) return undefined;

  // Kosong saat dev & prerender: di sana SSR biasa yang dipakai.
  const assets = (
    request as Request & { runtime?: { cloudflare?: { env?: { ASSETS?: AssetsBinding } } } }
  ).runtime?.cloudflare?.env?.ASSETS;
  if (!assets) return undefined;

  const html = { "content-type": "text/html; charset=utf-8" };
  if (!/^\/informasi\/berita\/[^/]+\/?$/.test(pathname)) {
    return new Response(NOT_FOUND_PAGE, { status: 404, headers: html });
  }
  const shell = await assets.fetch(new Request(`${origin}/_shell`));
  if (!shell.ok) return undefined;
  return new Response(shell.body, {
    headers: { ...html, "cache-control": "public, max-age=0, must-revalidate" },
  });
}

async function handle(request: Request, env: unknown, ctx: unknown): Promise<Response> {
  const early = rejectEarly(request) ?? (await serveStatic(request));
  if (early) return early;
  const handler = await getServerEntry();
  return normalizeCatastrophicSsrResponse(await handler.fetch(request, env, ctx));
}

/** routeRules Nitro tidak menambahkan header ke respons error, jadi dipasang di sini juga. */
function withSecurityHeaders(response: Response): Response {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) secured.headers.set(name, value);
  return secured;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      return withSecurityHeaders(await handle(request, env, ctx));
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
