"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { setDailyUser } from "./daily-progress";

type AuthState = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Omit<Profile, "id" | "created_at">>) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(
    async (userId: string | undefined) => {
      if (!userId) return setProfile(null);
      let { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (!data) {
        // Konto ohne Profil (z. B. vor der Profil-Migration angelegt) → anlegen und neu laden
        await supabase.rpc("ensure_profile");
        ({ data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle());
      }
      setProfile((data as Profile | null) ?? null);
    },
    [supabase],
  );

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // nicht im Callback awaiten (Supabase-Empfehlung)
      setTimeout(() => loadProfile(s?.user.id), 0);

      if (event === "PASSWORD_RECOVERY" && location.pathname !== "/einstellungen") {
        location.replace("/einstellungen?passwort=neu");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase, loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session?.user.id), [loadProfile, session]);

  // Tagesaufgaben & Streak gibt es nur mit Konto
  useEffect(() => {
    if (!loading) setDailyUser(session?.user.id ?? null);
  }, [session, loading]);

  const updateProfile = useCallback<AuthState["updateProfile"]>(
    async (patch) => {
      if (!session) return "Nicht eingeloggt";
      setProfile((p) => (p ? { ...p, ...patch } : p)); // optimistisch
      const { error } = await supabase.from("profiles").update(patch).eq("id", session.user.id);
      if (error) {
        await loadProfile(session.user.id);
        return error.message;
      }
      return null;
    },
    [supabase, session, loadProfile],
  );

  const signOut = useCallback(async () => {
    // nur dieses Gerät abmelden – sonst fliegen auch Handy, Laptop & Admin-Dashboard raus
    await supabase.auth.signOut({ scope: "local" });
    setProfile(null);
  }, [supabase]);

  return (
    <AuthContext value={{ session, profile, loading, refreshProfile, updateProfile, signOut }}>{children}</AuthContext>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth muss innerhalb von <AuthProvider> verwendet werden");
  return ctx;
}
