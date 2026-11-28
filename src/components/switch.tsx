"use client";

/** Toggle als echter role="switch"-Button – an = Grün (#18794E), Maße wie im Design */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className="relative h-8 w-[52px] shrink-0 rounded-full p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      style={{ background: checked ? "#18794E" : "#C9CFD8" }}
    >
      <span
        className="absolute top-[3px] size-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-[left] duration-150"
        style={{ left: checked ? 23 : 3 }}
      />
    </button>
  );
}
