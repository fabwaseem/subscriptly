import { ChevronDown } from "@/components/icons";
import { FAQS } from "./data";

export function FaqList({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? FAQS.slice(0, limit) : FAQS;
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-card shadow-card">
      {items.map((faq, i) => (
        <details key={faq.question} className="group" open={i === 0}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium marker:hidden transition-colors hover:bg-muted/50 sm:px-6 [&::-webkit-details-marker]:hidden">
            <span>{faq.question}</span>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-transform group-open:rotate-180">
              <ChevronDown className="size-4" />
            </span>
          </summary>
          <div className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6">{faq.answer}</div>
        </details>
      ))}
    </div>
  );
}
