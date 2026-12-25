"use client";
import { icon } from "@/components/ui/styles";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button className={`${icon} ${className}`} aria-label="Switch light or dark theme" onClick={() => {
      const root = document.documentElement;
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    }}>
      <Sun size={18} className="hidden dark:block" /><Moon size={18} className="dark:hidden" />
    </button>
  );
}
