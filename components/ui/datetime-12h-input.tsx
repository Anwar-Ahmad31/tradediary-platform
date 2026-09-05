"use client";

import { useEffect, useState } from "react";
import { Input } from "./input";
import { Select } from "./select";

/**
 * A date + time input using the 12-hour AM/PM clock (how time is actually
 * read/said in India), instead of the browser's native <input
 * type="datetime-local">, which silently switches to 24-hour typing
 * depending on OS locale and caused real confusion (typing "01:25" meaning
 * 1:25 PM was read as 1:25 AM, making a trade's exit look like it happened
 * before its entry).
 *
 * Internally still produces the same "YYYY-MM-DDTHH:mm" (24-hour) string
 * the rest of the app already expects - written into a hidden <input> with
 * the given `name`, so `formData.get(name)` in trade-form.tsx and the Zod
 * schema in lib/validations/trade.ts need no changes at all.
 */

interface Datetime12hInputProps {
  name: string;
  label: string;
  /** "YYYY-MM-DDTHH:mm" in 24-hour time (same format the rest of the app uses). */
  defaultValue?: string | null;
  error?: string;
  required?: boolean;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Splits a "YYYY-MM-DDTHH:mm" 24-hour string into its 12-hour parts. */
function parseValue(value?: string | null) {
  if (!value) return { date: "", hour12: 9, minute: 0, ampm: "AM" as "AM" | "PM" };

  const [datePart, timePart] = value.split("T");
  const [hh, mm] = (timePart ?? "00:00").split(":").map(Number);

  const ampm: "AM" | "PM" = hh >= 12 ? "PM" : "AM";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;

  return { date: datePart ?? "", hour12, minute: mm || 0, ampm };
}

/** Combines the 12-hour parts back into a "YYYY-MM-DDTHH:mm" 24-hour string. */
function combineValue(
  date: string,
  hour12: number,
  minute: number,
  ampm: "AM" | "PM"
): string {
  if (!date) return "";
  let hour24 = hour12 % 12;
  if (ampm === "PM") hour24 += 12;
  return `${date}T${pad(hour24)}:${pad(minute)}`;
}

export function Datetime12hInput({
  name,
  label,
  defaultValue,
  error,
  required,
}: Datetime12hInputProps) {
  const initial = parseValue(defaultValue);
  const [date, setDate] = useState(initial.date);
  const [hour12, setHour12] = useState(initial.hour12);
  const [minute, setMinute] = useState(initial.minute);
  const [ampm, setAmpm] = useState<"AM" | "PM">(initial.ampm);

  const combined = combineValue(date, hour12, minute, ampm);

  return (
    <div className="w-full">
      <input type="hidden" name={name} value={combined} />

      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2">
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required={required}
          aria-label={`${label} - date`}
        />
        <Select
          value={hour12}
          onChange={(e) => setHour12(Number(e.target.value))}
          className="w-[70px]"
          aria-label={`${label} - hour`}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </Select>
        <Select
          value={minute}
          onChange={(e) => setMinute(Number(e.target.value))}
          className="w-[70px]"
          aria-label={`${label} - minute`}
        >
          {Array.from({ length: 60 }, (_, i) => i).map((m) => (
            <option key={m} value={m}>
              {pad(m)}
            </option>
          ))}
        </Select>
        <Select
          value={ampm}
          onChange={(e) => setAmpm(e.target.value as "AM" | "PM")}
          className="w-[70px]"
          aria-label={`${label} - AM/PM`}
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </Select>
      </div>

      {error && <p className="mt-1 text-xs text-loss">{error}</p>}
    </div>
  );
}
