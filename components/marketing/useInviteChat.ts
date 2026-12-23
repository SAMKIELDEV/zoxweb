"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { inviteCodeFrom, inviteMessage } from "@/lib/invite";
import { whatsAppLinkWithText } from "@/lib/site";

/** The public page an invite link lands on. */
export const INVITE_PATH = "/ref";

export interface InviteChat {
  /**
   * The inviter's username from the address ("/ref?=sam"). Undefined until
   * the address has been read; null when the page is not the invite page or
   * its address holds no usable code.
   */
  code: string | null | undefined;
  /** The one message the backend reads a code from. Null without a code. */
  message: string | null;
  /** The chat with that message filled in. Null without a code, and with no WhatsApp number configured. */
  chatLink: string | null;
}

/**
 * The invite a visitor arrived on, for every chat link on the invite page
 * (its own button, the header's two and the footer's chip), so none of them
 * opens the chat without the code. The page is static, so the address is
 * read in the browser after the first render: until then, and on every
 * other page, this hook has no invite to give.
 *
 * The links do not wait for it. When the page is loaded, its inline script
 * (inviteScript in lib/invite.ts) puts the same address on them, by the
 * same rule, before React starts. This hook is what holds from then on:
 * after mount React writes that address again, and when the visitor moves
 * on to another page it writes the plain chat back.
 */
export function useInviteChat(): InviteChat {
  const pathname = usePathname();
  const [code, setCode] = useState<string | null | undefined>(undefined);

  // After mount, so the browser's first render is the server's markup.
  useEffect(() => {
    setCode(pathname === INVITE_PATH ? inviteCodeFrom(window.location.search) : null);
  }, [pathname]);

  const message = code ? inviteMessage(code) : null;
  return { code, message, chatLink: message ? whatsAppLinkWithText(message) : null };
}
