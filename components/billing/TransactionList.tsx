import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import { Swap } from "@/components/ui/Swap";
import type { Transaction } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, formatWhen, isoTimestamp } from "@/lib/format";
import { paymentStatusPath } from "@/lib/paths";
import { purchaseAmount } from "@/lib/purchases";
import { StatusMark } from "./StatusMark";

/** The backend returns at most this many purchases and has no further pages. */
const BACKEND_LIMIT = 20;

/** One line from 768px. On phones two on each side, with the arrow beside both. */
const row =
  "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1 px-2 py-3.5 " +
  "md:grid-cols-[minmax(0,1fr)_auto_7rem_7rem_auto] md:gap-x-4";
const when = "text-sm tabular-nums text-ink-2 max-md:col-start-1 max-md:row-start-2";
const amount = "text-right text-sm tabular-nums text-ink max-md:col-start-2 max-md:row-start-1";
const status = "max-md:col-start-2 max-md:row-start-2 max-md:justify-self-end";
const arrow = "max-md:col-start-3 max-md:row-span-2 max-md:row-start-1";

/**
 * Past purchases, newest first. Each row opens that purchase's own page.
 * Status is always written as a word, with its color as a dot beside it.
 */
export function TransactionList({ transactions, now }: { transactions: Transaction[]; now: Date }) {
  const router = useRouter();
  return (
    <section aria-labelledby="purchases-heading">
      <h2 id="purchases-heading" className="mb-3.5 text-lg font-semibold text-ink">
        Purchases
      </h2>
      {transactions.length === 0 ? (
        <EmptyState message="No purchases yet. Top-ups you make show up here." className="border-y border-line" />
      ) : (
        <>
          {/* role="list": Safari drops list semantics from a list with no markers. */}
          <ul role="list" className="divide-y divide-line border-y border-line">
            {transactions.map((transaction) => {
              const page = paymentStatusPath(transaction.id);
              // All twenty pages would be a lot to load ahead. One starts to load when it is pointed at, touched or reached with Tab.
              const loadAhead = () => router.prefetch(page);
              return (
                <li key={transaction.id}>
                  <Link
                    href={page}
                    prefetch={false}
                    onPointerEnter={loadAhead}
                    onFocus={loadAhead}
                    className={cn(row, "group transition-colors duration-(--dur-fast) ease-zox hover:bg-wash")}
                  >
                    <span className="text-base text-ink">{creditCount(transaction.credits_added)}</span>
                    <time dateTime={isoTimestamp(transaction.created_at)} className={when}>
                      {formatWhen(transaction.created_at, now)}
                    </time>
                    <span className={amount}>{purchaseAmount(transaction)}</span>
                    <Swap on={transaction.status} className={status}>
                      <StatusMark status={transaction.status} />
                    </Swap>
                    <ArrowRight
                      aria-hidden="true"
                      size={16}
                      className={cn(arrow, "text-ink-3 transition-transform duration-(--dur-fast) ease-zox group-hover:translate-x-0.5")}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          {transactions.length >= BACKEND_LIMIT ? (
            <p className="mt-3 text-sm text-ink-2">Showing your {BACKEND_LIMIT} most recent purchases.</p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** Loading placeholder, laid out like the real rows, so each is the same height at every width. */
export function TransactionListSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-3.5 h-lh w-28 text-lg" />
      <div className="divide-y divide-line border-y border-line">
        {[0, 1, 2].map((index) => (
          <div key={index} className={row}>
            <Skeleton className="h-lh w-24 text-base" />
            <Skeleton className={cn(when, "h-lh w-28")} />
            <Skeleton className={cn(amount, "h-lh w-20 justify-self-end")} />
            <Skeleton className={cn(status, "h-lh w-16 text-sm")} />
            <span className={cn(arrow, "size-4")} />
          </div>
        ))}
      </div>
    </div>
  );
}
