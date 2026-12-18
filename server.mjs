import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve } from "node:path";
import { createMusicSessions, sendJson } from "./server/music-sessions.mjs";

const root = import.meta.dirname;
const handleMusic = createMusicSessions({
    databaseFile: process.env.MUSIC_DATABASE_FILE || resolve(root, ".music-sessions.sqlite"),
    publicOrigin: process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : null,
    graceSeconds: Number(process.env.MUSIC_HOST_GRACE_SECONDS ?? 300)
});

const contentTypes = new Map([
    [".html", "text/html; charset=utf-8"], [".css", "text/css; charset=utf-8"],
    [".js", "text/javascript; charset=utf-8"], [".png", "image/png"],
    [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".webp", "image/webp"], [".svg", "image/svg+xml"]
]);

const server = createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    try {
        const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
        if (path === "/api/music" || path.startsWith("/api/music/")) return await handleMusic(request, response, path);
        const file = resolve(root, path === "/" ? "index.html" : `.${path}`);
        const type = contentTypes.get(extname(file).toLowerCase());
        const asset = relative(root, file).split(/[\\/]/).join("/");
        if (!["GET", "HEAD"].includes(request.method) || !type ||
            (asset !== "index.html" && !/^(css|js|images)\//.test(asset))) {
            return sendJson(response, 404, { error: "Not found." });
        }
        const contents = await readFile(file);
        response.writeHead(200, { "Content-Type": type });
        response.end(request.method === "HEAD" ? undefined : contents);
    } catch (error) {
        if (error.code === "ENOENT" || error.code === "EISDIR" || error instanceof URIError) {
            return sendJson(response, 404, { error: "Not found." });
        }
        console.error(error);
        sendJson(response, 500, { error: "The campaign server could not complete the request." });
    }
});

server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? "127.0.0.1", () => {
    console.log(`Astrochrome listening on port ${server.address().port}`);
});
