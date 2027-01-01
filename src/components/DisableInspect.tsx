"use client";

import { useEffect } from "react";

const DEVTOOLS_CODES = new Set(["KeyI", "KeyJ", "KeyC", "KeyK", "KeyE"]);

export default function DisableInspect() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const { code, key, ctrlKey, shiftKey, metaKey, altKey } = e;

      // Block F12
      if (key === "F12" || code === "F12") {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Block DevTools shortcuts:
      // Windows/Linux: Ctrl+Shift+I/J/C/K/E
      // macOS: Cmd+Option+I/J/C/K/E
      if (
        (ctrlKey && shiftKey && DEVTOOLS_CODES.has(code)) ||
        (metaKey && altKey && DEVTOOLS_CODES.has(code))
      ) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Block View Source: Ctrl+U / Cmd+U / Cmd+Option+U
      if ((ctrlKey || metaKey) && code === "KeyU") {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  return null;
}
