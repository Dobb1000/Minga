"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { useDistrict } from "@/components/district-provider";
import { IconChevronRight } from "@/components/icons";
import { BackButton, ErrorBox, Field, InfoBox, YellowButton, authError } from "@/components/screen-header";
import { Switch } from "@/components/switch";
import { getThemeMode, setThemeMode, type ThemeMode } from "@/lib/theme-mode";
import { PUSH_HINT, disablePush, enablePush, getPushState, syncPush, type PushState } from "@/lib/push";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type Sheet = "name" | "email" | "password" | null;
type ToggleKey = "notify_morning" | "notify_challenge" | "notify_moments" | "share_anon" | "use_location";

export default function EinstellungenPage() {
  const router = useRouter();
  const { session, profile, loading, updateProfile, signOut } = useAuth();
  const { openPicker } = useDistrict();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  // Kommt man über den „Passwort vergessen“-Link, direkt das Passwort-Formular öffnen
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(location.search).get("passwort") === "neu") setSheet("password");
  }, []);

  if (!session || !profile) {
    return (
      <div className="flex flex-col gap-3.5 px-4 pt-[18px]">
        <BackButton href="/profil" label="Zurück zum Profil" />
        <div className="h-[300px] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const toggle = (key: ToggleKey) => async (value: boolean) => {
    if (key === "use_location" && value && "geolocation" in navigator) {
      // Browser fragt um Erlaubnis; bei Ablehnung bleibt der Schalter aus
      const ok = await new Promise<boolean>((res) =>
        navigator.geolocation.getCurrentPosition(() => res(true), () => res(false), { timeout: 8000 }),
      );
      if (!ok) return setNotice("Standortfreigabe wurde abgelehnt – du kannst sie in den Browser-Einstellungen erlauben.");
    }
    const err = await updateProfile({ [key]: value } as Partial<Profile>);
    if (err) setNotice(err);
  };

  async function logout() {
    await signOut();
    router.push("/login");
  }

  async function deleteAccount() {
    if (profile?.avatar_path) await getSupabase().storage.from("avatars").remove([profile.avatar_path]);
    const { error } = await getSupabase().rpc("delete_my_account");
    if (error) return setNotice(error.message);
    await signOut();
    localStorage.removeItem("minga.name");
    router.push("/login");
  }

  const districtName = profile.district_id ? districtShort(profile.district_id) : "Noch nicht gewählt";

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-[18px] pb-8">
      <div className="flex items-center gap-3">
        <BackButton href="/profil" label="Zurück zum Profil" />
        <h1 className="font-display text-[26px] font-extrabold">Einstellungen</h1>
      </div>

      {notice && (
        <button onClick={() => setNotice(null)} className="text-left">
          <ErrorBox>{notice}</ErrorBox>
        </button>
      )}

      <Group title="Konto">
        <Row label="Name" value={profile.name || "–"} onClick={() => setSheet("name")} />
        <Row label="E-Mail" value={session.user.email ?? "–"} onClick={() => setSheet("email")} />
        <Row label="Mein Viertel" value={districtName} onClick={openPicker} />
        <Row label="Passwort ändern" onClick={() => setSheet("password")} last />
      </Group>

      <Group title="Benachrichtigungen">
        <PushRow onError={setNotice} />
        <ToggleRow label="Morgen-Push" hint="Täglich um 7:30 Uhr" checked={profile.notify_morning} onChange={toggle("notify_morning")} />
        <ToggleRow label="Tageschallenge" hint="Erinnerung am Mittag" checked={profile.notify_challenge} onChange={toggle("notify_challenge")} />
        <ToggleRow
          label="Neue Momente im Viertel"
          hint="Höchstens einmal am Tag"
          checked={profile.notify_moments}
          onChange={toggle("notify_moments")}
          last
        />
      </Group>

      <Group title="Privatsphäre & App">
        <ToggleRow label="Momente anonym teilen" hint="Standard beim Posten" checked={profile.share_anon} onChange={toggle("share_anon")} />
        <ToggleRow label="Standort nutzen" hint="Für Inhalte aus deinem Viertel" checked={profile.use_location} onChange={toggle("use_location")} />
        <ThemeRow />
      </Group>

      <section className="flex flex-col rounded-[20px] bg-white px-4">
        <button onClick={logout} className="min-h-14 border-b border-[#E7EAEF] text-left text-[15px] font-semibold">
          Abmelden
        </button>
        {confirmDelete ? (
          <div className="flex flex-col gap-2.5 py-3">
            <p className="text-sm leading-snug text-[#B42318]">
              Dein Konto wird endgültig gelöscht. Deine geteilten Momente bleiben anonym erhalten.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(false)} className="min-h-11 flex-1 rounded-xl bg-[#F3F5F8] text-sm font-semibold">
                Abbrechen
              </button>
              <button onClick={deleteAccount} className="min-h-11 flex-1 rounded-xl bg-[#B42318] text-sm font-bold text-white">
                Endgültig löschen
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="min-h-14 text-left text-[15px] font-semibold text-[#B42318]">
            Konto löschen
          </button>
        )}
      </section>
      <span className="text-center text-xs text-[#555B66]">minga. · Version 0.1 · HackaTUM 2026</span>

      {sheet && <EditSheet kind={sheet} profile={profile} email={session.user.email ?? ""} onClose={() => setSheet(null)} />}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="label-caps px-1.5 pt-1 text-[#555B66]">{title}</h2>
      <section className="flex flex-col rounded-[20px] bg-white px-4">{children}</section>
    </>
  );
}

function Row({ label, value, onClick, last }: { label: string; value?: string; onClick: () => void; last?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-14 w-full items-center justify-between gap-2.5 text-left text-[15px] ${
        last ? "" : "border-b border-[#E7EAEF]"
      }`}
    >
      <span className="font-medium">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-[#555B66]">
        <span className="truncate">{value}</span>
        <IconChevronRight size={18} color="#9AA0AA" />
      </span>
    </button>
  );
}

/** Push für DIESES Gerät an/aus (Erlaubnis + Abo). Die Schalter darunter steuern, welche Pushs man bekommt. */
function PushRow({ onError }: { onError: (msg: string) => void }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPushState().then((s) => {
      setState(s);
      if (s === "on") syncPush(); // Gerät nach dem Login dem Konto zuordnen
    });
  }, []);

  async function change(on: boolean) {
    setBusy(true);
    try {
      const next = on ? await enablePush() : await disablePush();
      setState(next);
      if (on && next === "denied") onError("Benachrichtigungen sind blockiert – erlaube sie in den Einstellungen deines Geräts für minga.");
    } catch (e) {
      onError(`Push konnte nicht eingerichtet werden: ${e instanceof Error ? e.message : e}`);
      setState(await getPushState());
    }
    setBusy(false);
  }

  const locked = !state || state === "unsupported" || state === "install" || state === "denied";
  return (
    <ToggleRow
      label="Push-Benachrichtigungen"
      hint={state ? PUSH_HINT[state] : "…"}
      checked={state === "on"}
      onChange={change}
      disabled={busy || locked}
    />
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  disabled,
  last,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`flex min-h-[60px] items-center justify-between gap-3 py-2 ${last ? "" : "border-b border-[#E7EAEF]"}`}>
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-medium">{label}</span>
        {hint && <span className="text-[13px] text-[#555B66]">{hint}</span>}
      </span>
      <Switch label={label} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

/** Bottom-Sheet zum Bearbeiten von Name, E-Mail oder Passwort */
function EditSheet({ kind, profile, email, onClose }: { kind: Exclude<Sheet, null>; profile: Profile; email: string; onClose: () => void }) {
  const { updateProfile } = useAuth();
  const [value, setValue] = useState(kind === "name" ? profile.name : kind === "email" ? email : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const title = { name: "Name ändern", email: "E-Mail ändern", password: "Neues Passwort" }[kind];

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const auth = getSupabase().auth;
    if (kind === "name") {
      const err = await updateProfile({ name: value.trim() });
      setBusy(false);
      return err ? setError(err) : onClose();
    }
    if (kind === "password") {
      if (value.length < 8) {
        setBusy(false);
        return setError("Mindestens 8 Zeichen.");
      }
      const { error } = await auth.updateUser({ password: value });
      setBusy(false);
      if (error) return setError(authError(error.message));
      history.replaceState(null, "", "/einstellungen");
      return onClose();
    }
    const { error } = await auth.updateUser({ email: value.trim() });
    setBusy(false);
    if (error) return setError(authError(error.message));
    setInfo("Check dein Postfach – die neue Adresse muss noch bestätigt werden.");
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col gap-4 rounded-t-[28px] bg-[#F3F5F8] px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-[#C9CFD8]" />
        <h2 className="font-display text-xl font-extrabold">{title}</h2>
        <Field
          label={kind === "name" ? "Name" : kind === "email" ? "E-Mail" : "Passwort (mind. 8 Zeichen)"}
          type={kind === "password" ? "password" : kind === "email" ? "email" : "text"}
          autoComplete={kind === "password" ? "new-password" : kind}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          required
        />
        {error && <ErrorBox>{error}</ErrorBox>}
        {info && <InfoBox>{info}</InfoBox>}
        <YellowButton type="submit" disabled={busy}>
          {busy ? "Speichert …" : "Speichern"}
        </YellowButton>
        <button type="button" onClick={onClose} className="min-h-11 text-sm font-semibold text-[#555B66]">
          Abbrechen
        </button>
      </form>
    </div>
  );
}

/** Darstellung: System / Hell / Dunkel (pro Gerät gespeichert) */
function ThemeRow() {
  const [mode, setMode] = useState<ThemeMode>("system");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(getThemeMode());
  }, []);
  const options: { key: ThemeMode; label: string }[] = [
    { key: "system", label: "System" },
    { key: "light", label: "Hell" },
    { key: "dark", label: "Dunkel" },
  ];
  return (
    <div className="flex min-h-[60px] items-center justify-between gap-3 py-2">
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-medium">Dunkler Modus</span>
        <span className="text-[13px] text-[#555B66]">„System“ folgt deinem Handy</span>
      </span>
      <div role="radiogroup" aria-label="Darstellung" className="flex shrink-0 rounded-full bg-[#E7EAEF] p-1 text-xs font-semibold">
        {options.map((o) => (
          <button
            key={o.key}
            role="radio"
            aria-checked={mode === o.key}
            onClick={() => {
              setMode(o.key);
              setThemeMode(o.key);
            }}
            className={`rounded-full px-2.5 py-1.5 ${mode === o.key ? "bg-[#FFC81E] text-[#15161A]" : "text-[#555B66]"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
