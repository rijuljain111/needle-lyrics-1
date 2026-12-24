import { getLyrics } from "../lib/musicApi.mjs";

export default async function handler(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const title = url.searchParams.get("title") || "";
  const artist = url.searchParams.get("artist") || "";
  const album = url.searchParams.get("album") || "";
  const duration = Number(url.searchParams.get("duration") || 0);
  const data = await getLyrics(title, artist, album, duration);
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).json(data);
}
