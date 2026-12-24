import { useEffect, useState } from "react";

export const MOBILE_QUERY = "(max-width: 768px)";
/** Telas pequenas ou sem mouse: menus viram painel na base da tela. */
export const TOUCH_QUERY = "(max-width: 768px), (hover: none)";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);

  return matches;
}
