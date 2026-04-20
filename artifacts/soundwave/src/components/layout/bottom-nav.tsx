import React from "react";
import { Link, useLocation } from "wouter";
import { Home, Search, Compass, Library } from "lucide-react";

const tabs = [
  { label: "Principal", href: "/", icon: Home },
  { label: "Buscar", href: "/search", icon: Search },
  { label: "Explorar", href: "/albums", icon: Compass },
  { label: "Biblioteca", href: "/library", icon: Library },
];

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="md:hidden shrink-0 z-50 glass-dark">
      <div className="flex items-center justify-around h-14 px-2">
        {tabs.map(({ label, href, icon: Icon }) => {
          const isActive =
            href === "/"
              ? location === "/"
              : location.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-colors min-w-0 flex-1 ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : "stroke-[1.5]"}`} />
              <span className={`text-[10px] font-medium truncate ${isActive ? "text-primary" : ""}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
