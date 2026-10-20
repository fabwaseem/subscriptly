import { ChevronDown } from "@/components/icons";
import { FAQS } from "./data";

export function FaqList({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? FAQS.slice(0, limit) : FAQS;
  return (
    <div className="divide-y rounded-xl border bg-card">
      {items.map((faq, i) => (
        <details key={faq.question} className="group" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium marker:hidden hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
            <span>{faq.question}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{faq.answer}</div>
        </details>
      ))}
    </div>
  );
}
