"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Auf dem Handy läuft minga. nur als installierte App (PWA).
 * Im Handy-Browser erscheint stattdessen eine Anleitung zum Installieren.
 * Desktop & Admin bleiben normal nutzbar. Notausgang zum Testen: ?web=1
 */

type Platform = "ios-safari" | "ios-other" | "android" | "desktop";
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function detect(): { platform: Platform; standalone: boolean } {
  const ua = navigator.userAgent;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isIOS = /iPhone|iPod/.test(ua) || (/iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 && /Mobile/.test(ua));
  if (isIOS) {
    // Chrome, Firefox, Edge, In-App-Browser (Instagram, WhatsApp …) → besser in Safari öffnen
    const other = /CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV|Line|WhatsApp|Snapchat|TikTok/i.test(ua);
    return { platform: other ? "ios-other" : "ios-safari", standalone };
  }
  if (/Android/i.test(ua) && /Mobile/i.test(ua)) return { platform: "android", standalone };
  return { platform: "desktop", standalone };
}

export function InstallGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"checking" | "ok" | { platform: Platform }>("checking");
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Service Worker nur im Production-Build (im Dev-Modus würde er beim Entwickeln stören)
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
      else navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    }

    const params = new URLSearchParams(location.search);
    if (params.get("web") === "1") sessionStorage.setItem("minga.web", "1");
    const bypass = sessionStorage.getItem("minga.web") === "1" || location.pathname.startsWith("/admin");

    const { platform, standalone } = detect();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(platform === "desktop" || standalone || bypass ? "ok" : { platform });

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (state === "checking") return <div className="min-h-dvh bg-[#F3F5F8]" />;
  if (state === "ok") return <>{children}</>;
  return <InstallGuide platform={state.platform} prompt={prompt} installed={installed} />;
}

/* ---------------------------------------------------------------- */

function InstallGuide({
  platform,
  prompt,
  installed,
}: {
  platform: Platform;
  prompt: BeforeInstallPromptEvent | null;
  installed: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(location.origin);
      setCopied(true);
    } catch {
      /* ignorieren */
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col bg-[#F3F5F8] px-6 pt-[max(48px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-4 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="size-20 rounded-[22px] shadow-md" />
        <h1 className="font-display text-[30px] leading-tight font-extrabold">
          Hol dir minga.
          <br />
          auf den Home-Bildschirm
        </h1>
        <p className="text-[15px] text-[#555B66]">
          minga. läuft als App – ohne App Store, in 10 Sekunden installiert. Danach öffnest du sie einfach wie jede andere App.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        {platform === "ios-safari" && (
          <>
            <Step n={1}>
              Tippe unten auf <ShareIcon /> <strong>Teilen</strong>
            </Step>
            <Step n={2}>
              Scroll etwas runter und wähle <strong>„Zum Home-Bildschirm“</strong> <PlusSquare />
            </Step>
            <Step n={3}>
              Oben rechts auf <strong>„Hinzufügen“</strong> tippen
            </Step>
            <Step n={4}>
              <strong>minga.</strong> auf dem Home-Bildschirm öffnen – fertig! 🎉
            </Step>
          </>
        )}

        {platform === "ios-other" && (
          <>
            <div className="rounded-2xl bg-[#FFF6D6] p-4 text-[15px] leading-snug text-[#7A5A00]">
              Auf dem iPhone klappt das Installieren am zuverlässigsten in <strong>Safari</strong>.
            </div>
            <Step n={1}>Link kopieren</Step>
            <button onClick={copyLink} className="min-h-[52px] rounded-2xl bg-[#FFC81E] text-base font-bold">
              {copied ? "Link kopiert ✓" : "Link kopieren"}
            </button>
            <Step n={2}>
              <strong>Safari</strong> öffnen, Link einfügen und dort den Schritten folgen
            </Step>
          </>
        )}

        {platform === "android" && (
          <>
            {installed ? (
              <div className="rounded-2xl bg-[#DFF2E8] p-4 text-[15px] text-[#12513A]">
                Installiert! 🎉 Öffne <strong>minga.</strong> jetzt über das Icon auf deinem Startbildschirm.
              </div>
            ) : prompt ? (
              <button
                onClick={() => prompt.prompt()}
                className="min-h-[56px] rounded-2xl bg-[#FFC81E] text-[17px] font-bold"
              >
                minga. installieren
              </button>
            ) : (
              <>
                <Step n={1}>
                  Tippe oben rechts auf das Menü <strong>⋮</strong>
                </Step>
                <Step n={2}>
                  Wähle <strong>„App installieren“</strong> oder <strong>„Zum Startbildschirm hinzufügen“</strong>
                </Step>
                <Step n={3}>
                  <strong>minga.</strong> über das Icon auf dem Startbildschirm öffnen 🎉
                </Step>
              </>
            )}
          </>
        )}
      </div>

      {platform === "ios-safari" && (
        <div className="mt-auto flex flex-col items-center gap-1 pt-8 text-[#555B66]" aria-hidden="true">
          <span className="text-sm font-semibold">Das Teilen-Symbol findest du hier unten</span>
          <span className="animate-bounce text-2xl">↓</span>
        </div>
      )}
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4 text-[15px] leading-snug">
      <span className="font-display flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FFC81E] text-lg font-extrabold">
        {n}
      </span>
      <span className="[&_svg]:mx-0.5 [&_svg]:inline [&_svg]:align-[-4px]">{children}</span>
    </div>
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1D5FBF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Teilen-Symbol" role="img">
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M6 11v9h12v-9" />
    </svg>
  );
}

function PlusSquare() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#15161A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}
