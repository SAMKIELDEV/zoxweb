"use client";

import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { INVITE_CHAT_LINK, inviteScript } from "@/lib/invite";
import { START_CHAT } from "@/lib/site";
import { WhatsAppIcon } from "./BrandIcons";
import { HERO } from "./content";
import { useInviteChat } from "./useInviteChat";

/**
 * The lines under the button once the invite is known: the message, in
 * quotes so the visitor knows it when WhatsApp shows it, what sending it
 * brings, and who an invite counts for. `prefilled` is false when no
 * WhatsApp number is configured: the button cannot carry the message then,
 * so the line asks for it to be sent by hand.
 *
 * The page is static and cannot know whether this code is still good or
 * what an invite pays today, so it promises no bonus. Zox's reply to the
 * message does: it names the bonus, or says the code is not active.
 */
function InviteNote({ message, prefilled }: { message: string; prefilled: boolean }) {
  const quoted = <span className="font-medium text-ink">&ldquo;{message}&rdquo;</span>;

  return (
    <>
      <p className="wrap-break-word text-ink-2">
        {prefilled ? (
          <>WhatsApp opens with this message ready: {quoted}. Send it as it is, and Zox replies with what the invite adds to your first top-up.</>
        ) : (
          <>Send Zox this message as it is: {quoted}. Zox replies with what the invite adds to your first top-up.</>
        )}
      </p>
      <p className="mt-1 text-sm text-ink-2">An invite only counts if you&rsquo;re new to Zox.</p>
    </>
  );
}

/**
 * The invite page's one action: who sent the invite, the chat button, and
 * what pressing it does.
 *
 * The page is static, so the code in the address ("/ref?=sam") is read in
 * the browser, after the first render (useInviteChat, which the header's
 * chat buttons and the footer's chat link share, so they carry the code
 * too). States:
 * - Before that: the button with no lines around it. The page's inline
 *   script (inviteScript in lib/invite.ts) has already put a real code on
 *   its address, so a tap this early still carries the invite. For a
 *   visitor without script it stays the plain chat button: it still opens
 *   the chat, it just carries no code.
 * - A real code: "@sam invited you to Zox." above the button, which opens
 *   WhatsApp with the one message the backend reads a code from, and
 *   InviteNote under it. With no WhatsApp number configured the button goes
 *   to sign-in, like every other chat button.
 * - No code, or one that is not a username: one line says so, and the
 *   plain chat button stays.
 *
 * The button is a link, never a click handler, so it works before React
 * has started; only its address changes. Room for the lines is held from
 * the start, so nothing moves when they arrive. The username comes from
 * the address: it is shown as text only, and only once inviteCodeFrom has
 * checked it.
 */
export function InviteAction() {
  const { code, message, chatLink } = useInviteChat();

  let status: string | null = null;
  if (code) status = `@${code} invited you to Zox.`;
  else if (code === null) status = "This invite link has no code. You can still start chatting.";

  return (
    <div className="flex max-w-[68ch] flex-col items-start gap-5">
      {/* In the page from the start, so a screen reader announces the line
          when it arrives. Its room is held too, so the button stays put:
          two lines on phones, where the longer lines wrap, and one from
          640px. A line that needs only one of the two sits on the lower,
          next to the button it belongs to. */}
      <p
        aria-live="polite"
        className={cn(
          "flex min-h-[2lh] flex-col justify-end text-lead wrap-break-word sm:min-h-lh",
          code ? "font-medium text-ink" : "text-ink-2",
        )}
      >
        {status}
      </p>

      <ButtonLink
        {...INVITE_CHAT_LINK}
        href={chatLink ?? START_CHAT.href}
        external={START_CHAT.external}
        variant="primary"
        size="lg"
        shape="pill"
        className="shadow-cta"
      >
        <WhatsAppIcon />
        {HERO.primary}
      </ButtonLink>

      {/* Holds the height of InviteNote (up to six lines on phones, four from 640px, for all but the longest names), so the footer stays put too. */}
      <div className="min-h-[6lh] text-base sm:min-h-[4lh]">
        {message ? <InviteNote message={message} prefilled={chatLink !== null} /> : null}
      </div>
    </div>
  );
}

/**
 * The invite page's inline script (inviteScript in lib/invite.ts), which
 * puts the invite on the page's chat links while the browser is still
 * reading the page, before React has started. `chatUrl` is the plain chat.
 *
 * It has to run once, when the page is loaded, and the tag in the server's
 * markup does that. In the browser the tag is marked as plain text instead:
 * React never runs a script it creates there (which it does when a visitor
 * comes back to this page without a full load), and in development it
 * complains about one. useInviteChat fills the invite in on that visit.
 * This is the helper from Next's guide on preventing a flash before
 * hydration.
 */
export function InviteScript({ chatUrl }: { chatUrl: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: inviteScript(chatUrl) }}
    />
  );
}
