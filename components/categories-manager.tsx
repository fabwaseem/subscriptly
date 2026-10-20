"use client";

import { useState, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  Cloud,
  Code,
  Gamepad,
  Globe,
  HeartPulse,
  IdCard,
  Landmark,
  Music,
  Pencil,
  Play,
  Plug,
  Plus,
  Shapes,
  Sparkles,
  Tag,
  Trash2,
  type AppIcon,
} from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { formatMoney } from "@/lib/money";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BrandDialogContent } from "@/components/signature";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/app/manage/actions";

export interface CategoryItem {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  isDefault: boolean;
  count: number;
  /** Normalized monthly spend of live subscriptions (base currency, minor units). */
  monthlyMinor: number;
  /** Share of total monthly spend, 0..1. */
  share: number;
}

/** Category `icon` values in the data are slug keys — resolve to Hugeicons. */
export const CATEGORY_ICONS: Record<string, AppIcon> = {
  play: Play,
  music: Music,
  code: Code,
  sparkles: Sparkles,
  cloud: Cloud,
  globe: Globe,
  gamepad: Gamepad,
  plug: Plug,
  "id-card": IdCard,
  landmark: Landmark,
  "heart-pulse": HeartPulse,
  shapes: Shapes,
};

export function CategoriesManager({
  items,
  currency,
}: {
  items: CategoryItem[];
  currency: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [deleting, setDeleting] = useState<CategoryItem | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#7c6cf6");

  function openCreate() {
    setEditing(null);
    setName("");
    setColor("#7c6cf6");
    setDialogOpen(true);
  }

  function openEdit(item: CategoryItem) {
    setEditing(item);
    setName(item.name);
    setColor(item.color);
    setDialogOpen(true);
  }

  function save() {
    startTransition(async () => {
      try {
        if (editing) {
          await updateCategoryAction(editing.id, { name, color, icon: editing.icon });
          toast.success("Category updated");
        } else {
          await createCategoryAction({ name, color, icon: null });
          toast.success("Category created");
        }
        setDialogOpen(false);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not save category"));
      }
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      try {
        await deleteCategoryAction(deleting.id);
        toast.success("Category deleted — its subscriptions are now uncategorized");
        setDeleting(null);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not delete category"));
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{items.length} categories</p>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1 size-4" /> New category
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon ? CATEGORY_ICONS[item.icon] : undefined;
          const sharePct = Math.round(item.share * 100);
          return (
            <div
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card transition-[box-shadow,border-color] duration-300 hover:border-(--cat) hover:shadow-raised"
              style={
                {
                  "--cat": item.color,
                  backgroundImage: `linear-gradient(155deg, ${item.color}1f 0%, transparent 55%)`,
                } as CSSProperties
              }
            >
              {/* Color accent strip */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{
                  background: `linear-gradient(90deg, ${item.color}, ${item.color}33)`,
                }}
              />

              <div className="flex items-start gap-3.5">
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-white"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${item.color} 76%, black)`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 10px 20px -10px ${item.color}`,
                  }}
                  aria-hidden="true"
                >
                  {Icon ? (
                    <Icon className="size-6" />
                  ) : (
                    <span className="font-display text-xl font-semibold">
                      {item.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="flex items-center gap-2 font-heading text-[15px] leading-snug font-semibold tracking-[-0.01em]">
                    <span className="truncate">{item.name}</span>
                    {item.isDefault && (
                      <span
                        className="shrink-0 rounded-full border px-1.5 py-px text-[10px] font-semibold tracking-[0.08em] uppercase"
                        style={{
                          borderColor: `${item.color}59`,
                          backgroundColor: `${item.color}14`,
                          color: `color-mix(in srgb, ${item.color} 72%, black)`,
                        }}
                      >
                        default
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.count} subscription{item.count === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="-mt-1 -mr-2 flex shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-foreground"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEdit(item)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-auto flex min-h-[54px] flex-col justify-end pt-5">
                {item.monthlyMinor > 0 ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-lg leading-none font-semibold tabular-nums">
                      {formatMoney(item.monthlyMinor, currency)}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">/mo</span>
                    </p>
                    <p
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: `color-mix(in srgb, ${item.color} 78%, black)` }}
                    >
                      {sharePct}% of spend
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No monthly spend yet</p>
                )}
                <div
                  className="mt-2.5 h-1.5 overflow-hidden rounded-full"
                  style={{ backgroundColor: `${item.color}26` }}
                  role="img"
                  aria-label={
                    item.monthlyMinor > 0
                      ? `${sharePct}% of monthly spend`
                      : "No monthly spend"
                  }
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width:
                        item.monthlyMinor > 0 ? `${Math.max(item.share * 100, 3)}%` : "0%",
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">No categories yet — create your first one.</p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <BrandDialogContent
          icon={Tag}
          title={editing ? "Edit category" : "New category"}
          description="Categories group your subscriptions in lists, charts and filters."
          className="sm:max-w-md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={save} disabled={!name.trim()}>Save</Button>
            </>
          }
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="cat-name">Name</FieldLabel>
              <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Streaming" />
            </Field>
            <Field>
              <FieldLabel htmlFor="cat-color">Color</FieldLabel>
              <div className="flex items-center gap-2">
                <Input
                  id="cat-color"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-9 w-14 p-1"
                />
                <Input value={color} onChange={(e) => setColor(e.target.value)} className="font-mono" />
              </div>
            </Field>
          </FieldGroup>
        </BrandDialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Subscriptions in this category will become uncategorized. Nothing else is deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={remove}>
              Delete category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
