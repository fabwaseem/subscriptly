"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Tag, Trash2 } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
}

export function CategoriesManager({ items }: { items: CategoryItem[] }) {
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex items-center gap-3 pt-5">
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${item.color}1f`, color: item.color }}
                aria-hidden="true"
              >
                <span className="font-display text-lg font-semibold">
                  {item.name.charAt(0).toUpperCase()}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {item.name}
                  {item.isDefault && (
                    <Badge variant="secondary" className="ml-2 font-normal">default</Badge>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.count} subscription{item.count === 1 ? "" : "s"}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                <Pencil className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${item.name}`} onClick={() => setDeleting(item)}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </CardContent>
          </Card>
        ))}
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
