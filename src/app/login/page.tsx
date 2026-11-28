"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, inputClass } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { useDistricts } from "@/lib/use-districts";

export default function LoginPage() {
  const router = useRouter();
  const { session } = useAuth();
  const districts = useDistricts();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const supabase = getSupabase();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username: username.trim(), district_id: districtId } },
      });
      if (error) setError(error.message);
      else if (!data.session) setInfo("Fast geschafft! Bestätige deine E-Mail und logge dich dann ein.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6 py-8">
      <div className="text-center">
        <h1 className="font-display text-5xl font-semibold">
          minga<span className="text-sky-600">.</span>
        </h1>
        <p className="mt-2 text-stone-600">Dein München von seiner schönsten Seite.</p>
      </div>

      <Card className="space-y-4 p-6">
        <div className="flex rounded-full bg-stone-100 p-1 text-sm font-medium">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 rounded-full py-2 ${mode === m ? "bg-white shadow-sm" : "text-stone-500"}`}
            >
              {m === "login" ? "Einloggen" : "Registrieren"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <>
              <input
                className={inputClass}
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={24}
                required
              />
              <select
                className={inputClass}
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                required
              >
                <option value="">Dein Viertel …</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </>
          )}
          <input
            className={inputClass}
            type="email"
            placeholder="E-Mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className={inputClass}
            type="password"
            placeholder="Passwort"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          {info && <p className="text-sm text-sky-700">{info}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "…" : mode === "login" ? "Los geht's" : "Account erstellen"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
