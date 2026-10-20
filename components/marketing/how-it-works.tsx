"use client";

import { motion, type Variants } from "motion/react";
import { Download, Bell, PiggyBank } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EASE_OUT } from "@/components/motion-primitives";

const STEPS = [
  {
    icon: Download,
    step: "01",
    title: "Add what you pay for",
    description:
      "Enter subscriptions manually in under a minute each, or import them all from a CSV. Most people are done in about ten minutes.",
  },
  {
    icon: Bell,
    step: "02",
    title: "Set how you want to be warned",
    description:
      "Choose reminder timing per subscription — 7 days, 3 days, the day before. Subscriptly watches the calendar so you don't have to.",
  },
  {
    icon: PiggyBank,
    step: "03",
    title: "Review and decide",
    description:
      "Your dashboard pulls monthly totals, spending trends, and price-increase alerts into one calm review. Decide — cancel, switch, or keep — on your terms.",
  },
];

const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};

const card: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

export function HowItWorks() {
  return (
    <motion.div
      className="grid gap-4 md:grid-cols-3"
      variants={grid}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-64px" }}
    >
      {STEPS.map((item) => {
        const Icon = item.icon;
        return (
          <motion.div key={item.title} variants={card} className="h-full">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="size-7" />
                  </div>
                  <span className="font-display text-5xl font-semibold tracking-[-0.02em] text-foreground/15">
                    {item.step}
                  </span>
                </div>
                <CardTitle className="pt-3 font-display text-xl">{item.title}</CardTitle>
                <CardDescription className="leading-relaxed">{item.description}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
