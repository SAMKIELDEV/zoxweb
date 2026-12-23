import { Skeleton } from "@/components/ui/Skeleton";
import type { ReferralSummary } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";

/**
 * "1 bonus credit", "10 bonus credits". Every sentence on Referrals that
 * names what an invite pays uses this, so they all count the same way.
 */
export function bonusCredits(count: number): string {
  return `${formatCount(count)} bonus ${count === 1 ? "credit" : "credits"}`;
}

/** The numbers the steps quote. All of them come from the backend. */
type Terms = Pick<ReferralSummary, "claimWindowDays" | "friendBonus" | "rewardCredits" | "rewardLimit">;

/**
 * The line under the steps about the 30-day limit, or null when the person
 * is paid nothing or there is no limit. The limit holds back only the
 * person's own credits, never a friend's bonus, and the line says so when
 * friends get one.
 */
function limitLine({ friendBonus, rewardCredits, rewardLimit }: Terms): string | null {
  if (rewardCredits <= 0 || rewardLimit <= 0) return null;
  const limit = `You're paid for up to ${formatCount(rewardLimit)} ${rewardLimit === 1 ? "friend" : "friends"} in any 30 days.`;
  return friendBonus > 0 ? `${limit} Every friend still gets their bonus.` : limit;
}

/** How long a new friend has to join, as it reads inside the second step. */
function joinWindow(days: number): string {
  return days === 1 ? "on their first day with Zox" : `in their first ${formatCount(days)} days with Zox`;
}

/** What the friend's first top-up pays, leaving out a side that gets nothing. */
function payout({ friendBonus, rewardCredits }: Terms): string {
  const lasting = "These never expire.";
  if (friendBonus > 0 && rewardCredits > 0) {
    return `Once it's confirmed, they get ${bonusCredits(friendBonus)} and you get ${formatCount(rewardCredits)}. ${lasting}`;
  }
  if (friendBonus > 0) return `Once it's confirmed, they get ${bonusCredits(friendBonus)}. ${lasting}`;
  if (rewardCredits > 0) return `Once it's confirmed, you get ${bonusCredits(rewardCredits)}. ${lasting}`;
  return "There's no bonus on invites right now.";
}

/** The three steps of an invite, in the order they happen. */
function steps(terms: Terms): { title: string; detail: string }[] {
  return [
    { title: "Share your link", detail: "Send it to a friend who's new to Zox." },
    {
      title: "Your friend joins",
      detail: `They open it and send the ready-made message, ${joinWindow(terms.claimWindowDays)}.`,
    },
    { title: "They top up for the first time", detail: payout(terms) },
  ];
}

/** A step's two lines, kept to a readable measure however wide the row is. */
const stepText = "min-w-0 max-w-160 flex-1";

/**
 * How an invite pays, as three numbered rows separated by hairlines:
 * share the link, the friend joins, the friend's first top-up brings the
 * bonus credits. The window and both amounts are the backend's; a side
 * that gets nothing is left out of the last row. Under the rows, one line
 * gives the 30-day limit when there is one. Nothing here can be pressed.
 * Rendered only while invites are on.
 */
export function HowItWorks({ terms }: { terms: Terms }) {
  const limit = limitLine(terms);
  return (
    <section aria-labelledby="how-invites-work-heading">
      <h2 id="how-invites-work-heading" className="mb-4 text-lg font-semibold text-ink">
        How it works
      </h2>
      {/* role="list": Safari drops list semantics from a list with no markers. */}
      <ol role="list" className="divide-y divide-line border-y border-line">
        {steps(terms).map((step, index) => (
          <li key={step.title} className="flex items-baseline gap-3 py-4">
            {/* The list already tells a screen reader which step this is. */}
            <span aria-hidden="true" className="w-6 shrink-0 text-base tabular-nums text-ink-2">
              {index + 1}
            </span>
            <div className={stepText}>
              <p className="text-base text-ink">{step.title}</p>
              <p className="mt-1 text-sm text-ink-2">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      {limit ? <p className="mt-3 max-w-160 text-sm text-ink-2">{limit}</p> : null}
    </section>
  );
}

/**
 * Loading placeholder: the heading and three rows laid out like real ones.
 * Each bar is one line of the text it stands for. The first step's detail
 * is one line at every width; the other two take two lines on phones, and
 * their bars are that tall there.
 */
export function HowItWorksSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-4 h-lh w-32 text-lg" />
      <ul className="divide-y divide-line border-y border-line">
        {[false, true, true].map((wraps, index) => (
          <li key={index} className="flex gap-3 py-4">
            <div className="w-6 shrink-0">
              <Skeleton className="h-lh w-3 text-base" />
            </div>
            <div className={stepText}>
              <Skeleton className="h-lh w-44 max-w-full text-base" />
              <Skeleton className={cn("mt-1 text-sm", wraps ? "h-[2lh] sm:h-lh sm:w-4/5" : "h-lh w-64 max-w-full")} />
            </div>
          </li>
        ))}
      </ul>
      {/* The line about the 30-day limit: two lines on phones, one from sm. */}
      <Skeleton className="mt-3 h-[2lh] w-full max-w-160 text-sm sm:h-lh sm:w-112" />
    </div>
  );
}
