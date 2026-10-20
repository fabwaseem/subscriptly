"use client";

import { motion, type Variants } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EASE_OUT } from "@/components/motion-primitives";
import { FEATURES } from "./data";

const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const card: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

export function FeatureGrid({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? FEATURES.slice(0, limit) : FEATURES;
  return (
    <motion.div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      variants={grid}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-64px" }}
    >
      {items.map((feature) => {
        const Icon = feature.icon;
        return (
          <motion.div key={feature.title} variants={card} className="h-full">
            <Card className="h-full transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-raised">
              <CardHeader>
                <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-7" />
                </div>
                <CardTitle className="font-display text-xl">{feature.title}</CardTitle>
                <CardDescription className="leading-relaxed">{feature.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="border-t border-border pt-3 text-xs font-medium text-muted-foreground">
                  {feature.detail}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  const alignClass = align === "center" ? "mx-auto text-center items-center" : "text-left items-start";
  return (
    <div className={`flex max-w-2xl flex-col ${alignClass}`}>
      <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
        <span className="size-1.5 rounded-[2px] bg-primary" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em] text-balance sm:text-5xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
