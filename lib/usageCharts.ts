/**
 * The arithmetic behind the Usage page's charts: which kind of request a
 * tool is, the columns of the daily chart, the ring, the running totals and
 * the grid of busy times. Only types are imported, so the tests can load
 * this file as it is, and nothing here touches React.
 */

import type { UsageDay, UsageSeries, UsageTimes, UsageToolTotal } from "./api/types";

// ---------------------------------------------------------------------------
// Kinds of request
// ---------------------------------------------------------------------------

/**
 * Every tool belongs to one of three kinds, and a kind keeps its color on
 * the whole page and in every period. Twenty tools cannot each have a color
 * people can tell apart. "other" is for a tool this app does not know yet.
 */
export type UsageKind = "chat" | "media" | "search" | "other";

/** The kinds in the order they are stacked, drawn and listed. */
export const USAGE_KINDS: readonly { kind: UsageKind; label: string }[] = [
  { kind: "chat", label: "Chat" },
  { kind: "media", label: "Files and media" },
  { kind: "search", label: "Search and look-ups" },
  { kind: "other", label: "Other" },
];

/** tests/usage-charts.test.mjs fails if the backend can log a tool that is missing here. */
const KIND_OF_TOOL: Record<string, UsageKind> = {
  chat: "chat",
  voiceNote: "chat",
  pdfReader: "media",
  imageUnderstanding: "media",
  imageGeneration: "media",
  youtubeSummary: "media",
  socialMediaDownload: "media",
  webSearch: "search",
  xSearch: "search",
  paperSearch: "search",
  citationLookup: "search",
  bookSearch: "search",
  wikipedia: "search",
  dictionary: "search",
  wordFinder: "search",
  calculator: "search",
  exchangeRates: "search",
  countryStats: "search",
  publicHolidays: "search",
};

export function usageKind(actionType: string): UsageKind {
  // hasOwn, so a type named like a built-in key ("constructor") is still "other".
  return Object.hasOwn(KIND_OF_TOOL, actionType) ? KIND_OF_TOOL[actionType] : "other";
}

export type KindCredits = Record<UsageKind, number>;

const noCredits = (): KindCredits => ({ chat: 0, media: 0, search: 0, other: 0 });
const total = (kinds: KindCredits): number => kinds.chat + kinds.media + kinds.search + kinds.other;

/** Credits used by each kind over the period. */
export function kindTotals(byTool: Pick<UsageToolTotal, "action_type" | "credits">[]): KindCredits {
  const kinds = noCredits();
  for (const tool of byTool) kinds[usageKind(tool.action_type)] += tool.credits;
  return kinds;
}

// ---------------------------------------------------------------------------
// The columns
// ---------------------------------------------------------------------------

/** One column: a day, or a week when the period is long. `from` and `to` are the same for a day. */
export interface UsageColumn {
  from: string;
  to: string;
  credits: number;
  requests: number;
  kinds: KindCredits;
}

/** From this many days on, a column is a week: on a phone, 90 days would be 90 slivers. */
const WEEKLY_FROM_DAYS = 90;
const DAYS_IN_WEEK = 7;

export const isWeekly = (days: number): boolean => days >= WEEKLY_FROM_DAYS;

/**
 * The columns for a period, oldest first. A column is always as tall as its
 * days' credits: any the per-tool rows do not account for (a backend that
 * does not send those yet) are "other", never dropped. Weeks end today, so
 * the newest is whole and the oldest takes what is left.
 */
export function usageColumns({ days, daily, dailyByTool }: Pick<UsageSeries, "days" | "daily" | "dailyByTool">): UsageColumn[] {
  const byDate = new Map<string, KindCredits>();
  for (const row of dailyByTool ?? []) {
    const kinds = byDate.get(row.date) ?? noCredits();
    kinds[usageKind(row.action_type)] += row.credits;
    byDate.set(row.date, kinds);
  }
  const columns = daily.map(({ date, credits, requests }): UsageColumn => {
    const kinds = byDate.get(date) ?? noCredits();
    return { from: date, to: date, credits, requests, kinds: { ...kinds, other: kinds.other + Math.max(0, credits - total(kinds)) } };
  });
  if (!isWeekly(days)) return columns;

  const weeks: UsageColumn[] = [];
  for (let end = columns.length; end > 0; end -= DAYS_IN_WEEK) {
    const week = columns.slice(Math.max(0, end - DAYS_IN_WEEK), end);
    const kinds = noCredits();
    for (const day of week) for (const { kind } of USAGE_KINDS) kinds[kind] += day.kinds[kind];
    weeks.unshift({
      from: week[0].from,
      to: week[week.length - 1].to,
      credits: week.reduce((sum, day) => sum + day.credits, 0),
      requests: week.reduce((sum, day) => sum + day.requests, 0),
      kinds,
    });
  }
  return weeks;
}

/** The column that carries its number: the tallest, the latest one on a tie. -1 when nothing cost credits. */
export function tallestColumn(columns: UsageColumn[]): number {
  let best = -1;
  columns.forEach((column, index) => {
    if (column.credits > 0 && (best < 0 || column.credits >= columns[best].credits)) best = index;
  });
  return best;
}

/** Days with at least one request. */
export const daysUsed = (daily: UsageDay[]): number => daily.filter((day) => day.requests > 0).length;

/**
 * The top of an axis that starts at 0: the next round number, and always an
 * even one, so the line half-way up is a whole number of credits. Never
 * under 4, so a day that cost 1 credit does not fill the chart.
 */
export function axisTop(highest: number): number {
  if (!(highest > 4)) return 4;
  const power = 10 ** Math.floor(Math.log10(highest));
  for (const step of [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10]) {
    const top = Math.round(step * power * 10) / 10;
    if (top >= highest && top % 2 === 0) return top;
  }
  return 10 * power;
}

/**
 * Whether the daily chart draws the line for the free daily credits: only
 * when a day came near it. Drawn for everyone, it would flatten the columns
 * of someone who uses two credits a day. Weeks have no such line.
 */
export function showsFreeLine(columns: UsageColumn[], days: number, freeDaily: number): boolean {
  return !isWeekly(days) && columns.some((column) => column.credits * 3 >= freeDaily * 2);
}

/** When the free line is drawn, the axis goes a little past it, so the line never sits on the top edge. */
const FREE_LINE_ROOM = 1.25;

/**
 * How the columns are drawn: which one carries its number, whether the free
 * line shows, and how many credits the full height stands for. Usage and
 * Home both draw the last 14 days, so both ask here: a day is as tall on
 * one page as on the other.
 */
export function columnsScale(columns: UsageColumn[], days: number, freeDaily: number): { tallest: number; freeLine: boolean; top: number } {
  const tallest = tallestColumn(columns);
  const freeLine = showsFreeLine(columns, days, freeDaily);
  return { tallest, freeLine, top: axisTop(Math.max(columns[tallest]?.credits ?? 0, freeLine ? freeDaily * FREE_LINE_ROOM : 0)) };
}

// ---------------------------------------------------------------------------
// The ring
// ---------------------------------------------------------------------------

export interface RingPart {
  kind: UsageKind;
  /** Where the part starts and how long it is, in the ring's own units. */
  start: number;
  length: number;
}

/** The ring's parts around `circumference`, with `gap` left between neighbours. A part is never too short to see. */
export function ringParts(kinds: KindCredits, circumference: number, gap: number): RingPart[] {
  const all = total(kinds);
  const used = USAGE_KINDS.filter(({ kind }) => kinds[kind] > 0);
  let start = 0;
  return used.map(({ kind }) => {
    const share = (kinds[kind] / all) * circumference;
    const part = { kind, start, length: used.length > 1 ? Math.max(gap, share - gap) : circumference };
    start += share;
    return part;
  });
}

/** The kind most credits went on, and its share as a whole percentage. Null when nothing cost credits. */
export function leadingKind(kinds: KindCredits): { kind: UsageKind; label: string; percent: number; only: boolean } | null {
  const all = total(kinds);
  if (all <= 0) return null;
  const used = USAGE_KINDS.filter(({ kind }) => kinds[kind] > 0);
  const lead = used.reduce((best, next) => (kinds[next.kind] > kinds[best.kind] ? next : best));
  const only = used.length === 1;
  // Rounding must not say 100% when something else took a share.
  const percent = only ? 100 : Math.min(99, Math.round((kinds[lead.kind] / all) * 100));
  return { ...lead, percent, only };
}

// ---------------------------------------------------------------------------
// The running totals
// ---------------------------------------------------------------------------

export interface Pace {
  /** Credits used by the end of each day of the period, and of the period before. */
  now: number[];
  before: number[];
}

const runningTotal = (days: { credits: number }[]): number[] => {
  let sum = 0;
  return days.map((day) => (sum += day.credits));
};

/**
 * This period against the one before it. Null when there is nothing fair to
 * compare with: the account was not there for all of the earlier days, or
 * used no credits in them.
 */
export function usagePace({ daily, previous }: Pick<UsageSeries, "daily" | "previous">): Pace | null {
  if (!previous?.comparable || !previous.daily.some((day) => day.credits > 0)) return null;
  return { now: runningTotal(daily), before: runningTotal(previous.daily) };
}

/**
 * A running total as steps, for a 100 by 100 box with 0 at the bottom:
 * credits go in whole jumps, so no slope is drawn between two days.
 */
export function stepPath(totals: number[], top: number): string {
  const round = (value: number) => Math.round(value * 100) / 100;
  let path = "M0 100";
  totals.forEach((value, index) => {
    path += `V${round(100 - (value / top) * 100)}H${round(((index + 1) / totals.length) * 100)}`;
  });
  return path;
}

/**
 * How far down the plot the names of the two lines go, in the same unit as
 * `height`: beside the ends of their lines, moved apart when those are
 * closer than `apart`, and never outside the plot. The higher total stays
 * on top.
 */
export function endLabelOffsets({ now, before }: Pace, top: number, height: number, apart: number): { now: number; before: number } {
  const at = (totals: number[]) => height - ((totals.at(-1) ?? 0) / top) * height;
  const nowAt = at(now);
  const beforeAt = at(before);
  if (Math.abs(nowAt - beforeAt) >= apart) return { now: nowAt, before: beforeAt };
  const middle = Math.min(height - apart / 2, Math.max(apart / 2, (nowAt + beforeAt) / 2));
  const nowOnTop = nowAt <= beforeAt;
  return { now: middle + (nowOnTop ? -apart : apart) / 2, before: middle + (nowOnTop ? apart : -apart) / 2 };
}

// ---------------------------------------------------------------------------
// Busy times
// ---------------------------------------------------------------------------

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
/** A square is three hours wide. Twenty-four columns would leave most of them empty. */
const HOURS_IN_BLOCK = 3;
const BLOCKS = 24 / HOURS_IN_BLOCK;
/** Below these, a grid would show a few busy afternoons as if they were habits. */
const MIN_REQUESTS = 30;
const MIN_ACTIVE_DAYS = 8;
/** One square is called out only when it is this much busier than the next. */
const CLEAR_LEAD = 1.25;

/** "6pm". */
export function hourLabel(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  return `${wrapped % 12 === 0 ? 12 : wrapped % 12}${wrapped < 12 ? "am" : "pm"}`;
}

/** "6pm to 9pm": the hours one square covers. */
export const blockLabel = (block: number): string => `${hourLabel(block * HOURS_IN_BLOCK)} to ${hourLabel((block + 1) * HOURS_IN_BLOCK)}`;
/** The hour a square starts at: "6pm". */
export const blockStart = (block: number): string => hourLabel(block * HOURS_IN_BLOCK);

export interface BusyTimes {
  /** Requests by weekday (0 is Monday) and block. */
  grid: number[][];
  busiest: number;
  /** The one square that clearly leads, if there is one. */
  lead: { weekday: number; block: number } | null;
}

/** The grid of busy times, or null while there is too little to call a habit. */
export function busyTimes({ activeDays, cells }: Pick<UsageTimes, "activeDays" | "cells">): BusyTimes | null {
  const grid = WEEKDAYS.map(() => Array.from({ length: BLOCKS }, () => 0));
  let requests = 0;
  for (const cell of cells) {
    const row = grid[cell.weekday - 1];
    const block = Math.floor(cell.hour / HOURS_IN_BLOCK);
    if (!row || row[block] === undefined) continue;
    row[block] += cell.requests;
    requests += cell.requests;
  }
  if (requests < MIN_REQUESTS || activeDays < MIN_ACTIVE_DAYS) return null;

  const squares = grid.flatMap((row, weekday) => row.map((count, block) => ({ weekday, block, count }))).sort((a, b) => b.count - a.count);
  const [first, second] = squares;
  return {
    grid,
    busiest: first.count,
    lead: first.count >= second.count * CLEAR_LEAD ? { weekday: first.weekday, block: first.block } : null,
  };
}

/** How strong a square's color is: 0 for no requests, then 1 to 4 by its part of the busiest square. */
export function heatLevel(count: number, busiest: number): 0 | 1 | 2 | 3 | 4 {
  if (!(count > 0) || !(busiest > 0)) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / busiest) * 4))) as 1 | 2 | 3 | 4;
}
