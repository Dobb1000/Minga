"use client";

import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export function Panel({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-5">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-display text-xl font-extrabold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Btn({
  variant = "light",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "light" | "dark" | "yellow" | "danger" | "green" }) {
  const v = {
    light: "border border-[#D5DAE1] bg-white text-[#15161A] hover:bg-[#F3F5F8]",
    dark: "bg-[#15161A] text-white hover:bg-black",
    yellow: "bg-[#FFC81E] text-[#15161A] hover:brightness-95",
    danger: "bg-[#B42318] text-white hover:brightness-110",
    green: "bg-[#18794E] text-white hover:brightness-110",
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition disabled:opacity-50 ${v} ${className}`}
    />
  );
}

/** Zwei-Klick-Bestätigung statt Browser-Dialog */
export function ConfirmBtn({
  label,
  confirmLabel = "Sicher?",
  onConfirm,
  variant = "light",
}: {
  label: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  variant?: "light" | "danger";
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!armed) {
    return (
      <Btn variant={variant} onClick={() => setArmed(true)} className={variant === "light" ? "text-[#B42318]" : ""}>
        {label}
      </Btn>
    );
  }
  return (
    <span className="inline-flex gap-1.5">
      <Btn
        variant="danger"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await onConfirm();
          setBusy(false);
          setArmed(false);
        }}
      >
        {busy ? "…" : confirmLabel}
      </Btn>
      <Btn onClick={() => setArmed(false)}>Abbrechen</Btn>
    </span>
  );
}

export function Badge({ children, color = "#555B66", bg = "#EEF0F3" }: { children: ReactNode; color?: string; bg?: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ color, background: bg }}>
      {children}
    </span>
  );
}

export const STATUS_BADGE = {
  approved: { label: "freigegeben", color: "#12513A", bg: "#DFF2E8" },
  pending: { label: "wartet", color: "#7A5A00", bg: "#FFF6D6" },
  rejected: { label: "abgelehnt", color: "#8F1D1D", bg: "#FDECEC" },
} as const;

export const input =
  "min-h-10 rounded-xl border border-[#C9CFD8] bg-white px-3 text-sm outline-none focus:border-[#15161A]";

export function fmtDateTime(iso: string | null) {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  });
}

export function Toast({ msg, onClose }: { msg: { text: string; error?: boolean } | null; onClose: () => void }) {
  if (!msg) return null;
  return (
    <button
      onClick={onClose}
      className={`fixed right-6 bottom-6 z-50 max-w-sm rounded-2xl px-4 py-3 text-left text-sm font-semibold shadow-lg ${
        msg.error ? "bg-[#B42318] text-white" : "bg-[#15161A] text-white"
      }`}
    >
      {msg.text}
    </button>
  );
}
