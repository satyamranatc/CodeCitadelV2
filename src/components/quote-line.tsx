import { creditOf, spoken, type Quote } from "@/lib/quotes";
import { cx } from "./ui";

/** One quote and whose it is. A long one is set smaller, so that the page around it hardly moves when the next one comes. */
export function QuoteLine({ quote, big }: { quote: Quote; /** For the waiting room, where it is the main thing to read. */ big?: boolean }) {
  const { before, who, after } = creditOf(quote), long = quote.text.length > 84;
  return (
    <figure>
      <blockquote className={cx("max-w-[34ch] leading-snug font-medium text-balance", big ? (long ? "text-xl @3xl:text-2xl" : "text-2xl @3xl:text-3xl") : long ? "text-lg" : "text-xl")}>{spoken(quote)}</blockquote>
      <figcaption className={cx("text-muted", big ? "mt-3" : "mt-2 text-sm")}>{before}<span className="font-medium text-ink">{who}</span>{after}</figcaption>
    </figure>
  );
}
