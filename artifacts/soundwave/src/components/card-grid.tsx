import React from "react";
import { Link } from "wouter";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CardProps {
  id: number | string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  href: string;
  type: "album" | "artist" | "playlist";
  onPlay?: () => void;
}

export function ItemCard({ id, title, subtitle, imageUrl, href, type, onPlay }: CardProps) {
  const isArtist = type === "artist";

  return (
    <Link
      href={href}
      className="group flex flex-col cursor-pointer p-3 rounded-xl glass-card"
    >
      <div
        className="relative mb-3 aspect-square w-full overflow-hidden shadow-lg"
        style={{ borderRadius: isArtist ? "50%" : "0.625rem" }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-white/5 flex items-center justify-center">
            <span className="text-white/20 text-xs uppercase tracking-widest">{type}</span>
          </div>
        )}

        {onPlay && (
          <div className="absolute bottom-2 right-2 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-250 shadow-xl shadow-black/60">
            <Button
              variant="default"
              size="icon"
              className="w-11 h-11 rounded-full bg-primary hover:bg-primary/90 text-white hover:scale-105 active:scale-95 transition-all"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlay();
              }}
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </Button>
          </div>
        )}
      </div>

      <p className="text-xs font-semibold text-white truncate leading-tight">{title}</p>
      {subtitle && (
        <p className="text-[11px] text-white/40 truncate mt-0.5">
          {isArtist ? "Artista" : subtitle}
        </p>
      )}
    </Link>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
      {children}
    </div>
  );
}

/** Horizontal scroll row of cards — YouTube Music style */
export function CardRow({ children }: { children: React.ReactNode }) {
  return <div className="scroll-x-snap">{children}</div>;
}
