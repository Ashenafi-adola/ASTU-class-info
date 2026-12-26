"use client";
import { icon } from "@/components/ui/styles";
import { useTheme } from "@/context/theme-context";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [, toggleTheme] = useTheme();
  return (
    <button className={`${icon} ${className}`} aria-label="Switch light or dark theme" onClick={toggleTheme}>
      <Sun size={18} className="hidden dark:block" /><Moon size={18} className="dark:hidden" />
    </button>
  );
}
