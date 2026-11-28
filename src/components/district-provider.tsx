"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./auth-provider";

type Ctx = {
  districtId: number | null;
  ready: boolean;
  setDistrict: (id: number) => void;
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
};

const DistrictContext = createContext<Ctx | null>(null);
const KEY = "minga.district";

export function DistrictProvider({ children }: { children: ReactNode }) {
  const { session, profile, updateProfile } = useAuth();
  const [districtId, setDistrictId] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const stored = Number(localStorage.getItem(KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setDistrictId(stored);
    setReady(true);
  }, []);

  // Google-Login: Profil hat noch kein Viertel → das auf dem Gerät gewählte übernehmen
  useEffect(() => {
    if (profile && !profile.district_id && districtId) updateProfile({ district_id: districtId });
  }, [profile, districtId, updateProfile]);

  // Eingeloggt: Viertel aus dem Profil hat Vorrang (Header-Chip = Profil)
  useEffect(() => {
    if (!profile?.district_id) return;
    localStorage.setItem(KEY, String(profile.district_id));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDistrictId(profile.district_id);
  }, [profile?.district_id]);

  const setDistrict = useCallback(
    (id: number) => {
      localStorage.setItem(KEY, String(id));
      setDistrictId(id);
      setPickerOpen(false);
      if (session) updateProfile({ district_id: id });
    },
    [session, updateProfile],
  );

  return (
    <DistrictContext
      value={{
        districtId,
        ready,
        setDistrict,
        pickerOpen,
        openPicker: () => setPickerOpen(true),
        closePicker: () => setPickerOpen(false),
      }}
    >
      {children}
    </DistrictContext>
  );
}

export function useDistrict() {
  const ctx = useContext(DistrictContext);
  if (!ctx) throw new Error("useDistrict muss innerhalb von <DistrictProvider> verwendet werden");
  return ctx;
}
