"use client";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  return (
    <button className="icon theme" aria-label="Switch light or dark theme" onClick={() => {
      const root = document.documentElement;
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    }}>
      <Sun size={18} className="sun" /><Moon size={18} className="moon" />
    </button>
  );
}
