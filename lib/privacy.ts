/**
 * Privacy & data: the backend's rules the page has to say out loud. The
 * backend owns and enforces every one of them; this file only lets the page
 * name them. tests/backend-parity.test.mjs fails if a number here differs
 * from the backend's.
 * No imports, so the tests can load this file as it is.
 */

/**
 * For the first hours after a WhatsApp number is linked, the dashboard can
 * neither download that number's data nor delete it. A link takes only four
 * letters sent from the number, which a person could be talked into
 * sending, and the wait gives them time to notice and unlink (zox:
 * LINK_SETTLE_HOURS in src/account/linking.ts, answered as 423).
 */
export const LINK_SETTLE_HOURS = 24;

/**
 * Deleting is refused while a payment started within this many hours has
 * not finished, because it could still settle into a wallet that is gone
 * (zox: eraseUserData in src/account/erasure.ts, answered as 409). A
 * checkout that is opened and never paid counts for all of those hours,
 * so the page names them.
 */
export const PENDING_PAYMENT_HOURS = 24;

/**
 * Deleting leaves the purchase records, and with them each notice a payment
 * provider sent about a payment, which can hold the buyer's name, email
 * address and phone number. Once a notice has been processed and is this
 * many days old, the backend cuts it down to the payment details (zox: the
 * default of PAYMENT_PAYLOAD_RETENTION_DAYS in src/config/env.ts, applied
 * by src/runtime/retention.ts). The test can only compare defaults: a
 * deployment that sets another number of days, or switches the retention
 * job off (RETENTION_ENABLED), has to change this number and the sentences
 * that use it, in the delete note and the Privacy Policy.
 */
export const PAYMENT_NOTICE_DAYS = 90;

/**
 * Deleting keeps a scrambled marker of the number for this many hours at
 * most, so that messaging again does not bring the day's free credits back
 * early (zox: MAX_WAIT_MS in src/billing/grantMarker.ts).
 */
export const GRANT_MARKER_HOURS = 24;
