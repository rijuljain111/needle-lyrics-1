import { searchSongs } from "../lib/musicApi.mjs";

export default async function handler(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const q = url.searchParams.get("q") || "";
  const data = await searchSongs(q);
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=86400");
  res.status(200).json(data);
}
