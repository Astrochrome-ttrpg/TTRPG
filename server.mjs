import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve } from "node:path";

const root = import.meta.dirname;
const stateFile = process.env.MUSIC_STATE_FILE || resolve(root, ".music-state.json");
const publicOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : null;
const secureCookie = publicOrigin?.startsWith("https:") ? "; Secure" : "";
const password = process.env.MUSIC_DM_PASSWORD;
const hash = value => createHash("sha256").update(value).digest();
const passwordHash = password ? hash(password) : null;
const sessions = new Map();
let failedLogins = 0;
let retryAt = 0;
const sessionSeconds = 8 * 60 * 60;

let room = { revision: 0, timeline: 0, track: null, queue: [], volume: 60, playing: false, position: 0, startedAt: 0 };
try {
    room = JSON.parse(readFileSync(stateFile, "utf8"));
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}

function saveRoom(next) {
    next.revision = room.revision + 1;
    const temporary = `${stateFile}.tmp`;
    writeFileSync(temporary, JSON.stringify(next), { mode: 0o600 });
    renameSync(temporary, stateFile);
    room = next;
}

function positionAt(state, now) {
    return state.position + (state.playing ? Math.max(0, now - state.startedAt) / 1000 : 0);
}

function nextTrack(state, now) {
    state.track = state.queue.shift() ?? null;
    state.position = 0;
    state.startedAt = now;
    state.playing = Boolean(state.track);
    state.timeline++;
}

function advanceIfFinished(now) {
    if (!room.playing || !room.track?.duration || positionAt(room, now) < room.track.duration) return;
    const next = structuredClone(room);
    nextTrack(next, now);
    saveRoom(next);
}

function videoId(link) {
    if (typeof link !== "string") return null;
    let url;
    try {
        url = new URL(link.trim());
    } catch {
        return null;
    }
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const parts = url.pathname.split("/");
    let id;
    if (url.hostname === "youtu.be") {
        id = parts[1];
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) {
        id = parts[1] === "watch" ? url.searchParams.get("v") :
            ["shorts", "live", "embed"].includes(parts[1]) ? parts[2] : null;
    }
    return /^[\w-]{11}$/.test(id ?? "") ? id : null;
}

function changeRoom(action, now) {
    const next = structuredClone(room);
    switch (action.type) {
        case "enqueue": {
            const id = videoId(action.link);
            if (!id) return "Enter a YouTube video link.";
            if (next.queue.length >= 100) return "The queue already has 100 videos.";
            next.queue.push({ id, key: randomBytes(12).toString("hex") });
            if (!next.track) nextTrack(next, now);
            break;
        }
        case "skip":
            if (!next.track || action.key !== next.track.key) return "The current video changed. Try again.";
            nextTrack(next, now);
            break;
        case "play":
        case "pause":
        case "seek": {
            if (!next.track) return "Add a video first.";
            if (action.key !== next.track.key) return "The current video changed. Try again.";
            if (action.type === "seek" && (!Number.isFinite(action.seconds) || action.seconds < 0 ||
                action.seconds > (next.track.duration ?? 86400))) return "Enter a timestamp within the video.";
            next.position = action.type === "seek" ? action.seconds : positionAt(next, now);
            next.startedAt = now;
            if (action.type !== "seek") next.playing = action.type === "play";
            next.timeline++;
            break;
        }
        case "volume":
            if (!Number.isInteger(action.volume) || action.volume < 0 || action.volume > 100) return "Enter a volume from 0 to 100.";
            next.volume = action.volume;
            break;
        case "duration":
            if (!next.track || action.key !== next.track.key || next.track.duration) return null;
            if (!Number.isFinite(action.seconds) || action.seconds <= 0 || action.seconds > 86400) return "Invalid video duration.";
            next.track.duration = action.seconds;
            break;
        default:
            return "Unknown music action.";
    }
    saveRoom(next);
    return null;
}

function cookieToken(request) {
    return request.headers.cookie?.match(/(?:^|;\s*)astrochrome_music=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function sendJson(response, status, payload) {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(payload));
}

function sendRoom(response, isDm) {
    const { queue, ...playback } = room;
    sendJson(response, 200, { ...playback, serverTime: Date.now(), isDm, ...(isDm ? { queue } : {}) });
}

async function readJson(request) {
    if (request.headers["content-type"]?.split(";")[0] !== "application/json") throw new Error();
    let body = "";
    for await (const chunk of request.setEncoding("utf8")) {
        body += chunk;
        if (body.length > 4096) throw new Error();
    }
    const data = JSON.parse(body);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
}

async function handleMusic(request, response, path) {
    const token = cookieToken(request);
    const isDm = (sessions.get(token) ?? 0) > Date.now();
    if (request.method === "GET" && path === "/api/music") {
        advanceIfFinished(Date.now());
        return sendRoom(response, isDm);
    }
    if (request.method !== "POST") return sendJson(response, 404, { error: "Music endpoint not found." });
    const expectedOrigin = publicOrigin ?? `http://${request.headers.host}`;
    if (request.headers.origin && request.headers.origin !== expectedOrigin) {
        return sendJson(response, 403, { error: "Open the Music Player from the campaign site." });
    }
    let data;
    try {
        data = await readJson(request);
    } catch {
        return sendJson(response, 400, { error: "Invalid request." });
    }
    const now = Date.now();
    if (path === "/api/music/login") {
        if (!passwordHash) return sendJson(response, 503, { error: "The DM password hasn’t been configured on the server." });
        if (now >= retryAt) {
            failedLogins = 0;
            retryAt = now + 60000;
        }
        if (failedLogins >= 8) return sendJson(response, 429, { error: "Too many attempts. Try again in a minute." });
        if (typeof data.password !== "string" || !timingSafeEqual(hash(data.password), passwordHash)) {
            failedLogins++;
            return sendJson(response, 401, { error: "Incorrect DM password." });
        }
        for (const [key, expires] of sessions) {
            if (expires <= now || key === token) sessions.delete(key);
        }
        const session = randomBytes(32).toString("hex");
        sessions.set(session, now + sessionSeconds * 1000);
        response.setHeader("Set-Cookie", `astrochrome_music=${session}; HttpOnly; SameSite=Strict; Path=/api/music; Max-Age=${sessionSeconds}${secureCookie}`);
        return sendRoom(response, true);
    }
    if (path === "/api/music/logout") {
        sessions.delete(token);
        response.setHeader("Set-Cookie", `astrochrome_music=; HttpOnly; SameSite=Strict; Path=/api/music; Max-Age=0${secureCookie}`);
        return sendRoom(response, false);
    }
    if (path !== "/api/music/control") return sendJson(response, 404, { error: "Music endpoint not found." });
    if ((sessions.get(token) ?? 0) <= now) return sendJson(response, 401, { error: "Sign in as DM to control playback." });
    advanceIfFinished(now);
    const error = changeRoom(data, now);
    if (error) return sendJson(response, 400, { error });
    sendRoom(response, true);
}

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
