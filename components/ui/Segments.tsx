import { cn } from "@/lib/cn";
import { radioLabelFocus } from "./RadioInput";

export interface Segment<Value extends string | number> {
  value: Value;
  label: string;
  /** What is drawn when the label is too long for a segment. The label is still what is read out. */
  short?: string;
  disabled?: boolean;
}

interface SegmentsProps<Value extends string | number> {
  /** What is being chosen. Read out before the choices, not drawn. */
  legend: string;
  name: string;
  options: Segment<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
  /** The whole choice is out of reach for a moment, while a payment opens. */
  disabled?: boolean;
  /** Across the whole width on phones. */
  wide?: boolean;
}

/**
 * One choice among a few, all in sight: Usage's period, Billing's currency.
 * Native radios (arrow keys move between them, the group is announced as
 * one choice), drawn as a row of segments. Each is 44px tall, the minimum
 * tap target.
 */
export function Segments<Value extends string | number>({ legend, name, options, value, onChange, disabled, wide = false }: SegmentsProps<Value>) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className={cn("rounded-md border border-line p-0.5", wide ? "flex sm:inline-flex" : "inline-flex")}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative flex h-11 min-w-14 items-center justify-center rounded-sm px-3 text-sm whitespace-nowrap tabular-nums",
              wide ? "flex-1" : "flex-none",
              "transition-colors duration-(--dur-fast) ease-zox",
              "text-ink-2 has-[:checked]:bg-wash has-[:checked]:font-medium has-[:checked]:text-ink",
              option.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:text-ink",
              // High contrast mode drops the fill that marks the choice.
              "forced-colors:has-[:checked]:underline",
              radioLabelFocus,
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.short ? (
              <>
                <span aria-hidden="true">{option.short}</span>
                <span className="sr-only">{option.label}</span>
              </>
            ) : (
              option.label
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
