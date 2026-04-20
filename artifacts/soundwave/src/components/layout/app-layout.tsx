import React from "react";
import { Sidebar } from "./sidebar";
import { Player } from "./player";
import { BottomNav } from "./bottom-nav";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-[#0f0f0f] text-foreground selection:bg-primary/30">
      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
          {children}
        </main>
      </div>
      <Player />
      <BottomNav />
    </div>
  );
}
