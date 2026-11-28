"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { useDistrict } from "@/components/district-provider";
import { IconCamera } from "@/components/icons";
import { BackButton, ErrorBox, Field, InfoBox, YellowButton, authError } from "@/components/screen-header";
import { getSupabase } from "@/lib/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import { uploadAvatar } from "@/lib/utils";
import { requestPushAsk } from "@/components/push-ask";

/** Alle 25 Münchner Stadtbezirke – Kurzname auf dem Chip, voller Name als Tooltip */
const CHIPS = DISTRICTS.map((d) => ({ id: d.id, label: d.short, full: d.name }));

export default function RegisterPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const { districtId, setDistrict } = useDistrict();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [district, setChoice] = useState<number | null>(districtId);
  const [query, setQuery] = useState("");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Das Passwort braucht mindestens 8 Zeichen.");
    if (!district) return setError("Wähl noch dein Viertel aus.");
    if (!terms) return setError("Bitte akzeptiere die Nutzungsbedingungen und die Datenschutzerklärung.");

    setBusy(true);
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim(), district_id: district } },
    });
    if (error) {
      setBusy(false);
      return setError(authError(error.message));
    }

    if (!data.session) {
      // „Confirm email“ ist in Supabase noch an
      setBusy(false);
      return setInfo("Fast geschafft! Bestätige deine E-Mail und log dich dann ein.");
    }

    if (file) {
      try {
        const path = await uploadAvatar(data.session.user.id, file);
        await supabase.from("profiles").update({ avatar_path: path }).eq("id", data.session.user.id);
      } catch {
        /* Profilbild ist optional */
      }
    }
    await refreshProfile();
    setDistrict(district);
    requestPushAsk(); // auf dem nächsten Screen fragen, ob Push-Benachrichtigungen gewünscht sind
    router.push("/profil");
  }

  return (
    <form onSubmit={submit} className="flex min-h-full flex-col gap-[18px] px-6 pt-[18px] pb-8">
      <div className="flex items-center gap-2">
        <BackButton href="/login" label="Zurück zum Login" />
      </div>

      <div>
        <h1 className="font-display text-[30px] leading-tight font-extrabold">Werd Teil von minga.</h1>
        <p className="mt-1.5 text-[15px] text-[#555B66]">Ein Konto, und München zeigt dir seine schönste Seite.</p>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setFile(f);
          setPreview(URL.createObjectURL(f));
        }}
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        aria-label="Profilbild auswählen"
        className="flex size-[104px] flex-col items-center justify-center gap-1 self-center overflow-hidden rounded-full border-2 border-dashed border-[#B9C0CB] bg-white text-xs font-semibold text-[#555B66]"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <>
            <IconCamera size={24} />
            Profilbild
          </>
        )}
      </button>

      <div className="flex flex-col gap-3">
        <Field
          label="Name"
          autoComplete="name"
          placeholder="Wie sollen wir dich nennen?"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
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
          autoComplete="new-password"
          placeholder="mind. 8 Zeichen"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Dein Viertel</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Viertel suchen, z. B. Giesing"
          aria-label="Viertel suchen"
          className="h-11 rounded-[14px] border border-[#C9CFD8] bg-white px-3.5 text-[15px] outline-none focus:border-[#15161A]"
        />
        <div className="flex max-h-[232px] flex-wrap gap-2 overflow-y-auto pr-1">
          {CHIPS.filter((c) => {
            const q = query.trim().toLowerCase();
            return !q || c.full.toLowerCase().includes(q) || c.label.toLowerCase().includes(q) || c.id === district;
          }).map((c) => {
            const on = district === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                title={c.full}
                onClick={() => setChoice(c.id)}
                className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold ${
                  on ? "border-[#15161A] bg-[#15161A] text-white" : "border-[#C9CFD8] bg-white text-[#15161A]"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        {district && (
          <span className="text-xs text-[#555B66]">Gewählt: {DISTRICTS.find((d) => d.id === district)?.name}</span>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-snug text-[#3A3F48]">
        <input
          type="checkbox"
          checked={terms}
          onChange={() => setTerms(!terms)}
          className="m-0 size-5 shrink-0 accent-[#15161A]"
        />
        Ich akzeptiere die Nutzungsbedingungen und die Datenschutzerklärung.
      </label>

      {error && <ErrorBox>{error}</ErrorBox>}
      {info && <InfoBox>{info}</InfoBox>}

      <YellowButton type="submit" disabled={busy}>
        {busy ? "Konto wird erstellt …" : "Konto erstellen"}
      </YellowButton>

      <span className="text-center text-[15px]">
        Schon dabei?{" "}
        <Link href="/login" className="font-bold text-[#1D5FBF]">
          Einloggen
        </Link>
      </span>
    </form>
  );
}
