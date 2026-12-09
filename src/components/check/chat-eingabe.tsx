"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

const MAX_HOEHE = 160;

/** Enter sends, Shift+Enter adds a line break. Enter that confirms an IME composition never sends; Safari reports it only through keyCode 229. */
export function sendetNachricht(e: Pick<KeyboardEvent, "key" | "shiftKey" | "isComposing" | "keyCode">) {
  return e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229;
}

function passeHoeheAn(feld: HTMLTextAreaElement | null) {
  // A hidden field (catalogue tab on mobile) measures 0; keep its last height.
  if (!feld || feld.offsetWidth === 0) return;
  feld.style.height = "auto";
  // scrollHeight leaves out the border that the border-box height includes.
  const hoehe = feld.scrollHeight + feld.offsetHeight - feld.clientHeight;
  feld.style.height = `${Math.min(hoehe, MAX_HOEHE)}px`;
  feld.style.overflowY = hoehe > MAX_HOEHE ? "auto" : "hidden";
}

/** Chat text field that grows with its text up to MAX_HOEHE, then scrolls. */
export function ChatEingabe({ wert, onAendern, onSenden, maxLaenge }: {
  wert: string;
  onAendern: (wert: string) => void;
  onSenden: () => void;
  maxLaenge: number;
}) {
  const feld = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => passeHoeheAn(feld.current), [wert]);
  useEffect(() => {
    const anpassen = () => passeHoeheAn(feld.current);
    window.addEventListener("resize", anpassen);
    return () => window.removeEventListener("resize", anpassen);
  }, []);

  return (
    <textarea
      ref={feld}
      rows={1}
      value={wert}
      onChange={(e) => onAendern(e.target.value)}
      onKeyDown={(e) => {
        if (!sendetNachricht(e.nativeEvent)) return;
        e.preventDefault();
        onSenden();
      }}
      placeholder="Frage stellen..."
      enterKeyHint="send"
      maxLength={maxLaenge}
      className="chat-eingabe"
      style={{ flex: 1, minWidth: 0, padding: "10px 14px", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "4px", lineHeight: 1.5, background: "rgba(255,255,255,0.07)", outline: "none", color: "#ffffff", resize: "none", fontFamily: "inherit" }}
    />
  );
}
