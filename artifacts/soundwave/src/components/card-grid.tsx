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
  const isRounded = type === "artist";

  return (
    <Link href={href} className="group p-4 bg-card hover:bg-accent/10 border border-transparent hover:border-border rounded-xl transition-all duration-300 flex flex-col relative cursor-pointer">
      <div className="relative mb-4 aspect-square w-full shadow-md overflow-hidden" style={{ borderRadius: isRounded ? "50%" : "0.5rem" }}>
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={title} 
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105`}
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <span className="text-muted-foreground text-xs uppercase tracking-widest">{type}</span>
          </div>
        )}
        
        {onPlay && (
          <div className="absolute bottom-2 right-2 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 shadow-xl shadow-black/50">
            <Button 
              variant="default" 
              size="icon" 
              className="w-12 h-12 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground hover:scale-105 active:scale-95 transition-all"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlay();
              }}
            >
              <Play className="w-5 h-5 fill-current ml-1" />
            </Button>
          </div>
        )}
      </div>
      
      <h3 className="font-semibold text-foreground truncate">{title}</h3>
      {subtitle && (
        <p className="text-sm text-muted-foreground truncate mt-1">
          {type === "artist" ? "Artist" : subtitle}
        </p>
      )}
    </Link>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
      {children}
    </div>
  );
}
