import React from "react";
import { Link } from "wouter";
import { Menu, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileHeaderProps {
  onMenuClick: () => void;
}

export function MobileHeader({ onMenuClick }: MobileHeaderProps) {
  return (
    <header className="md:hidden flex items-center justify-between px-4 h-14 bg-card border-b border-border shrink-0 z-20">
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-foreground"
        onClick={onMenuClick}
      >
        <Menu className="w-5 h-5" />
      </Button>
      <Link href="/" className="flex items-center gap-2 text-primary">
        <Headphones className="w-6 h-6" />
        <span className="text-lg font-bold tracking-tight text-foreground">SoundWave</span>
      </Link>
      <div className="w-9" />
    </header>
  );
}
