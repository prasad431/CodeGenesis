import { createServer } from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const port = Number(process.env.PORT || 3400);
const host = process.env.HOST || "127.0.0.1";
const rootDir = path.dirname(fileURLToPath(import.meta.url));

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8"
};

function sendResponse(response, statusCode, body, contentType) {
  response.writeHead(statusCode, { "Content-Type": contentType });
  response.end(body);
}

async function sendFile(response, filePath) {
  const fileExtension = path.extname(filePath).toLowerCase();
  const fileContents = await fs.readFile(filePath);

  sendResponse(
    response,
    200,
    fileContents,
    mimeTypes[fileExtension] || "application/octet-stream"
  );
}

const server = createServer(async (request, response) => {
  const baseUrl = `http://${request.headers.host || `${host}:${port}`}`;
  const requestUrl = new URL(request.url || "/", baseUrl);
  const requestedPath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(rootDir, safePath);

  if (!filePath.startsWith(rootDir)) {
    sendResponse(response, 403, "Forbidden", "text/plain; charset=utf-8");
    return;
  }

  try {
    const stats = await fs.stat(filePath);

    if (stats.isDirectory()) {
      await sendFile(response, path.join(filePath, "index.html"));
      return;
    }

    await sendFile(response, filePath);
  } catch (error) {
    if (!path.extname(filePath)) {
      await sendFile(response, path.join(rootDir, "index.html"));
      return;
    }

    sendResponse(response, 404, "Not Found", "text/plain; charset=utf-8");
  }
});

server.listen(port, host, () => {
  console.log(`CodeGenesis platform is running at http://${host}:${port}`);
});
