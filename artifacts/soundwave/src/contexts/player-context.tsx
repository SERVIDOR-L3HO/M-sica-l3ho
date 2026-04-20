import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { Song } from "@workspace/api-client-react";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface PlayerContextType {
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  progress: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  isRepeat: boolean;
  playSong: (song: Song, newQueue?: Song[]) => void;
  togglePlayPause: () => void;
  nextSong: () => void;
  prevSong: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (song: Song) => void;
  clearQueue: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

function getYouTubeId(audioUrl?: string | null): string | null {
  if (!audioUrl) return null;
  if (audioUrl.startsWith("yt:")) return audioUrl.slice(3);
  return null;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytReadyRef = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentSongRef = useRef<Song | null>(null);
  const isPlayingRef = useRef(false);
  const isRepeatRef = useRef(false);
  const isShuffleRef = useRef(false);
  const queueRef = useRef<Song[]>([]);
  const queueIndexRef = useRef(-1);
  const volumeRef = useRef(1);
  const isMutedRef = useRef(false);

  currentSongRef.current = currentSong;
  isPlayingRef.current = isPlaying;
  isRepeatRef.current = isRepeat;
  isShuffleRef.current = isShuffle;
  queueRef.current = queue;
  queueIndexRef.current = queueIndex;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  const stopProgressInterval = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const startProgressInterval = () => {
    stopProgressInterval();
    progressIntervalRef.current = setInterval(() => {
      const player = ytPlayerRef.current;
      if (player && typeof player.getCurrentTime === "function") {
        try {
          const t = player.getCurrentTime();
          setProgress(t);
        } catch {}
      }
    }, 500);
  };

  const handleSongEnded = () => {
    stopProgressInterval();
    if (isRepeatRef.current) {
      const player = ytPlayerRef.current;
      if (player && typeof player.seekTo === "function") {
        player.seekTo(0, true);
        player.playVideo();
        startProgressInterval();
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
    } else {
      nextSongInternal();
    }
  };

  const nextSongInternal = () => {
    const q = queueRef.current;
    const qi = queueIndexRef.current;
    if (q.length === 0) return;
    let nextIndex = isShuffleRef.current
      ? Math.floor(Math.random() * q.length)
      : qi + 1;
    if (nextIndex >= q.length) {
      setIsPlaying(false);
      setProgress(0);
      setQueueIndex(-1);
    } else {
      setQueueIndex(nextIndex);
      setCurrentSong(q[nextIndex]);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => setProgress(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration);
    const handleEnded = () => handleSongEnded();

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, []);

  const initYtPlayer = () => {
    if (!window.YT?.Player) return;
    let anchor = document.getElementById("yt-player-anchor");
    if (!anchor) return;

    ytPlayerRef.current = new window.YT.Player("yt-player-anchor", {
      height: "1",
      width: "1",
      videoId: "",
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        modestbranding: 1,
      },
      events: {
        onReady: () => {
          ytReadyRef.current = true;
          const player = ytPlayerRef.current;
          if (currentSongRef.current) {
            const ytId = getYouTubeId(currentSongRef.current.audioUrl);
            if (ytId && isPlayingRef.current) {
              player.loadVideoById(ytId);
              player.setVolume(isMutedRef.current ? 0 : volumeRef.current * 100);
            }
          }
        },
        onStateChange: (event: any) => {
          const YT_PLAYING = 1;
          const YT_PAUSED = 2;
          const YT_ENDED = 0;
          if (event.data === YT_PLAYING) {
            try {
              const dur = ytPlayerRef.current?.getDuration?.() || 0;
              if (dur) setDuration(dur);
            } catch {}
            startProgressInterval();
          } else if (event.data === YT_PAUSED) {
            stopProgressInterval();
          } else if (event.data === YT_ENDED) {
            stopProgressInterval();
            handleSongEnded();
          }
        },
        onError: () => {
          stopProgressInterval();
          nextSongInternal();
        },
      },
    });
  };

  useEffect(() => {
    const anchor = document.createElement("div");
    anchor.id = "yt-player-anchor";
    anchor.style.cssText = "position:fixed;bottom:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;";
    document.body.appendChild(anchor);

    if (window.YT?.Player) {
      initYtPlayer();
    } else {
      window.onYouTubeIframeAPIReady = () => {
        initYtPlayer();
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
    }
    return () => {
      stopProgressInterval();
      try {
        if (document.body.contains(anchor)) document.body.removeChild(anchor);
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (!currentSong) return;
    const ytId = getYouTubeId(currentSong.audioUrl);
    setProgress(0);
    setDuration(currentSong.duration || 0);

    if (ytId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (ytReadyRef.current && ytPlayerRef.current) {
        if (isPlaying) {
          ytPlayerRef.current.loadVideoById(ytId);
        } else {
          ytPlayerRef.current.cueVideoById(ytId);
        }
        ytPlayerRef.current.setVolume(isMuted ? 0 : volume * 100);
      }
    } else {
      const player = ytPlayerRef.current;
      if (player && typeof player.stopVideo === "function") {
        try { player.stopVideo(); } catch {}
      }
      stopProgressInterval();
      if (audioRef.current) {
        if (currentSong.audioUrl) {
          audioRef.current.src = currentSong.audioUrl;
          audioRef.current.load();
          if (isPlaying) {
            audioRef.current.play().catch(() => setIsPlaying(false));
          }
        }
      }
    }
  }, [currentSong]);

  useEffect(() => {
    const ytId = getYouTubeId(currentSong?.audioUrl);
    if (ytId) {
      const player = ytPlayerRef.current;
      if (!player || !ytReadyRef.current) return;
      try {
        if (isPlaying) {
          player.playVideo();
        } else {
          player.pauseVideo();
          stopProgressInterval();
        }
      } catch {}
    } else {
      if (audioRef.current) {
        if (isPlaying) {
          audioRef.current.play().catch(() => setIsPlaying(false));
        } else {
          audioRef.current.pause();
        }
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    const effectiveVolume = isMuted ? 0 : volume;
    if (audioRef.current) {
      audioRef.current.volume = effectiveVolume;
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(effectiveVolume * 100);
      } catch {}
    }
  }, [volume, isMuted]);

  const playSong = (song: Song, newQueue?: Song[]) => {
    setCurrentSong(song);
    setIsPlaying(true);
    if (newQueue) {
      setQueue(newQueue);
      const index = newQueue.findIndex(s => s.id === song.id);
      setQueueIndex(index !== -1 ? index : 0);
    } else if (!queue.find(s => s.id === song.id)) {
      setQueue([song]);
      setQueueIndex(0);
    } else {
      setQueueIndex(queue.findIndex(s => s.id === song.id));
    }
  };

  const togglePlayPause = () => {
    if (currentSong) setIsPlaying(prev => !prev);
  };

  const nextSong = () => {
    if (queue.length === 0) return;
    let nextIndex = isShuffle
      ? Math.floor(Math.random() * queue.length)
      : queueIndex + 1;
    if (nextIndex >= queue.length) {
      setIsPlaying(false);
      setProgress(0);
      setQueueIndex(-1);
    } else {
      setQueueIndex(nextIndex);
      setCurrentSong(queue[nextIndex]);
      setIsPlaying(true);
    }
  };

  const prevSong = () => {
    if (queue.length === 0) return;
    if (progress > 3) { seek(0); return; }
    let prevIndex = Math.max(0, queueIndex - 1);
    setQueueIndex(prevIndex);
    setCurrentSong(queue[prevIndex]);
    setIsPlaying(true);
  };

  const seek = (time: number) => {
    setProgress(time);
    const ytId = getYouTubeId(currentSong?.audioUrl);
    if (ytId && ytPlayerRef.current && ytReadyRef.current) {
      try { ytPlayerRef.current.seekTo(time, true); } catch {}
    } else if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const setVolume = (v: number) => {
    setVolumeState(v);
    if (v > 0) setIsMuted(false);
  };

  const toggleMute = () => setIsMuted(prev => !prev);
  const toggleShuffle = () => setIsShuffle(prev => !prev);
  const toggleRepeat = () => setIsRepeat(prev => !prev);
  const addToQueue = (song: Song) => setQueue(prev => [...prev, song]);
  const clearQueue = () => {
    setQueue([]);
    setQueueIndex(-1);
    setCurrentSong(null);
    setIsPlaying(false);
    setProgress(0);
  };

  return (
    <PlayerContext.Provider
      value={{
        currentSong, queue, isPlaying, progress, duration,
        volume, isMuted, isShuffle, isRepeat,
        playSong, togglePlayPause, nextSong, prevSong, seek,
        setVolume, toggleMute, toggleShuffle, toggleRepeat,
        addToQueue, clearQueue,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return context;
}
