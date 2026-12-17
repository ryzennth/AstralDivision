import { useEffect, useState } from 'react';

export const INFO_MODE_STORAGE_KEY = 'astral_division_info_mode_v1';
export const INFO_MODES = ['full', 'lite'];

const listeners = new Set();

export function getStoredInfoMode() {
  if (typeof window === 'undefined') return 'full';
  try {
    const raw = window.localStorage.getItem(INFO_MODE_STORAGE_KEY);
    if (INFO_MODES.includes(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'full';
}

let currentInfoMode = getStoredInfoMode();

export function getInfoMode() {
  return currentInfoMode;
}

export function saveInfoMode(mode) {
  const safe = INFO_MODES.includes(mode) ? mode : 'full';
  currentInfoMode = safe;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(INFO_MODE_STORAGE_KEY, safe);
    } catch {
      // ignore storage errors
    }
  }
  listeners.forEach((fn) => {
    try {
      fn(safe);
    } catch {
      // ignore listener errors
    }
  });
  return safe;
}

export function subscribeInfoMode(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInfoMode() {
  const [infoMode, setInfoModeState] = useState(() => getInfoMode());

  useEffect(() => {
    return subscribeInfoMode(setInfoModeState);
  }, []);

  const setInfoMode = (next) => {
    saveInfoMode(next);
  };

  return [infoMode, setInfoMode];
}
