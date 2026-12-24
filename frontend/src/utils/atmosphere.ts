import { useSyncExternalStore } from "react";

export const ATMOSPHERES = [
  { id: "sunset", name: "Pôr do sol" },
  { id: "violet", name: "Violeta" },
  { id: "ocean", name: "Oceano" },
  { id: "forest", name: "Floresta" },
  { id: "cherry", name: "Cereja" },
  { id: "night", name: "Noite" },
] as const;

export type AtmosphereId = (typeof ATMOSPHERES)[number]["id"];

const STORAGE_KEY = "pulsechat.atmosphere";
const listeners = new Set<() => void>();

function readSaved(): AtmosphereId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return ATMOSPHERES.find((item) => item.id === saved)?.id ?? "sunset";
  } catch {
    return "sunset";
  }
}

let current = readSaved();

function apply() {
  document.documentElement.dataset.atmosphere = current;
  const base = getComputedStyle(document.documentElement).getPropertyValue("--base").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", base);
  listeners.forEach((listener) => listener());
}

export function startAtmosphere() {
  apply();
  // Outra aba trocou a atmosfera.
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    current = readSaved();
    apply();
  });
}

export function setAtmosphere(id: AtmosphereId) {
  current = id;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Sem armazenamento, a escolha vale até fechar a aba.
  }
  apply();
}

export function useAtmosphere() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
