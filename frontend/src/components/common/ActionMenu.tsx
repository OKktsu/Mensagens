import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TOUCH_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";

export type ActionMenuItem = {
  id: string;
  label: string;
  hint?: string;
  icon: string;
  danger?: boolean;
  selected?: boolean;
  /** Mantém o menu aberto depois do clique (para trocar o conteúdo dele). */
  keepOpen?: boolean;
  onSelect: () => void;
};

type ActionMenuProps = {
  label: string;
  /** Botão que abriu o menu; no computador o menu aparece ao lado dele. */
  anchor: HTMLElement | null;
  title?: string;
  header?: ReactNode;
  items: ActionMenuItem[];
  onClose: () => void;
};

const GAP = 6;
const EDGE = 8;

/** Menu com rótulos: flutua junto do botão no computador e vira painel na base da tela no celular. */
export function ActionMenu({ label, anchor, title, header, items, onClose }: ActionMenuProps) {
  const isSheet = useMediaQuery(TOUCH_QUERY);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (isSheet || !panel || !anchor) return;

    const rect = anchor.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const fitsBelow = rect.bottom + GAP + height <= window.innerHeight - EDGE;
    const alignRight = rect.left + width > window.innerWidth - EDGE;

    setPosition({
      top: Math.max(EDGE, fitsBelow ? rect.bottom + GAP : rect.top - GAP - height),
      left: Math.max(EDGE, alignRight ? rect.right - width : rect.left),
    });
  }, [anchor, isSheet, items.length]);

  useEffect(() => {
    const focusable = () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);

    // preventScroll evita que a lista de mensagens pule quando o menu abre.
    panelRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === "Tab" || event.key === "ArrowDown" || event.key === "ArrowUp") {
        const buttons = focusable();
        if (buttons.length === 0) return;
        event.preventDefault();
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const back = event.key === "ArrowUp" || (event.key === "Tab" && event.shiftKey);
        const next = back
          ? (current <= 0 ? buttons.length : current) - 1
          : (current + 1) % buttons.length;
        buttons[next].focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      if (anchor?.isConnected) anchor.focus({ preventScroll: true });
    };
  }, [anchor]);

  return createPortal(
    <div
      className={`action-menu-layer ${isSheet ? "is-sheet" : ""}`}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="action-menu"
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        style={isSheet ? undefined : { ...position, visibility: position ? "visible" : "hidden" }}
      >
        {title && <p className="action-menu-title">{title}</p>}
        {header}
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`action-menu-item ${item.danger ? "danger" : ""} ${item.selected ? "selected" : ""}`}
            onClick={() => {
              if (!item.keepOpen) onClose();
              item.onSelect();
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
            <span className="action-menu-text">
              <span>{item.label}</span>
              {item.hint && <small>{item.hint}</small>}
            </span>
            {item.selected && (
              <span className="material-symbols-outlined action-menu-check" aria-hidden="true">check</span>
            )}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
