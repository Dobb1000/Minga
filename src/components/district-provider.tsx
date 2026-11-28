"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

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
  const [districtId, setDistrictId] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const stored = Number(localStorage.getItem(KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setDistrictId(stored);
    setReady(true);
  }, []);

  const setDistrict = useCallback((id: number) => {
    localStorage.setItem(KEY, String(id));
    setDistrictId(id);
    setPickerOpen(false);
  }, []);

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
