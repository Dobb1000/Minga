import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeft } from "./icons";

export function BackButton({ href, label = "Zurück" }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
      <IconChevronLeft />
    </Link>
  );
}

export function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input
        {...props}
        className="h-[52px] rounded-[14px] border border-[#C9CFD8] bg-white px-3.5 text-base font-normal outline-none focus:border-[#15161A]"
      />
    </label>
  );
}

export function YellowButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-[54px] w-full rounded-2xl bg-[#FFC81E] text-[17px] font-bold text-[#15161A] transition active:scale-[0.99] disabled:opacity-50 ${props.className ?? ""}`}
    />
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm leading-snug text-[#8F1D1D]">
      {children}
    </div>
  );
}

export function InfoBox({ children }: { children: ReactNode }) {
  return <div role="status" className="rounded-xl bg-[#DFF2E8] px-3 py-2.5 text-sm leading-snug text-[#12513A]">{children}</div>;
}

export function AppIcon() {
  return (
    <Image
      src="/logo.png"
      alt="minga."
      width={522}
      height={168}
      priority
      className="h-[52px] w-auto"
    />
  );
}

/** Supabase-Fehler auf Deutsch */
export function authError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "E-Mail oder Passwort stimmt nicht.";
  if (m.includes("already registered")) return "Mit dieser E-Mail gibt es schon ein Konto.";
  if (m.includes("provider is not enabled") || m.includes("unsupported provider"))
    return "Dieser Login ist noch nicht eingerichtet – nimm vorerst E-Mail und Passwort.";
  if (m.includes("password should be")) return "Das Passwort ist zu kurz (mind. 8 Zeichen).";
  if (m.includes("email not confirmed")) return "Bitte bestätige zuerst deine E-Mail.";
  if (m.includes("rate limit") || m.includes("too many requests") || m.includes("for security purposes"))
    return "Zu viele Versuche – warte kurz und probier's nochmal.";
  return msg;
}
