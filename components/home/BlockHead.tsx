import { TextLink } from "@/components/ui/TextLink";
import { cn } from "@/lib/cn";

interface BlockHeadProps {
  id: string;
  title: string;
  href: string;
  /** What the way to more is called. */
  link: string;
  /** The whole block opens the page, not only the words. The block has to be `relative` and a `group`. */
  wholeBlock?: boolean;
}

/** A block's heading, with the way to more on its right. The link is 44px tall for touch, and the negative margins keep the row no taller than the heading. */
export function BlockHead({ id, title, href, link, wholeBlock = false }: BlockHeadProps) {
  return (
    <div className="-my-2 mb-1.5 flex min-h-11 items-baseline justify-between gap-4">
      <h2 id={id} className="text-lg font-semibold text-ink">
        {title}
      </h2>
      <TextLink
        href={href}
        prefetch
        className={cn("inline-flex min-h-11 shrink-0 items-center text-sm", wholeBlock && "group-hover:text-ink after:absolute after:inset-0")}
      >
        {link}
      </TextLink>
    </div>
  );
}
