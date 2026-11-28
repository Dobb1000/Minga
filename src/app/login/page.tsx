"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { AppIcon, ErrorBox, Field, InfoBox, YellowButton, authError } from "@/components/screen-header";
import { getSupabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Schon eingeloggt (z. B. nach Google-Redirect) → zur App
  useEffect(() => {
    if (session && !busy) router.replace("/");
  }, [session, busy, router]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      return setError(authError(error.message));
    }
    router.push("/");
  }

  async function forgot() {
    setError(null);
    setInfo(null);
    if (forgotBusy) return;

    const recipient = email.trim();
    if (!recipient) return setError("Gib zuerst oben deine E-Mail ein.");

    setForgotBusy(true);
    try {
      const publicUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || location.origin;
      const { error } = await getSupabase().auth.resetPasswordForEmail(recipient, {
        redirectTo: `${publicUrl}/einstellungen?passwort=neu`,
      });
      if (error) {
        setError(authError(error.message));
      } else {
        setInfo("Wir haben dir einen Link zum Zurücksetzen geschickt. Schau auch im Spamordner nach.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Die E-Mail konnte nicht versendet werden.");
    } finally {
      setForgotBusy(false);
    }
  }

  async function oauth(provider: "google") {
    setError(null);
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}/` },
    });
    if (error) setError(authError(error.message));
  }

  return (
    <form onSubmit={login} className="flex min-h-full flex-col gap-[22px] px-6 pt-14 pb-8">
      <div className="flex flex-col items-center gap-3.5 pt-5 text-center">
        <AppIcon />
        <h1 className="font-display text-[30px] leading-none font-extrabold">Servus!</h1>
        <p className="text-[15px] text-[#555B66]">Schön, dass du da bist.</p>
      </div>

      <div className="flex flex-col gap-3">
        <Field
          label="E-Mail"
          type="email"
          autoComplete="email"
          placeholder="du@beispiel.de"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Field
          label="Passwort"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button
          type="button"
          onClick={forgot}
          disabled={forgotBusy}
          className="flex min-h-8 items-center self-end text-sm font-semibold text-[#1D5FBF] disabled:opacity-60"
        >
          {forgotBusy ? "Wird gesendet …" : "Passwort vergessen?"}
        </button>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {info && <InfoBox>{info}</InfoBox>}

      <YellowButton type="submit" disabled={busy}>
        {busy ? "Einen Moment …" : "Einloggen"}
      </YellowButton>

      <div className="flex items-center gap-3 text-[13px] text-[#555B66]">
        <span className="h-px flex-1 bg-[#D5DAE1]" />
        oder
        <span className="h-px flex-1 bg-[#D5DAE1]" />
      </div>

      <button type="button" onClick={() => oauth("google")} className="min-h-[52px] rounded-2xl border border-[#C9CFD8] bg-white text-base font-semibold">
        Mit Google anmelden
      </button>

      <div className="mt-auto flex flex-col items-center gap-1 pt-2 text-[15px]">
        <span>
          Noch kein Konto?{" "}
          <Link href="/registrieren" className="font-bold text-[#1D5FBF]">
            Registrieren
          </Link>
        </span>
        <Link href="/" className="flex min-h-11 items-center text-sm text-[#555B66] underline">
          Erstmal nur umschauen
        </Link>
      </div>
    </form>
  );
}
