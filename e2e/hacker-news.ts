import { createServer } from "node:http";
import answer from "./hacker-news.json" with { type: "json" };

/** Stands in for Hacker News, so tests never need the network. "outage" fails, "nothing" finds nothing, "slow" never answers. */
createServer((request, response) => {
  const query = new URL(request.url ?? "/", "http://localhost").searchParams.get("query");
  if (query === "slow") return;
  response.writeHead(query === "outage" ? 503 : 200, { "content-type": "application/json" });
  response.end(JSON.stringify(query === "nothing" ? { hits: [] } : answer));
}).listen(4174);
