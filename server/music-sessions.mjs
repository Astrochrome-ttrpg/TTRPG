import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";

const deriveKey = promisify(scrypt);
const cookieName = "astrochrome_music_session";
const membershipSeconds = 7 * 24 * 60 * 60;
const hostPresenceWindow = 15_000;
const tokenHash = token => createHash("sha256").update(token).digest("hex");

function youtubeId(link) {
    if (typeof link !== "string") return null;
    try {
        const url = new URL(link.trim());
        if (!['http:', 'https:'].includes(url.protocol)) return null;
        const [, type, id] = url.pathname.split("/");
        const value = url.hostname === "youtu.be" ? type :
            ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)
                ? type === "watch" ? url.searchParams.get("v") : ["shorts", "embed"].includes(type) ? id : null
                : null;
        return /^[\w-]{11}$/.test(value ?? "") ? value : null;
    } catch {
        return null;
    }
}

export function sendJson(response, status, payload) {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(payload));
}

async function readJson(request) {
    if (request.headers["content-type"]?.split(";")[0] !== "application/json") throw new Error();
    let body = "";
    for await (const chunk of request.setEncoding("utf8")) {
        body += chunk;
        if (Buffer.byteLength(body) > 4096) throw new Error();
    }
    const data = JSON.parse(body);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
}

export function createMusicSessions({ databaseFile, publicOrigin, graceSeconds }) {
    if (!Number.isInteger(graceSeconds) || graceSeconds < 1) throw new Error("MUSIC_HOST_GRACE_SECONDS must be a positive integer.");
    const database = new DatabaseSync(databaseFile);
    database.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS music_rooms (
            code TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            host_seen INTEGER NOT NULL,
            ended_at INTEGER
        );
        CREATE TABLE IF NOT EXISTS music_members (
            token_hash TEXT PRIMARY KEY,
            room_code TEXT NOT NULL REFERENCES music_rooms(code) ON DELETE CASCADE,
            role TEXT NOT NULL CHECK (role IN ('host', 'listener')),
            expires_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS music_members_room ON music_members(room_code);
        CREATE TABLE IF NOT EXISTS music_playback (
            room_code TEXT PRIMARY KEY REFERENCES music_rooms(code) ON DELETE CASCADE,
            state TEXT NOT NULL
        );
    `);

    const findRoom = database.prepare("SELECT * FROM music_rooms WHERE code = ?");
    const findMember = database.prepare(`
        SELECT music_rooms.*, music_members.role, music_members.expires_at
        FROM music_members JOIN music_rooms ON music_rooms.code = music_members.room_code
        WHERE music_members.token_hash = ? AND music_members.expires_at > ?
    `);
    const insertRoom = database.prepare("INSERT INTO music_rooms VALUES (?, ?, ?, ?, ?, NULL)");
    const insertMember = database.prepare("INSERT INTO music_members VALUES (?, ?, ?, ?)");
    const touchHost = database.prepare("UPDATE music_rooms SET host_seen = ? WHERE code = ? AND ended_at IS NULL");
    const endRoom = database.prepare("UPDATE music_rooms SET ended_at = ? WHERE code = ? AND ended_at IS NULL");
    const forgetMember = database.prepare("DELETE FROM music_members WHERE token_hash = ?");
    const openRooms = database.prepare("SELECT * FROM music_rooms WHERE ended_at IS NULL");
    const deleteExpiredRooms = database.prepare("DELETE FROM music_rooms WHERE ended_at < ?");
    const deleteExpiredMembers = database.prepare("DELETE FROM music_members WHERE expires_at <= ?");
    const getPlayback = database.prepare("SELECT state FROM music_playback WHERE room_code = ?");
    const putPlayback = database.prepare(`
        INSERT INTO music_playback (room_code, state) VALUES (?, ?)
        ON CONFLICT(room_code) DO UPDATE SET state = excluded.state
    `);
    const streams = new Map();
    const rates = new Map();

    function readPlayback(code) {
        const saved = getPlayback.get(code);
        return saved ? JSON.parse(saved.state) : {
            track: null, queue: [], playing: false, position: 0, anchor: 0, volume: 70, version: 0, timeline: 0
        };
    }

    function controlPlayback(code, action, now) {
        const playback = readPlayback(code);
        switch (action.type) {
            case "add": {
                const id = youtubeId(action.url);
                if (!id) return "Enter a YouTube video link.";
                if (playback.queue.length >= 100) return "The queue already has 100 videos.";
                const title = typeof action.title === "string" ? action.title.trim().slice(0, 100) : "";
                const track = { id, key: randomBytes(12).toString("hex"), title: title || `YouTube video ${id}` };
                if (playback.track) playback.queue.push(track);
                else {
                    playback.track = track;
                    playback.position = 0;
                    playback.anchor = now;
                    playback.playing = true;
                    playback.timeline++;
                }
                break;
            }
            case "play":
            case "pause":
            case "seek":
            case "stop":
            case "next": {
                if (!playback.track || playback.track.key !== action.key) return "The current video changed. Try again.";
                if (action.timeline !== undefined && action.timeline !== playback.timeline) return "Playback changed. Try again.";
                const usesPosition = action.type === "seek" ||
                    (["play", "pause"].includes(action.type) && action.position !== undefined);
                if (usesPosition && (!Number.isFinite(action.position) || action.position < 0 || action.position > 86400)) {
                    return "Enter a timestamp within 24 hours.";
                }
                if (action.type === "next" && !playback.queue.length) return "Add another video to the queue first.";
                const position = playback.position + (playback.playing ? Math.max(0, now - playback.anchor) / 1000 : 0);
                playback.position = position;
                playback.anchor = now;
                if (usesPosition) playback.position = action.position;
                if (action.type === "play") playback.playing = true;
                if (action.type === "pause") playback.playing = false;
                if (action.type === "stop") {
                    playback.playing = false;
                    playback.position = 0;
                }
                if (action.type === "next") {
                    playback.track = playback.queue.shift();
                    playback.playing = true;
                    playback.position = 0;
                }
                playback.timeline++;
                break;
            }
            case "volume":
                if (!Number.isInteger(action.volume) || action.volume < 0 || action.volume > 100) return "Enter a shared volume from 0 to 100.";
                playback.volume = action.volume;
                break;
            default:
                return "Unknown playback action.";
        }
        playback.version++;
        putPlayback.run(code, JSON.stringify(playback));
        publish(findRoom.get(code));
        return null;
    }

    function memberKey(request) {
        const cookie = request.headers.cookie?.split(/;\s*/).find(value => value.startsWith(`${cookieName}=`));
        const token = cookie?.slice(cookieName.length + 1);
        return /^[\da-f]{64}$/.test(token ?? "") ? tokenHash(token) : null;
    }

    function setCookie(response, token, age) {
        const secure = publicOrigin?.startsWith("https:") ? "; Secure" : "";
        response.setHeader("Set-Cookie", `${cookieName}=${token}; Path=/api/music; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`);
    }

    function snapshot(room, role, now = Date.now()) {
        const hasHost = now - room.host_seen < hostPresenceWindow;
        return {
            code: room.code,
            name: room.name,
            role,
            serverTime: now,
            playback: room.ended_at ? null : readPlayback(room.code),
            status: room.ended_at ? "ended" : hasHost ? "active" : "reconnecting",
            deadline: !room.ended_at && !hasHost ? room.host_seen + hostPresenceWindow + graceSeconds * 1000 : null
        };
    }

    function publish(room) {
        for (const stream of streams.get(room.code) ?? []) {
            const member = findMember.get(stream.key, Date.now());
            if (!member) {
                stream.response.end();
                continue;
            }
            const data = snapshot(room, member.role);
            const version = data.playback?.version;
            if (stream.status !== data.status || stream.version !== version) {
                stream.status = data.status;
                stream.version = version;
                stream.response.write(`event: session\ndata: ${JSON.stringify(data)}\n\n`);
                if (data.status === "ended") stream.response.end();
            }
        }
    }

    function expireRoom(room, now) {
        if (!room.ended_at && now >= room.host_seen + hostPresenceWindow + graceSeconds * 1000) {
            endRoom.run(now, room.code);
            room = findRoom.get(room.code);
            publish(room);
        }
        return room;
    }

    function subscribe(response, key, member) {
        const entries = streams.get(member.code) ?? new Set();
        if (entries.size >= 64) return sendJson(response, 429, { error: "The session has too many open connections." });
        streams.set(member.code, entries);
        const stream = { key, response, status: null };
        entries.add(stream);
        response.on("close", () => {
            entries.delete(stream);
            if (!entries.size) streams.delete(member.code);
        });
        response.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no"
        });
        response.write("retry: 2000\n\n");
        if (member.role === "host" && !member.ended_at) touchHost.run(Date.now(), member.code);
        publish(findRoom.get(member.code));
    }

    const sweep = setInterval(() => {
        const now = Date.now();
        for (const room of openRooms.all()) {
            const entries = streams.get(room.code);
            if (entries && [...entries].some(entry => findMember.get(entry.key, now)?.role === "host")) {
                touchHost.run(now, room.code);
                publish(findRoom.get(room.code));
            } else {
                const current = expireRoom(room, now);
                if (!current.ended_at) publish(current);
            }
        }
        for (const entries of streams.values()) {
            for (const entry of entries) {
                if (!entry.response.write(": keep-alive\n\n")) entry.response.end();
            }
        }
        deleteExpiredMembers.run(now);
        deleteExpiredRooms.run(now - 24 * 60 * 60 * 1000);
        for (const [key, window] of rates) if (window.until <= now) rates.delete(key);
    }, 5000);
    sweep.unref();

    function allowAttempt(request, path) {
        const key = `${request.socket.remoteAddress}:${path}`;
        const now = Date.now();
        const prior = rates.get(key);
        const window = prior?.until > now ? prior : { count: 0, until: now + 60000 };
        window.count++;
        rates.set(key, window);
        return window.count <= (path === "/api/music/create" ? 10 : 40);
    }

    function assignMembership(response, code, role) {
        const token = randomBytes(32).toString("hex");
        insertMember.run(tokenHash(token), code, role, Date.now() + membershipSeconds * 1000);
        setCookie(response, token, membershipSeconds);
        sendJson(response, 200, { session: snapshot(findRoom.get(code), role) });
    }

    return async function handleMusic(request, response, path) {
        const key = memberKey(request);
        let member = key ? findMember.get(key, Date.now()) : null;
        if (member) member = { ...expireRoom(member, Date.now()), role: member.role };

        if (request.method === "GET" && path === "/api/music") {
            return sendJson(response, 200, { session: member ? snapshot(member, member.role) : null });
        }
        if (request.method === "GET" && path === "/api/music/events") {
            if (!member || member.ended_at) return sendJson(response, 401, { error: "Join an active session first." });
            return subscribe(response, key, member);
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
        member = key ? findMember.get(key, now) : null;
        if (member) member = { ...expireRoom(member, now), role: member.role };
        if (path === "/api/music/control") {
            if (member?.role !== "host" || member.ended_at) return sendJson(response, 403, { error: "Only the host can control playback." });
            const error = controlPlayback(member.code, data, now);
            if (error) return sendJson(response, 400, { error });
            return sendJson(response, 200, { session: snapshot(member, member.role) });
        }
        if (path === "/api/music/end") {
            if (member?.role !== "host" || member.ended_at) return sendJson(response, 403, { error: "Only the host can end the session." });
            endRoom.run(now, member.code);
            const ended = findRoom.get(member.code);
            publish(ended);
            return sendJson(response, 200, { session: snapshot(ended, "host") });
        }
        if (path === "/api/music/leave") {
            if (member?.role === "host" && !member.ended_at) return sendJson(response, 409, { error: "End the session to leave as host." });
            if (key) forgetMember.run(key);
            if (member) publish(member);
            setCookie(response, "", 0);
            return sendJson(response, 200, { session: null });
        }
        if (!["/api/music/create", "/api/music/join"].includes(path)) return sendJson(response, 404, { error: "Music endpoint not found." });
        if (member && !member.ended_at) return sendJson(response, 409, { error: "You’re already in a music session." });
        if (!allowAttempt(request, path)) return sendJson(response, 429, { error: "Too many attempts. Try again in a minute." });
        const { password } = data;
        if (typeof password !== "string" || password.length < 8 || password.length > 128 || !password.trim()) {
            return sendJson(response, 400, { error: "Enter a session password with 8 to 128 characters." });
        }
        if (path === "/api/music/create") {
            const name = typeof data.name === "string" ? data.name.trim() : "";
            if (!name || name.length > 64) return sendJson(response, 400, { error: "Enter a session name up to 64 characters." });
            const salt = randomBytes(16).toString("hex");
            const secret = await deriveKey(password, salt, 32);
            const code = randomBytes(6).toString("hex").toUpperCase();
            insertRoom.run(code, name, salt, secret.toString("hex"), Date.now());
            return assignMembership(response, code, "host");
        }

        const code = typeof data.code === "string" ? data.code.trim().toUpperCase() : "";
        const room = /^[A-F0-9]{12}$/.test(code) ? findRoom.get(code) : null;
        if (room && !expireRoom(room, Date.now()).ended_at) {
            const secret = await deriveKey(password, room.salt, 32);
            if (timingSafeEqual(secret, Buffer.from(room.password_hash, "hex")) && !expireRoom(findRoom.get(code), Date.now()).ended_at) {
                return assignMembership(response, code, "listener");
            }
        }
        return sendJson(response, 401, { error: "The invite code or password is incorrect, or the session has ended." });
    };
}
