import type { Metadata } from "next";
import { HERO } from "@/components/marketing/content";
import { InviteAction, InviteScript } from "@/components/marketing/InviteAction";
import { container, headingTracking } from "@/components/marketing/Section";
import { cn } from "@/lib/cn";
import { OPEN_GRAPH_IMAGE, SITE_NAME, TWITTER_IMAGE, WHATSAPP_URL } from "@/lib/site";

const title = "You’re invited to Zox";
/** What Zox is, in the landing page's own words, so the two cannot disagree. */
const description = HERO.subtitle;

// Every invite link is this one page under a different query ("/ref?=sam"),
// so it stays out of search: noindex here, no line in the sitemap, and no
// disallow in robots.ts, which would stop a crawler from reading the tag.
// It sets no canonical and no openGraph url: either one tells an app that
// previews a shared link that the real address is "/ref", and some then
// drop the invite code. The preview images are named again because a page
// that sets openGraph or twitter replaces what it inherits.
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: SITE_NAME, title, description, images: [OPEN_GRAPH_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [TWITTER_IMAGE] },
};

/**
 * Where an invite link lands (https://zox.samkiel.tech/ref?=sam). Static: it
 * takes no props, reads no session and fetches nothing, so one build
 * serves every invite. The code in the address is read in the browser, by
 * InviteAction, which also holds the page's one button.
 *
 * InviteAction knows the code only once React has started. The inline
 * script after it does not wait: the browser runs it while it reads the
 * page, and it puts the invite on every chat link (this button, the
 * header's, the footer's), so a tap in the first moments still carries the
 * code. With no WhatsApp number configured there is no chat to point at,
 * so there is no script.
 */
export default function InvitePage() {
  return (
    <div className={cn(container, "py-12 md:py-16")}>
      <header className="mb-10 max-w-[68ch]">
        <h1 className={cn("font-display text-title font-semibold text-ink", headingTracking)}>{title}</h1>
        <p className="mt-3 text-base text-ink-2">{description}</p>
      </header>

      <InviteAction />
      {WHATSAPP_URL ? <InviteScript chatUrl={WHATSAPP_URL} /> : null}
    </div>
  );
}
