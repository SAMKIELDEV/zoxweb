import type { Metadata } from "next";
import Link from "next/link";
import { ContactLines, hasContactLines } from "@/components/marketing/ContactLines";
import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";
import { OPERATOR, REGISTERED_ADDRESS } from "@/lib/contact";
import { GRANT_MARKER_HOURS, LINK_SETTLE_HOURS, PAYMENT_NOTICE_DAYS } from "@/lib/privacy";
import { OPEN_GRAPH_IMAGE, SITE_NAME, TWITTER_IMAGE } from "@/lib/site";

const title = "Privacy Policy";
const description = "What Zox collects, why, who it goes to, how long we keep it, and your rights under Nigerian law.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/privacy" },
  openGraph: { type: "website", url: "/privacy", siteName: SITE_NAME, title: `${title} | ${SITE_NAME}`, description, images: [OPEN_GRAPH_IMAGE] },
  twitter: { card: "summary_large_image", title: `${title} | ${SITE_NAME}`, description, images: [TWITTER_IMAGE] },
};

/** Change this whenever the text below changes. */
const UPDATED = "2026-12-23";

/**
 * The services that receive personal data, as found in the backend and
 * website code (their API calls, SDKs and settings) on the date above.
 * Add one here before the code starts sending it data. Which of them work for
 * us and which are public services is said in the text above the list.
 */
const PROCESSORS: { name: string; does: string; data: string }[] = [
  { name: "Meta (WhatsApp Business Platform)", does: "Carries every message between you and Zox.", data: "Your WhatsApp number, messages, voice notes, files and images, and Zox's replies. Our team's own tools run on WhatsApp too, so an account or help request we look up passes through it." },
  { name: "Groq", does: "Runs the AI models that write replies, read images and transcribe voice notes.", data: "Your messages, recent conversation, text taken from PDFs and video transcripts, images and voice notes. Also the name Zox calls you by and your account details (plan, credits, usage totals, last purchase, and whether a SAMKIEL ID is linked), so Zox can answer questions about them." },
  { name: "Tavily", does: "Web search.", data: "The search query Zox writes from your message." },
  { name: "FreeAPI.pro", does: "Fetches media from social media links, makes images, and speaks voice replies.", data: "The links you ask Zox to download, your image descriptions, and the text of replies Zox speaks, which can include your name." },
  { name: "The social network a link comes from, such as Instagram, TikTok or Facebook", does: "Shows Zox the public post behind the link, and its photos and videos.", data: "The link you send." },
  { name: "instagramfix.com, uuinstagram.com and eeinstagram.com", does: "Public Instagram viewers run by volunteers. They fetch a post when Instagram itself does not show it.", data: "The code of the Instagram post you ask Zox to download." },
  { name: "Reference sources: OpenAlex, Crossref, Open Library, Wikipedia, Free Dictionary API, Datamuse, math.js, Frankfurter, World Bank and Nager.Date", does: "Quick lookups: papers, citations, books, encyclopedia summaries, word meanings, sums, exchange rates, country statistics and public holidays.", data: "The word, sum, title, author, DOI or ISBN, topic, currencies, country or date Zox looks up for you." },
  { name: "FxTwitter", does: "Fetches media from X (Twitter) links and searches public X posts.", data: "The X links you ask Zox to download, and the search terms Zox writes when you ask what people are saying on X." },
  { name: "YouTube", does: "Provides video transcripts for summaries.", data: "The video link you send." },
  { name: "Supadata and Cloudflare", does: "Backups: Supadata may provide a video transcript when YouTube does not, and Cloudflare may make an image when FreeAPI.pro cannot.", data: "The video link you send, or your image description." },
  { name: "Paystack", does: "Takes payments in naira.", data: "Your email address, the amount, and the card or bank details you enter on Paystack's page." },
  { name: "Bachs", does: "Takes payments in US dollars and gives the naira exchange rate.", data: "Your name and email address, the amount, and the card details you enter on Bachs's page." },
  { name: "Neon", does: "Hosts our database.", data: "Everything we keep, as listed in this policy." },
  { name: "Render", does: "Hosts the Zox service that answers your messages.", data: "Everything Zox processes, while it processes it. Messages and download requests stay in its queue for up to 7 days." },
  { name: "Vercel", does: "Hosts this website and the dashboard.", data: "Your visits to the website and dashboard, and the requests the dashboard makes for you with their answers, while they pass through. That includes your data file when you download it and what you write in a help request." },
  { name: "Telegram", does: "Delivers alerts to our team: errors, completed purchases, changes we make to an account, and a notice when a help request arrives.", data: "Internal account, request and purchase IDs. For an error: a description of it, and the last four digits of a WhatsApp number when it involves one. For a completed purchase: its time, credits, amount, currency and payment provider. For a change we make to an account: what changed and why. For a help request: its topic and whether a WhatsApp number is linked. Never message content or what you wrote in a help request." },
];

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    content: (
      <>
        <p>
          {OPERATOR.name} ({OPERATOR.registration}), a company registered in {OPERATOR.country}, runs Zox and decides how
          and why your personal data is used. Under the Nigeria Data Protection Act 2023 that makes us the data
          controller.
          {REGISTERED_ADDRESS ? ` Our registered address is ${REGISTERED_ADDRESS}.` : null}
        </p>
        <p>
          This policy covers Zox on WhatsApp, this website and the Zox dashboard. Signing in uses SAMKIEL ID, the
          sign-in shared by SAMKIEL products, which keeps your name, email address and password. This policy covers
          what Zox receives from it.
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    content: (
      <>
        <h3>When you message Zox</h3>
        <ul>
          <li>
            <strong>Your WhatsApp number</strong>, which identifies your account, your{" "}
            <strong>WhatsApp profile name</strong>, and a preferred name if one is saved. Zox may call you by either
            name, or by the name on your SAMKIEL ID once your number is linked.
          </li>
          <li>
            <strong>Your messages and Zox&rsquo;s replies</strong>, including captions, links, the transcripts of your
            voice notes, and what you ask Zox to draw.
          </li>
          <li>
            <strong>Voice notes, PDFs and images.</strong> Zox reads them to answer you. They wait in a temporary queue
            for at most 6 hours and are not kept after that. We keep the transcript of a voice note, not the recording.
          </li>
          <li>
            <strong>Usage and request records</strong>: what kind of request you made, when, how much text the AI read
            and wrote, and the credits it used. We also record which social media links you asked Zox to download.
          </li>
          <li>
            <strong>Invites</strong>: who joined on whose invite link and when, and the bonus credits paid. The person
            who invited you can see only two things: when you joined, and when their bonus was paid, which is when
            your first purchase was confirmed. We never show them your name or number.
          </li>
          <li>
            <strong>Changes our team makes to your account</strong>, such as credits added or a suspension: what
            changed, when and why.
          </li>
        </ul>
        <h3>When you use the dashboard</h3>
        <ul>
          <li>
            <strong>Your SAMKIEL ID</strong>: an account identifier, your name, your username and your email address,
            so we can link your WhatsApp number and show your account. Your username is the code in your invite link,
            so anyone you share the link with can see it.
          </li>
          <li>
            <strong>Help requests</strong> you send from the Help page: the topic, your message, the purchase it is
            about if there is one, and your SAMKIEL ID email address, which we use to reply.
          </li>
          <li>
            <strong>Payment records</strong>: the pack, amount, currency, exchange rate, status and the payment
            provider&rsquo;s references. We also keep the provider&rsquo;s confirmation of each payment, which can
            include your name, email address and phone number, the IP address you paid from, your bank, and your
            card&rsquo;s type, expiry date, first six and last four digits.
          </li>
        </ul>
        <p>
          <strong>We never receive or store your full card number or security code.</strong> You enter those on the
          payment provider&rsquo;s own page.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use it, and why we are allowed to",
    content: (
      <>
        <p>We use your data only for these purposes, each with its legal basis under the Act:</p>
        <ul>
          <li>
            <strong>To provide Zox</strong>: answer your messages and help requests, run the tools you ask for, keep
            your conversation in context, count credits, pay invite bonuses and take payments. Basis: performing our
            contract with you (the{" "}
            <Link href="/terms">Terms of Service</Link>).
          </li>
          <li>
            <strong>To keep Zox safe and working</strong>: prevent abuse and fraud, enforce our{" "}
            <Link href="/acceptable-use">Acceptable Use Policy</Link>, find and fix errors. Basis: our legitimate
            interest in running a secure service, which we balance against your rights.
          </li>
          <li>
            <strong>To meet the law</strong>: keep accounting and tax records and answer lawful requests. Basis: legal
            obligation.
          </li>
        </ul>
        <p>We do not sell your data, use it for advertising, or use your content to train AI models.</p>
      </>
    ),
  },
  {
    id: "who-we-share-it-with",
    title: "Who we share it with",
    content: (
      <>
        <p>
          We share data only with the services below, and only what each one needs. Our service providers process it on
          our behalf. FreeAPI.pro, the social networks, the Instagram viewers, FxTwitter, YouTube and the reference
          sources are public services we do not control. They get only what is listed for them here, and Zox never adds
          your WhatsApp number to it.
        </p>
        <ul>
          {PROCESSORS.map((processor) => (
            <li key={processor.name}>
              <strong>{processor.name}.</strong> {processor.does} Receives: {processor.data}
            </li>
          ))}
        </ul>
        <p>
          We may also share data when the law requires it, or to protect the rights and safety of our users and others.
          If Zox is sold or merged, your data would move to the new owner under this policy.
        </p>
      </>
    ),
  },
  {
    id: "transfers-outside-nigeria",
    title: "Transfers outside Nigeria",
    content: (
      <p>
        Several of the providers above, including Meta, Groq and our hosting providers, process data outside Nigeria,
        mainly in the United States. We transfer data only on the grounds the Nigeria Data Protection Act 2023 allows,
        such as where the transfer is needed to perform our contract with you. Our service providers commit to
        protecting it. Zox never adds your WhatsApp number to what the public services listed above get.
      </p>
    ),
  },
  {
    id: "how-long-we-keep-it",
    title: "How long we keep it",
    content: (
      <ul>
        <li>
          <strong>Messages and transcripts</strong>: 180 days, then deleted automatically. Zox only uses recent messages
          to follow the conversation.
        </li>
        <li>
          <strong>Messages and download requests in our queue</strong>: up to 7 days after Zox has handled them. Deleting
          your data clears yours straight away.
        </li>
        <li>
          <strong>Usage records</strong> (what each request cost, not what it said): 1 year.
        </li>
        <li>
          <strong>Download records</strong> (which social media links you asked Zox to download): 90 days.
        </li>
        <li>
          <strong>Help requests</strong>: 1 year, then deleted automatically.
        </li>
        <li>
          <strong>Your account and credits</strong>: for as long as you use Zox, until you delete them.
        </li>
        <li>
          <strong>Invite records</strong> (internal IDs, dates and credit amounts): for as long as the accounts exist.
          Deleting your data removes the record of who invited you and takes you off the records of people you
          invited. If a bonus was already paid for your invite, the person who invited you keeps the dates and the
          amount, with nothing that points to you.
        </li>
        <li>
          <strong>Changes our team makes to your account</strong>: kept as our record of what was done, under an
          internal ID, also after you delete your data.
        </li>
        <li>
          <strong>Voice notes, PDFs and images</strong>: at most 6 hours, while Zox works on them.
        </li>
        <li>
          <strong>Download links</strong> for files too large for WhatsApp: they stop working after 1 hour.
        </li>
        <li>
          <strong>Linking codes</strong>: 10 minutes.
        </li>
        <li>
          <strong>Payment records</strong>: 6 years after the payment, because accounting and tax law requires it. The
          full notice the payment provider sends us, which includes your email address, is cut down to the payment
          details after {PAYMENT_NOTICE_DAYS} days, or when you delete your data, whichever comes first.
        </li>
      </ul>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    content: (
      <>
        <p>Under the Nigeria Data Protection Act 2023 you can ask us to:</p>
        <ul>
          <li>tell you what data we hold about you and give you a copy;</li>
          <li>correct data that is wrong;</li>
          <li>delete your data, unless the law requires us to keep it;</li>
          <li>stop or limit some uses of it, or object to them;</li>
          <li>send your data to you or another service in a common format.</li>
        </ul>
        <p>
          To ask, contact us as described in <a href="#contact">Contact</a>. Tell us the WhatsApp number your request is
          about. We may ask you to prove the number is yours, for example with a message from it. We answer within 30
          days.
        </p>
        <p>
          <strong>Download your data yourself:</strong> in the dashboard, go to Settings, then Privacy &amp; data, and
          choose &ldquo;Download my data&rdquo;. You get one JSON file with your account details, credits, chats,
          usage, purchases, download records, invites and help requests.
        </p>
        <p>
          <strong>Delete your data yourself:</strong> in the dashboard, go to Settings, then Privacy &amp; data, choose
          &ldquo;Delete my data&rdquo; and type DELETE. Or send Zox &ldquo;delete my data&rdquo; on WhatsApp, then reply
          DELETE within 10 minutes. Either way, this deletes your chats, usage history, download records, help
          requests, credits (bought ones too), the names and username we hold, the record of who invited you and any
          SAMKIEL ID link. It happens straight away and cannot be undone. Payment records stay for the time the law
          requires, and our record of any change we made to your account stays under an internal ID. The full notice
          the payment provider sent us for each payment, which can include your contact details, is cut down to the
          payment details when you delete, as set out under{" "}
          <a href="#how-long-we-keep-it">How long we keep it</a>. A scrambled marker of your number is kept for up
          to {GRANT_MARKER_HOURS} hours after you delete, so free credits don&rsquo;t restart, and then it disappears. We cannot delete
          your data while a payment started in the last 24 hours has not finished.
        </p>
        <p>
          For the first {LINK_SETTLE_HOURS} hours after a WhatsApp number is linked to a SAMKIEL ID, the dashboard can
          neither download that number&rsquo;s data nor delete it. This protects you if someone gets your number linked
          to their account: Zox tells the number when it is linked, and replying UNLINK undoes it. This wait does not
          hold back deleting on WhatsApp. When your data is downloaded from the dashboard, Zox tells your number on
          WhatsApp if it can.
        </p>
        <p>You can also unlink your WhatsApp number at any time by replying UNLINK to Zox.</p>
        <p>
          If we have suspended you or closed your access, Zox does not answer your messages and the dashboard does not
          open your account, so you cannot take these steps yourself. To get a copy of your number&rsquo;s data or have
          it deleted, ask us, as described in <a href="#contact">Contact</a>.
        </p>
        <p>
          If you are unhappy with how we handle your data, you can complain to the Nigeria Data Protection Commission.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    content: (
      <p>
        Zox is not for children under 13. Anyone under 18 needs permission from a parent or guardian to use it, as our{" "}
        <Link href="/terms">Terms of Service</Link> say. If we learn that a child under 13 is using Zox, we delete their
        data. If you think that has happened, contact us.
      </p>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    content: (
      <ul>
        <li>Data travels encrypted (HTTPS) between you, Zox and our providers.</li>
        <li>Our database provider encrypts stored data.</li>
        <li>We check that every WhatsApp message and payment notice comes from Meta or the payment provider.</li>
        <li>Only the people who run Zox can reach its systems, and our logs are set up to leave out message content.</li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and analytics",
    content: (
      <>
        <p>This website uses no analytics, advertising or tracking cookies. It stores only what it needs to work:</p>
        <ul>
          <li>
            <strong>Sign-in cookies</strong> (<code>sk_access_token</code> and <code>sk_refresh_token</code>), set when
            you sign in with SAMKIEL ID and renewed by this site, so the dashboard knows it is you.
          </li>
          <li>
            <strong>In your browser&rsquo;s storage</strong>: your light or dark theme choice (<code>zox-theme</code>),
            when your sign-in was last renewed (<code>zox-session-renewed-at</code>), and, while you link WhatsApp, the
            linking step you are on (<code>zox-link-challenge</code>, cleared when the tab closes).
          </li>
          <li>
            <strong>Your currency choice</strong> on the Pricing page (<code>zox-currency</code>, a cookie kept for a
            year). We use your approximate country, from your connection, only to pick the currency shown first, and
            do not store it.
          </li>
        </ul>
        <p>
          When you pay, the payment provider&rsquo;s checkout runs its own page and may set its own cookies. Our hosting
          providers keep standard request logs, such as IP addresses, to run and protect their service.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <p>
        When we change this policy, we change the date at the top of this page. If a change affects how we use data we
        already have, we will tell you in the dashboard or on WhatsApp before it applies.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <>
        <p>
          For a data request or a question about this policy, contact us through the{" "}
          <Link href="/contact">Contact</Link> page{hasContactLines(["support", "address"]) ? " or here:" : "."}
        </p>
        <ContactLines lines={["support", "address"]} />
      </>
    ),
  },
];

/** The Privacy Policy. Static: built once, when the site is built. */
export default function PrivacyPage() {
  return <LegalPage title={title} updated={UPDATED} sections={sections} />;
}
