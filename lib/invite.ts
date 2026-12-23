/**
 * Invite links: https://zox.samkiel.tech/ref?=sam, where "sam" is the inviter's
 * SAMKIEL ID username. The public /ref page reads the code and opens the
 * chat with a first message the backend recognises.
 *
 * The backend owns the rules (zox: src/account/referrals.ts). This file
 * mirrors two of them, and tests/invite.test.mjs fails if they drift apart.
 * No imports, so the tests can load this file as it is.
 */

/** SAMKIEL ID usernames: 3 to 20 letters, digits or underscores, lowercase. */
const USERNAME = /^[a-z0-9_]{3,20}$/;

/** The query keys an invite code may arrive under. The link the dashboard shows uses the first: "?=sam". */
const CODE_KEYS = ["", "u", "ref", "code"] as const;

/**
 * The invite code in a page address's query ("?=sam"), or null when there
 * is none or it is not a username. The result is safe to show and to send.
 */
export function inviteCodeFrom(search: string): string | null {
  const query = new URLSearchParams(search);
  for (const key of CODE_KEYS) {
    const code = (query.get(key) ?? "").trim().replace(/^@/, "").toLowerCase();
    if (USERNAME.test(code)) return code;
  }
  return null;
}

/** The first message that carries an invite code to Zox. The backend reads it back word for word. */
export const inviteMessage = (username: string) => `Hi Zox, my invite code is ${username}`;

/** The attribute inviteScript finds the invite page's chat links by. */
const CHAT_LINK_MARK = "data-invite-chat";

/**
 * Props for every chat link the invite page shows: its own button, the
 * header's two and the footer's chip. The attribute is how inviteScript
 * finds them. That script gives them a new address before React starts, so
 * React is told that the difference from the server's markup is meant.
 */
export const INVITE_CHAT_LINK = { [CHAT_LINK_MARK]: "", suppressHydrationWarning: true } as const;

/** A value written out as script source. "<" becomes an escape, so nothing in it can close the script tag early. */
const inScript = (value: unknown) => (value instanceof RegExp ? String(value) : JSON.stringify(value)).replace(/</g, "\\u003c");

/**
 * The text of a small script that the invite page runs inline.
 *
 * The page is static, so its chat links leave the server pointing at the
 * plain chat, and React puts the invite on them only once it has started
 * (components/marketing/useInviteChat.ts). A tap before that would open the
 * chat with no code, and nobody would learn that the invite was dropped.
 * The browser runs this script while it is still reading the page, which
 * closes that gap. It reads the code from the address by the same rule as
 * inviteCodeFrom and, when there is one, points every marked link at
 * `chatUrl` with the first message filled in: the address the page builds
 * after React has started. It does that straight away, and once more when
 * the whole document has been read, because the footer comes after the
 * script. It never throws, and without a usable code it changes nothing.
 *
 * It is built from the constants above, and tests/invite.test.mjs runs it
 * against the same addresses as inviteCodeFrom, so the two cannot drift.
 */
export function inviteScript(chatUrl: string): string {
  // The first message as script source, with the code (c) where the username goes.
  const message = inviteMessage("\0").split("\0").map((part) => inScript(part)).join("+c+");
  return (
    `(function(){try{var q=new URLSearchParams(location.search),u=${inScript(USERNAME)},c;` +
    `${inScript(CODE_KEYS)}.some(function(k){var v=(q.get(k)||"").trim().replace(/^@/,"").toLowerCase();return u.test(v)&&(c=v,true)});` +
    `if(!c)return;var h=${inScript(chatUrl)}+"?text="+encodeURIComponent(${message}),` +
    `f=function(){try{document.querySelectorAll("a[${CHAT_LINK_MARK}]").forEach(function(a){a.setAttribute("href",h)})}catch(e){}};` +
    `f();document.addEventListener("DOMContentLoaded",f)}catch(e){}})()`
  );
}
