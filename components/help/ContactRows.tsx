import type { ReactNode } from "react";
import { TextLink, textLinkClass } from "@/components/ui/TextLink";
import { cn } from "@/lib/cn";
import { CONTACT_PHONE, DISPUTES_EMAIL, OPERATOR, REGISTERED_ADDRESS, SUPPORT_EMAIL } from "@/lib/contact";
import { WHATSAPP_URL } from "@/lib/site";

/**
 * A link in a row: on its own line and never wider than its row. The
 * padding above and below makes it at least 44px tall, so it is easy to tap.
 */
const rowLink = "flex min-h-11 w-fit max-w-full items-center py-3";

/** A value that is plain text takes a link's padding, so every label sits the same distance from what it names. */
const rowText = "block py-3 wrap-break-word";

interface ContactRow {
  label: string;
  value: ReactNode;
}

/** A mailto link. An address is one unbroken run, so it breaks wherever the line ends. */
function emailLink(address: string): ReactNode {
  return (
    <a href={`mailto:${address}`} className={cn(textLinkClass, rowLink, "break-all")}>
      {address}
    </a>
  );
}

/** Only the ways that are configured. An unset value is left out, never shown blank. */
function contactRows(): ContactRow[] {
  const rows: ContactRow[] = [];
  if (SUPPORT_EMAIL) rows.push({ label: "Support email", value: emailLink(SUPPORT_EMAIL) });
  // Named as the public Contact page names it. This address is for a
  // complaint someone wants formally reviewed. A payment problem goes to
  // support, as the Refund Policy says, so the label does not say "payment".
  if (DISPUTES_EMAIL) rows.push({ label: "Disputes", value: emailLink(DISPUTES_EMAIL) });
  if (CONTACT_PHONE) {
    rows.push({
      label: "Phone",
      value: (
        <a href={CONTACT_PHONE.href} className={cn(textLinkClass, rowLink, "tabular-nums")}>
          {CONTACT_PHONE.display}
        </a>
      ),
    });
  }
  if (REGISTERED_ADDRESS) {
    rows.push({
      label: "Registered address",
      value: (
        <span className={rowText}>
          {OPERATOR.name}, {REGISTERED_ADDRESS}
        </span>
      ),
    });
  }
  if (WHATSAPP_URL) {
    rows.push({
      label: "WhatsApp",
      value: (
        <TextLink href={WHATSAPP_URL} external className={rowLink}>
          Message Zox
        </TextLink>
      ),
    });
  }
  return rows;
}

/**
 * Other ways to reach the people behind Zox: the support and disputes
 * emails, the phone number, the registered address and the WhatsApp chat.
 * Every value comes from the environment (lib/contact.ts, lib/site.ts), so
 * no address or number is written here. One that is not set is left out,
 * and with none set the whole section is. Each row puts its label above its
 * value, which holds in the 18rem side column as well as on a phone.
 */
export function ContactRows() {
  const rows = contactRows();
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="help-contact-heading">
      <h2 id="help-contact-heading" className="mb-4 text-lg font-semibold text-ink">
        Contact
      </h2>
      <dl className="divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <div key={row.label} className="pt-4 pb-1">
            <dt className="text-sm text-ink-2">{row.label}</dt>
            <dd className="text-sm text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
