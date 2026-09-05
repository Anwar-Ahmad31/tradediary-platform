/**
 * Tag types for Module 08 (Tags & Psychology Tracking). Each type gets a
 * sensible default swatch color so a freshly-created tag looks reasonable
 * before the user picks their own — the user can always override it.
 *
 * Keep this list in sync with the `TagType` enum in prisma/schema.prisma.
 */
export const TAG_TYPE_OPTIONS = [
  { value: "MISTAKE", label: "Mistake", defaultColor: "#EF4444" },
  { value: "LESSON", label: "Lesson", defaultColor: "#3B82F6" },
  { value: "EMOTION", label: "Emotion", defaultColor: "#F59E0B" },
  { value: "CUSTOM", label: "Custom", defaultColor: "#6366F1" },
] as const;

export type TagTypeValue = (typeof TAG_TYPE_OPTIONS)[number]["value"];

/** Human-readable label for a stored tag type value. */
export function tagTypeLabel(value: string): string {
  return TAG_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/** Default swatch color for a tag type — used to prefill the color input
 * when a user picks a type, both on the full Tags settings page and the
 * inline "new tag" mini-form in the trade form's tag picker. */
export function defaultColorForTagType(value: TagTypeValue): string {
  return TAG_TYPE_OPTIONS.find((o) => o.value === value)?.defaultColor ?? "#6366F1";
}
