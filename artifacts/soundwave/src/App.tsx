import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/app-layout";
import { PlayerProvider } from "@/contexts/player-context";
import NotFound from "@/pages/not-found";

// Pages
import Home from "@/pages/home";
import Search from "@/pages/search";
import Library from "@/pages/library";
import Albums from "@/pages/albums";
import AlbumDetail from "@/pages/album-detail";
import Artists from "@/pages/artists";
import ArtistDetail from "@/pages/artist-detail";
import Playlists from "@/pages/playlists";
import PlaylistDetail from "@/pages/playlist-detail";
import ImportPage from "@/pages/import";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    }
  }
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/search" component={Search} />
        <Route path="/library" component={Library} />
        
        <Route path="/albums" component={Albums} />
        <Route path="/albums/:id" component={AlbumDetail} />
        
        <Route path="/artists" component={Artists} />
        <Route path="/artists/:id" component={ArtistDetail} />
        
        <Route path="/playlists" component={Playlists} />
        <Route path="/playlists/:id" component={PlaylistDetail} />
        
        <Route path="/import" component={ImportPage} />
        
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PlayerProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </PlayerProvider>
    </QueryClientProvider>
  );
}

export default App;
