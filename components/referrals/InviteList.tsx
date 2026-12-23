"use client";

import { motion, useReducedMotion } from "motion/react";
import { rowDetail, rowLead, rowLine, rowName } from "@/components/account/ActivityRows";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import type { ReferralFriend, ReferralSummary } from "@/lib/api/types";
import { creditCount, formatCount, formatWhen, isoTimestamp } from "@/lib/format";
import { duration, ease, listStagger, reducedFade } from "@/lib/motion";

/** How many friend rows the loading placeholder shows. */
const SKELETON_ROWS = 3;

/**
 * The right-hand column of a friend's row. It is one fixed width, wide
 * enough for the longest thing it can say ("+1,000 credits"), so the dates
 * beside it line up.
 */
const rowOutcome = "w-36 shrink-0 text-right text-sm tabular-nums text-ink-2";

/**
 * What came of an invite, in plain words: credits earned, a top-up that
 * paid the person nothing, or no bonus yet. The last does not say the
 * friend has not topped up, because they may have: a top-up made while
 * invites were paused pays nothing and leaves the invite waiting for the
 * next one.
 */
function outcome(friend: ReferralFriend): string {
  if (!friend.rewardedAt) return "No bonus yet";
  const credits = friend.rewardCredits ?? 0;
  return credits > 0 ? `+${creditCount(credits)}` : "Topped up";
}

/**
 * The line for someone who has been paid for as many friends as the 30-day
 * limit allows, or for more: the limit can be lowered, and two top-ups at
 * the same moment can pass it together. `friendsStillPaid` adds that a
 * friend's own bonus is not held back by the limit. It is false when
 * friends get no bonus, and while invites are paused, when nobody is paid.
 */
function atLimitLine(paid: number, friendsStillPaid: boolean): string {
  const line = `You've been paid for ${formatCount(paid)} ${paid === 1 ? "friend" : "friends"} in the last 30 days, so you're at the limit for now.`;
  return friendsStillPaid ? `${line} Friends who top up still get their bonus.` : line;
}

/**
 * Stable keys, so a friend who joins while the page is open animates in
 * alone and the rows already on screen stay put. The backend sends no id
 * (a friend is a date and nothing else), so the key is the join time,
 * numbered when two are the same.
 */
function withKeys(friends: ReferralFriend[]): { key: string; friend: ReferralFriend }[] {
  const seen = new Map<string, number>();
  return friends.map((friend) => {
    const count = seen.get(friend.joinedAt) ?? 0;
    seen.set(friend.joinedAt, count + 1);
    return { key: `${friend.joinedAt}|${count}`, friend };
  });
}

/**
 * One row per friend, newest first: when they joined and what came of it.
 * Friends are dates only; the backend never says who. The rows arrive
 * with the same stagger as the activity lists.
 */
function FriendRows({ friends }: { friends: ReferralFriend[] }) {
  const reduced = useReducedMotion();
  const row = {
    hidden: { opacity: 0, y: reduced ? 0 : 6 },
    shown: { opacity: 1, y: 0, transition: reduced ? reducedFade : { duration: duration.base, ease } },
  };

  return (
    // role="list": Safari drops list semantics from a list with no markers.
    <motion.ul
      role="list"
      aria-label="Friends who joined, newest first"
      initial="hidden"
      animate="shown"
      variants={{ shown: { transition: { staggerChildren: reduced ? 0 : listStagger } } }}
      className="mt-8 divide-y divide-line border-y border-line"
    >
      {withKeys(friends).map(({ key, friend }) => (
        <motion.li key={key} variants={row} className={`${rowLine} py-4`}>
          <div className={rowLead}>
            <span className={rowName}>Joined</span>
            <time dateTime={isoTimestamp(friend.joinedAt)} className={rowDetail}>
              {formatWhen(friend.joinedAt)}
            </time>
          </div>
          <span className={rowOutcome}>{outcome(friend)}</span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/**
 * Who has joined on the person's invite, under its own heading.
 * - some friends: three totals (joined, top-ups counted, credits earned),
 *   then the newest friends as rows, plus a note when there are more
 *   friends than rows
 * - no friends: one line saying nobody has joined yet
 * - at the 30-day limit: a line above the totals saying so (atLimitLine).
 *   It explains why a friend's row can read "Topped up" with no credits
 *   beside it
 */
export function InviteList({
  summary,
}: {
  summary: Pick<
    ReferralSummary,
    "enabled" | "friendBonus" | "joined" | "rewarded" | "creditsEarned" | "recent" | "rewardCredits" | "rewardLimit" | "rewardedLast30Days"
  >;
}) {
  const { enabled, friendBonus, joined, rewarded, creditsEarned, recent, rewardCredits, rewardLimit, rewardedLast30Days } = summary;
  const totals = [
    { label: "Friends joined", value: joined },
    // Not "first top-ups": a first top-up made while invites were paused is not counted, the next one is.
    { label: "Top-ups counted", value: rewarded },
    { label: "Credits earned", value: creditsEarned },
  ];
  const atLimit = rewardCredits > 0 && rewardLimit > 0 && rewardedLast30Days >= rewardLimit;

  return (
    <section aria-labelledby="your-invites-heading">
      <h2 id="your-invites-heading" className="mb-4 text-lg font-semibold text-ink">
        Your invites
      </h2>
      {joined === 0 && recent.length === 0 ? (
        <EmptyState
          message="No one has joined yet. Friends who join on your link show up here."
          className="border-y border-line"
        />
      ) : (
        <>
          {atLimit ? (
            <p className="mb-4 max-w-[60ch] text-sm text-ink">{atLimitLine(rewardedLast30Days, enabled && friendBonus > 0)}</p>
          ) : null}
          <dl className="divide-y divide-line border-y border-line">
            {totals.map((total) => (
              <div key={total.label} className="flex items-baseline justify-between gap-4 py-4">
                <dt className="shrink-0 text-sm text-ink-2">{total.label}</dt>
                <dd className="min-w-0 text-right text-sm tabular-nums text-ink">{formatCount(total.value)}</dd>
              </div>
            ))}
          </dl>
          {recent.length > 0 ? <FriendRows friends={recent} /> : null}
          {recent.length > 0 && joined > recent.length ? (
            <p className="mt-3 text-sm text-ink-2">Showing the newest {formatCount(recent.length)}.</p>
          ) : null}
        </>
      )}
    </section>
  );
}

/**
 * Loading placeholder: the heading, the three totals, then three friend
 * rows. Each row is laid out like a real one and each bar is one line of
 * the text it stands for, so a row is the same height as the real thing
 * at every width: two lines on phones, one from md.
 */
export function InviteListSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-4 h-lh w-32 text-lg" />
      <ul className="divide-y divide-line border-y border-line">
        {[0, 1, 2].map((index) => (
          <li key={index} className="flex items-center justify-between gap-4 py-4">
            <Skeleton className="h-lh w-28 text-sm" />
            <Skeleton className="h-lh w-8 text-sm" />
          </li>
        ))}
      </ul>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <li key={index} className="flex items-center justify-between gap-4 py-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-4">
              <Skeleton className="h-lh w-16 text-base" />
              <Skeleton className="h-lh w-28 text-sm" />
            </div>
            <div className="flex w-36 shrink-0 justify-end">
              <Skeleton className="h-lh w-28 text-sm" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
