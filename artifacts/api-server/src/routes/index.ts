import { Router, type IRouter } from "express";
import healthRouter from "./health";
import songsRouter from "./songs";
import albumsRouter from "./albums";
import artistsRouter from "./artists";
import playlistsRouter from "./playlists";
import searchRouter from "./search";
import statsRouter from "./stats";
import scrapeRouter from "./scrape";

const router: IRouter = Router();

router.use(healthRouter);
router.use(songsRouter);
router.use(albumsRouter);
router.use(artistsRouter);
router.use(playlistsRouter);
router.use(searchRouter);
router.use(statsRouter);
router.use(scrapeRouter);

export default router;
