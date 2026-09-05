"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createTag, updateTag, deleteTag } from "@/app/(dashboard)/settings/tags/actions";
import { TAG_TYPE_OPTIONS, defaultColorForTagType, type TagTypeValue } from "@/lib/constants/tag-types";
import type { UserTag } from "@/lib/queries/tags";

export function TagsManager({ initialTags }: { initialTags: UserTag[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // "Create tag" form
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<TagTypeValue>("CUSTOM");
  const [newColor, setNewColor] = useState(defaultColorForTagType("CUSTOM"));

  // Inline edit state — at most one row editable at a time.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<TagTypeValue>("CUSTOM");
  const [editColor, setEditColor] = useState("#6366F1");

  // Inline two-step delete confirm, matching DeleteTradeButton's pattern.
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await createTag({ name: newName, type: newType, color: newColor });
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      setNewName("");
      setNewType("CUSTOM");
      setNewColor(defaultColorForTagType("CUSTOM"));
      router.refresh();
    });
  }

  function startEdit(tag: UserTag) {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditType(tag.type as TagTypeValue);
    setEditColor(tag.color);
    setFormError(null);
    setFieldErrors({});
  }

  function handleSaveEdit(id: string) {
    startTransition(async () => {
      const result = await updateTag({ id, name: editName, type: editType, color: editColor });
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      setEditingId(null);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteTag(id);
      setDeletingId(null);
      if (!result.success) {
        setConfirmingDeleteId(null);
        setFormError(result.error);
        return;
      }
      setConfirmingDeleteId(null);
      router.refresh();
    });
  }

  const grouped = TAG_TYPE_OPTIONS.map((opt) => ({
    ...opt,
    tags: initialTags.filter((t) => t.type === opt.value),
  }));

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-card border border-border bg-surface p-6">
        <h2 className="mb-4 text-sm font-semibold text-text-primary">Create a tag</h2>

        {formError && (
          <div className="mb-4 rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px_60px_auto] sm:items-start">
          <Input
            placeholder="e.g. FOMO Entry, Revenge Trade"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            error={fieldErrors.name?.[0]}
          />
          <Select
            value={newType}
            onChange={(e) => {
              const t = e.target.value as TagTypeValue;
              setNewType(t);
              setNewColor(defaultColorForTagType(t));
            }}
          >
            {TAG_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            className="h-[38px] w-full cursor-pointer rounded-control border border-border bg-surface"
            aria-label="Tag color"
          />
          <Button type="submit" disabled={isPending || !newName.trim()}>
            <Plus size={16} /> Add
          </Button>
        </div>
      </form>

      {grouped.map((group) => (
        <div key={group.value} className="rounded-card border border-border bg-surface">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-text-primary">{group.label}</h2>
          </div>

          {group.tags.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-text-secondary">
              No {group.label.toLowerCase()} tags yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {group.tags.map((tag) => (
                <li key={tag.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  {editingId === tag.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="max-w-[200px]"
                        error={fieldErrors.name?.[0]}
                      />
                      <Select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as TagTypeValue)}
                        className="w-auto"
                      >
                        {TAG_TYPE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                      <input
                        type="color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="h-[38px] w-10 cursor-pointer rounded-control border border-border bg-surface"
                        aria-label="Tag color"
                      />
                      <button
                        onClick={() => handleSaveEdit(tag.id)}
                        disabled={isPending}
                        className="rounded-control p-2 text-profit hover:bg-profit/10 disabled:opacity-50"
                        aria-label="Save"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated"
                        aria-label="Cancel edit"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Badge dotColor={tag.color}>{tag.name}</Badge>

                      {confirmingDeleteId === tag.id ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-text-secondary">Delete this tag?</span>
                          <button
                            onClick={() => handleDelete(tag.id)}
                            disabled={deletingId === tag.id}
                            className="rounded-control p-2 text-loss hover:bg-loss/10 disabled:opacity-50"
                            aria-label="Confirm delete"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmingDeleteId(null)}
                            className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated"
                            aria-label="Cancel delete"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(tag)}
                            className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                            aria-label="Edit tag"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmingDeleteId(tag.id)}
                            className="rounded-control p-2 text-text-secondary hover:bg-loss/10 hover:text-loss"
                            aria-label="Delete tag"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
