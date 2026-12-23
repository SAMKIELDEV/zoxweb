"use client";

import type { ReactNode } from "react";
import { INVITE_CHAT_LINK } from "@/lib/invite";
import { useInviteChat } from "./useInviteChat";

interface FooterChatLinkProps {
  /** The plain chat, which is where the link leads on every page but the invite page. */
  href: string;
  /** The link holds only a mark, so this is its name. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * The footer's link to the chat with Zox. On the invite page it carries
 * the invite code, like every other chat link there (useInviteChat): a
 * visitor who taps this one must not lose the invite. Everywhere else it
 * opens the plain chat. It is a client component of its own so that the
 * footer around it stays a server one.
 */
export function FooterChatLink({ href, label, className, children }: FooterChatLinkProps) {
  const { chatLink } = useInviteChat();
  return (
    <a {...INVITE_CHAT_LINK} href={chatLink ?? href} target="_blank" rel="noreferrer" aria-label={label} className={className}>
      {children}
    </a>
  );
}
