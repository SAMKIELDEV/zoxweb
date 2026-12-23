/**
 * Which account requests the dashboard passes on to the backend, and the
 * rules that go with them (lib/server.ts applies these). No imports, so
 * the tests can load this file as it is.
 */

const TRANSACTION_PATH = /^\/payments\/transactions\/[A-Za-z0-9_-]{1,64}$/;

/** What the pages read: the account, usage, packages, and the Referrals, Help and Privacy & data pages. */
const GET_PATHS: readonly string[] = [
  "",
  "/usage",
  "/usage/times",
  "/payments/packages",
  "/referrals",
  "/support",
  "/export",
  "/export/messages",
  "/export/usage",
];

/** What the pages change: the WhatsApp link, a checkout, a help request, deleting data. */
const POST_PATHS: readonly string[] = ["/link-code", "/unlink", "/payments/checkout", "/support", "/delete"];

/** True for a request the backend should see. Anything else is answered 404 here. */
export function accountRequestAllowed(method: string, suffix: string): boolean {
  if (method === "GET") return GET_PATHS.includes(suffix) || TRANSACTION_PATH.test(suffix);
  return method === "POST" && POST_PATHS.includes(suffix);
}

/** The data export's two long lists, which come a page at a time. */
const EXPORT_LISTS: readonly string[] = ["/export/messages", "/export/usage"];

/** True for a request that takes the export's page cursor as its query. */
export function isExportPage(suffix: string): boolean {
  return EXPORT_LISTS.includes(suffix);
}

/**
 * The header the dashboard's own script puts on every call
 * (lib/api/client.ts), and the value it carries. A page on another site
 * cannot send it: an image, a link or a form sets no headers of its own,
 * and a script that adds one makes the browser ask this server first, which
 * this app never answers with a yes.
 */
export const DASHBOARD_HEADER = "X-Zox-Dashboard";
export const DASHBOARD_HEADER_VALUE = "1";

/**
 * True for a read that is refused unless it carries the header above. The
 * session cookies travel with requests from any site, and the data export
 * is not a read to leave open to them: /export tells the person on WhatsApp
 * that their data was downloaded (when it can reach them), and all three
 * gather a lot of data.
 */
export function needsDashboardHeader(method: string, suffix: string): boolean {
  return method === "GET" && (suffix === "/export" || isExportPage(suffix));
}

/** How long to wait for the backend, in ms. A checkout, the data export and deleting data get longer. */
export function accountRequestTimeout(suffix: string): number {
  return ["/payments/checkout", "/export", "/delete", ...EXPORT_LISTS].includes(suffix) ? 45_000 : 15_000;
}

/** A page cursor for the data export's lists, exactly as the backend writes it. */
export const EXPORT_CURSOR =
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The query passed on for one page of an export list: `before`, and nothing
 * else. Null means `before` is not a cursor; that request is
 * refused, since passing it on without one would return the first page again.
 */
export function exportPageQuery(before: string | null): string | null {
  if (before === null) return "";
  return EXPORT_CURSOR.test(before) ? `?${new URLSearchParams({ before })}` : null;
}
