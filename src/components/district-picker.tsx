"use client";

import { DISTRICTS } from "@/lib/districts";
import { useDistrict } from "./district-provider";
import { IconCheck, IconPin } from "./icons";

/** Onboarding (ohne Viertel) bzw. Viertel-Wechsel (über den Button oben rechts) */
export function DistrictPicker({ allowOnboarding = true }: { allowOnboarding?: boolean }) {
  const { districtId, ready, setDistrict, pickerOpen, closePicker } = useDistrict();
  const onboarding = allowOnboarding && ready && districtId === null;
  if (!onboarding && !pickerOpen) return null;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#F3F5F8]">
      <div className="flex flex-col gap-2 px-5 pt-8 pb-4">
        {onboarding ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="minga." width={522} height={168} className="h-12 w-auto self-start" />
            <h1 className="font-display mt-4 text-2xl font-semibold">Servus! Wo wohnst du?</h1>
            <p className="text-[15px] text-[#555B66]">
              minga. zeigt dir das Schöne an München – bevorzugt aus deinem Viertel.
            </p>
          </>
        ) : (
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl font-semibold">Viertel wählen</h1>
            <button
              onClick={closePicker}
              className="min-h-11 rounded-full border border-[#D5DAE1] bg-white px-4 text-sm font-semibold"
            >
              Fertig
            </button>
          </div>
        )}
      </div>
      <ul className="flex-1 space-y-2 overflow-y-auto px-4 pb-8">
        {DISTRICTS.map((d) => {
          const active = d.id === districtId;
          return (
            <li key={d.id}>
              <button
                onClick={() => setDistrict(d.id)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-semibold ${
                  active ? "bg-[#FFC81E]" : "bg-white"
                }`}
              >
                <IconPin size={18} />
                <span className="flex-1">{d.name}</span>
                {active && <IconCheck size={20} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
