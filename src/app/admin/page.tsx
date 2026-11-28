"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminContent } from "@/components/admin/content";
import { AdminMoments } from "@/components/admin/moments";
import { AdminOverview } from "@/components/admin/overview";
import { AdminPush } from "@/components/admin/push";
import { AdminSettings } from "@/components/admin/settings";
import { Toast } from "@/components/admin/ui";
import { AdminUsers } from "@/components/admin/users";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/avatar";

const TABS = [
  { key: "overview", label: "Übersicht" },
  { key: "moments", label: "Momente" },
  { key: "users", label: "Nutzer" },
  { key: "content", label: "Inhalte" },
  { key: "push", label: "Push" },
  { key: "settings", label: "Einstellungen" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function AdminPage() {
  const { session, profile, loading } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  const notify = useCallback((text: string, error?: boolean) => {
    setToast({ text, error });
    setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 3500);
  }, []);

  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center bg-[#F3F5F8] text-[#555B66]">Lädt …</div>;
  }

  if (!session) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F3F5F8] p-6 text-center">
        <h1 className="font-display text-3xl font-extrabold">Bitte einloggen</h1>
        <Link href="/login" className="font-semibold text-[#1D5FBF]">
          Zum Login
        </Link>
      </div>
    );
  }

  if (!profile?.is_admin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F3F5F8] p-6 text-center">
        <h1 className="font-display text-3xl font-extrabold">Kein Zugriff</h1>
        <p className="max-w-md text-[#555B66]">
          Das Admin-Dashboard ist nur für Admins. Ein bestehender Admin kann dich unter „Nutzer“ freischalten.
        </p>
        <p className="text-sm text-[#555B66]">
          Eingeloggt als <strong>{session.user.email}</strong>
          {!profile && " – Profil wird geladen bzw. fehlt"}
        </p>
        <Link href="/" className="font-semibold text-[#1D5FBF]">
          Zurück zur App
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-[#F3F5F8] text-[#15161A]">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-[#E1E5EB] bg-white p-4 md:flex">
        <div className="flex items-center gap-2 px-2 pt-2 pb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="minga." width={522} height={168} className="h-8 w-auto" />
          <span className="text-xs font-bold tracking-wide text-[#5B3FD1] uppercase">Admin</span>
        </div>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
              tab === t.key ? "bg-[#FFC81E]" : "hover:bg-[#F3F5F8]"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="mt-auto flex items-center gap-2.5 rounded-xl p-2">
          <Avatar name={profile.name} path={profile.avatar_path} size={36} border={0} />
          <div className="min-w-0 text-sm">
            <div className="truncate font-semibold">{profile.name}</div>
            <Link href="/" className="text-xs text-[#1D5FBF]">
              Zur App →
            </Link>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-5 p-5 md:p-8">
        {/* Mobile: Tabs oben */}
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t.key ? "bg-[#FFC81E]" : "bg-white"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <h1 className="font-display text-3xl font-extrabold">{TABS.find((t) => t.key === tab)?.label}</h1>

        {tab === "overview" && <AdminOverview goTo={(t) => setTab(t as Tab)} />}
        {tab === "moments" && <AdminMoments notify={notify} />}
        {tab === "users" && <AdminUsers notify={notify} />}
        {tab === "content" && <AdminContent notify={notify} />}
        {tab === "push" && <AdminPush notify={notify} />}
        {tab === "settings" && <AdminSettings notify={notify} />}
      </main>

      <Toast msg={toast} onClose={() => setToast(null)} />
    </div>
  );
}
