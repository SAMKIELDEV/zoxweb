/**
 * The data export's two long lists (chat history and usage) come a page at
 * a time, newest first. This file gathers one of them whole: it asks for
 * page after page, asks again for a page that failed through no fault of
 * the request, and says whether the list it hands back is complete.
 * lib/api/account.ts gives it the request to make.
 * No imports, so the tests can load this file as it is
 * (tests/export-list.test.mjs).
 */

/** The most pages of one list a download asks for: far more than the backend keeps. */
export const EXPORT_MAX_PAGES = 400;

/** How many times one page is asked for before the download gives up on it. */
export const PAGE_ATTEMPTS = 3;

/** The wait before a page is asked for again, in ms: this long after its first failure, twice as long after its second. */
export const PAGE_RETRY_WAIT_MS = 1500;

/** The status of a request that never got an answer (NETWORK_ERROR in lib/api/client.ts). */
export const NO_ANSWER = 0;

/** One page of a list, newest first. `next` asks for the page after it; null means that was the last. */
export interface ListPage<Row> {
  rows: Row[];
  next: string | null;
}

export interface ExportListOptions<Row> {
  /** Asks for one page: the newest when `before` is null, otherwise the page after that cursor. */
  readPage: (before: string | null) => Promise<ListPage<Row>>;
  /** The status a failed request carries: NO_ANSWER when it never got one, null when the failure is not a request's. */
  statusOf: (error: unknown) => number | null;
  /** Hears how many rows have arrived so far, after each page. If it throws, no more pages are asked for. */
  onPage?: (received: number) => void;
  /** Waits that many ms before a page is asked for again. The tests pass one that does not sleep. */
  wait?: (ms: number) => Promise<void>;
  /** The most pages to ask for. */
  maxPages?: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * One page, asked for up to PAGE_ATTEMPTS times. Asking again is safe: a
 * page is a plain read by cursor, so the same rows come back. It is only
 * worth doing when the failure says nothing about the request itself: no
 * answer at all, or the server's own trouble (5xx). A 4xx is an answer (not
 * signed in, a closed account, a number linked too recently, a cursor that
 * is not one) and asking again would get the same one, so it is thrown at once.
 */
async function readPatiently<Row>(
  read: () => Promise<ListPage<Row>>,
  statusOf: (error: unknown) => number | null,
  wait: (ms: number) => Promise<void>,
): Promise<ListPage<Row>> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      const status = statusOf(error);
      const worthAsking = status === NO_ANSWER || (status !== null && status >= 500);
      if (!worthAsking || attempt >= PAGE_ATTEMPTS) throw error;
      await wait(PAGE_RETRY_WAIT_MS * attempt);
    }
  }
}

/**
 * One list, whole, in the order it was written (oldest first). `complete`
 * is false when the list was cut short: the page limit ran out, or a page
 * that was promised rows came back with none. Throws what the request
 * threw when a page could not be read, or what `onPage` threw.
 */
export async function exportList<Row>({
  readPage,
  statusOf,
  onPage,
  wait = sleep,
  maxPages = EXPORT_MAX_PAGES,
}: ExportListOptions<Row>): Promise<{ rows: Row[]; complete: boolean }> {
  const newestFirst: Row[] = [];
  let before: string | null = null;
  let complete = false;
  for (let page = 0; page < maxPages && !complete; page++) {
    const cursor: string | null = before;
    const chunk: ListPage<Row> = await readPatiently(() => readPage(cursor), statusOf, wait);
    // Every page asked for was promised rows: the first by the list's
    // count, each later one by the `next` before it. An empty one means
    // those rows can no longer be read (the backend answers so once the
    // number is unlinked or its data deleted, which can happen while a list
    // is being gathered), so the list ends here and is not complete.
    if (chunk.rows.length === 0) break;
    newestFirst.push(...chunk.rows);
    onPage?.(newestFirst.length);
    before = chunk.next;
    complete = before === null;
  }
  return { rows: newestFirst.reverse(), complete };
}
