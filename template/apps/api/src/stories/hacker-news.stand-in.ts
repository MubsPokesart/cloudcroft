import { createServer } from "node:http";
import savedResponse from "./hacker-news.fixture.json" with { type: "json" };

/**
 * Stands in for Hacker News so the web journeys never touch the network. Searching "outage" fails and
 * "nothing" finds nothing.
 */
createServer((request, response) => {
  const query = new URL(request.url ?? "/", "http://localhost").searchParams.get("query");
  response.writeHead(query === "outage" ? 503 : 200, { "content-type": "application/json" });
  response.end(JSON.stringify(query === "nothing" ? { hits: [] } : savedResponse));
}).listen(8790);
