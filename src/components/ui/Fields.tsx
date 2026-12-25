"use client";

import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/cn";

export const box =
  "h-12 w-full rounded-lg border border-rule bg-card px-3 text-base outline-none transition-colors " +
  "placeholder:text-text-dim/70 focus:border-text-dim focus-visible:outline-2 focus-visible:outline-before";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  maxLength = 80,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <input
        id={id}
        className={box}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

const button = "grid h-12 w-11 shrink-0 place-items-center text-text-dim transition-colors hover:text-text disabled:opacity-35";

/** A number with a button on each side, so that it can be set with a thumb. */
export function NumberField({
  label,
  value,
  onChange,
  onActive,
  min,
  max,
  step = 1,
  unit,
  help,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** Tells when somebody starts and stops working on this field. */
  onActive?: (on: boolean) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
  help?: string;
}) {
  const id = useId();
  const bad = !Number.isFinite(value) || value < min || value > max;
  const to = (next: number) => onChange(Number(Math.min(max, Math.max(min, next)).toFixed(2)));
  const from = Number.isFinite(value) ? value : min;
  return (
    <div onFocus={() => onActive?.(true)} onBlur={() => onActive?.(false)} onPointerEnter={() => onActive?.(true)} onPointerLeave={() => onActive?.(false)}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className={cn("flex items-center rounded-lg border bg-card transition-colors focus-within:border-text-dim", bad ? "border-before" : "border-rule")}>
        <button type="button" className={button} aria-label={`Less: ${label}`} disabled={from <= min} onClick={() => to(from - step)}>
          <Minus className="size-4" />
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1.5">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className="h-12 w-[4.2ch] min-w-0 bg-transparent text-right text-lg font-medium tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            value={Number.isFinite(value) ? value : ""}
            min={min}
            max={max}
            step={step}
            aria-invalid={bad}
            aria-describedby={bad ? `${id}-bad` : help ? `${id}-help` : undefined}
            onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          />
          <span className="text-text-dim">{unit}</span>
        </div>
        <button type="button" className={button} aria-label={`More: ${label}`} disabled={from >= max} onClick={() => to(from + step)}>
          <Plus className="size-4" />
        </button>
      </div>
      {bad ? (
        <p id={`${id}-bad`} className="mt-1 text-[15px] text-before">
          Between {min} and {max} {unit}
        </p>
      ) : (
        help && (
          <p id={`${id}-help`} className="mt-1 text-[15px] text-text-dim">
            {help}
          </p>
        )
      )}
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  hidden = false,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  /** For screen readers only, when the page around it already says what it is. */
  hidden?: boolean;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={hidden ? "sr-only" : "mb-1.5 block font-medium"}>
        {label}
      </label>
      <select id={id} className={box} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
