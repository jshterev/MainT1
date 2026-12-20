import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { BNB_XML_URL, parseBnbExchangeRates } from "./exchange-rates.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const execFileAsync = promisify(execFile);
const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/formulas.html", ["formulas.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]],
  ["/formulas.js", ["formulas.js", "text/javascript; charset=utf-8"]]
]);

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Cache-Control": "public, max-age=3600",
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(body));
}

async function fetchBnbExchangeRates() {
  const curl = process.platform === "win32" ? "curl.exe" : "curl";
  const { stdout } = await execFileAsync(curl, [
    "--fail",
    "--silent",
    "--show-error",
    "--location",
    "--max-time",
    "20",
    "--header",
    "Accept: application/xml",
    BNB_XML_URL
  ], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
    timeout: 25000
  });
  return parseBnbExchangeRates(stdout);
}

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (pathname === "/api/exchange-rates") {
    if (request.method !== "GET") {
      response.writeHead(405, { Allow: "GET" });
      response.end();
      return;
    }

    try {
      sendJson(response, 200, await fetchBnbExchangeRates());
    } catch (error) {
      console.error("Unable to fetch or parse BNB exchange rates.", error);
      sendJson(response, 502, { error: "BNB exchange rates are temporarily unavailable." });
    }
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const asset = staticFiles.get(pathname);
  if (!asset) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  try {
    const content = await readFile(path.join(root, asset[0]));
    response.writeHead(200, {
      "Content-Type": asset[1],
      "X-Content-Type-Options": "nosniff"
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    console.error(`Unable to serve ${asset[0]}.`, error);
    response.writeHead(500);
    response.end("Unable to serve this page.");
  }
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, "127.0.0.1", () => {
  console.log(`LeadPredictor is available at http://127.0.0.1:${port}`);
});
