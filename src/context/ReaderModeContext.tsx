import React, { createContext, useContext, useEffect, useState } from 'react';

export type ReaderMode = 'everyday' | 'scholar';
export type CalibrationStatus = 'spot_on' | 'early' | 'late' | 'missed';

export interface CalibrationEntry {
  key: string;
  label: string;
  status: CalibrationStatus;
  note?: string;
  updatedAt: string;
}

interface ReaderModeContextValue {
  readerMode: ReaderMode;
  setReaderMode: (mode: ReaderMode) => void;
  calibrations: Record<string, CalibrationEntry>;
  setCalibration: (profileKey: string, entry: Omit<CalibrationEntry, 'updatedAt'>) => void;
  clearCalibration: (profileKey: string, itemKey: string) => void;
}

const CALIBRATION_STORAGE_KEY = 'jyotish_calibrations_v1';

const ReaderModeContext = createContext<ReaderModeContextValue | null>(null);

export const ReaderModeProvider: React.FC<{
  readerMode: ReaderMode;
  setReaderMode: (mode: ReaderMode) => void;
  children: React.ReactNode;
}> = ({ readerMode, setReaderMode, children }) => {
  const [calibrations, setCalibrations] = useState<Record<string, CalibrationEntry>>(() => {
    try {
      const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, CalibrationEntry>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(calibrations));
    } catch {
      // ignore storage errors
    }
  }, [calibrations]);

  const setCalibration = (
    profileKey: string,
    entry: Omit<CalibrationEntry, 'updatedAt'>
  ) => {
    const composite = `${profileKey}::${entry.key}`;
    setCalibrations((prev) => ({
      ...prev,
      [composite]: {
        ...entry,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const clearCalibration = (profileKey: string, itemKey: string) => {
    const composite = `${profileKey}::${itemKey}`;
    setCalibrations((prev) => {
      const next = { ...prev };
      delete next[composite];
      return next;
    });
  };

  return (
    <ReaderModeContext.Provider
      value={{
        readerMode,
        setReaderMode,
        calibrations,
        setCalibration,
        clearCalibration,
      }}
    >
      {children}
    </ReaderModeContext.Provider>
  );
};

export function useReaderMode(): ReaderModeContextValue {
  const ctx = useContext(ReaderModeContext);
  if (ctx) return ctx;
  return {
    readerMode: 'everyday',
    setReaderMode: () => {},
    calibrations: {},
    setCalibration: () => {},
    clearCalibration: () => {},
  };
}
