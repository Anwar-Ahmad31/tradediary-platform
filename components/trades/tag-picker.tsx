"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { createTag } from "@/app/(dashboard)/settings/tags/actions";
import { TAG_TYPE_OPTIONS, defaultColorForTagType, type TagTypeValue } from "@/lib/constants/tag-types";
import type { UserTag } from "@/lib/queries/tags";

/**
 * Tag multi-select for the trade form (Module 08). Selection rides along
 * with the rest of the form's native FormData as hidden `tagIds` inputs —
 * trade-form.tsx reads it with `formData.getAll("tagIds")` in the same
 * handleSubmit that reads every other field, so there's no separate submit
 * path or extra round trip just for tags.
 *
 * "Create a new tag" happens inline (calls the same createTag action the
 * Settings > Tags page uses) instead of forcing a trip away from the trade
 * form, per the Module 08 brief.
 */
export function TagPicker({
  allTags,
  initialSelectedIds = [],
}: {
  allTags: UserTag[];
  initialSelectedIds?: string[];
}) {
  const [tags, setTags] = useState(allTags);
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelectedIds));
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<TagTypeValue>("CUSTOM");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleCreate() {
    setCreateError(null);
    const color = defaultColorForTagType(newType);

    startTransition(async () => {
      const result = await createTag({ name: newName, type: newType, color });
      if (!result.success) {
        setCreateError(result.error);
        return;
      }
      const created: UserTag = { id: result.tagId, name: newName.trim(), type: newType, color };
      setTags((prev) => [...prev, created]);
      setSelected((prev) => new Set(prev).add(result.tagId));
      setNewName("");
      setCreating(false);
    });
  }

  const grouped = TAG_TYPE_OPTIONS.map((opt) => ({
    ...opt,
    tags: tags.filter((t) => t.type === opt.value),
  })).filter((g) => g.tags.length > 0);

  return (
    <div className="space-y-3 rounded-control border border-border bg-surface-elevated p-4">
      {/* Selection travels with the rest of the form via native FormData. */}
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="tagIds" value={id} />
      ))}

      {grouped.length === 0 && !creating && (
        <p className="text-sm text-text-secondary">No tags yet — create one below.</p>
      )}

      {grouped.map((group) => (
        <div key={group.value}>
          <p className="mb-1.5 text-xs text-text-secondary">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {group.tags.map((tag) => {
              const isSelected = selected.has(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className="focus:outline-none"
                >
                  <Badge
                    dotColor={tag.color}
                    tone={isSelected ? "primary" : "neutral"}
                    className={isSelected ? "ring-1 ring-primary" : "opacity-70 hover:opacity-100"}
                  >
                    {tag.name}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {creating ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Input
            placeholder="New tag name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="max-w-[180px]"
          />
          <Select
            value={newType}
            onChange={(e) => setNewType(e.target.value as TagTypeValue)}
            className="w-auto"
          >
            {TAG_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          <Button type="button" size="sm" disabled={isPending || !newName.trim()} onClick={handleCreate}>
            Add
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setCreating(false);
              setCreateError(null);
            }}
          >
            <X size={14} />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-1 border-t border-border pt-3 text-xs font-medium text-primary hover:underline"
        >
          <Plus size={12} /> New tag
        </button>
      )}

      {createError && <p className="text-xs text-loss">{createError}</p>}
    </div>
  );
}
