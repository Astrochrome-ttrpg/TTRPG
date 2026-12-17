(() => {
    const view = document.querySelector('[data-campaign-view="music-player"]');
    const dock = document.getElementById("music-dock");
    const video = dock.querySelector(".music-video");
    const element = name => document.getElementById(`music-${name}`);
    const join = element("join");
    const retry = element("retry");
    const playerMessage = element("player-message");
    const status = element("status");
    const feedback = element("feedback");
    const login = element("login");
    const controls = element("dm");
    const playPause = element("play-pause");
    const volume = element("volume-value");
    const seek = element("seek");
    const queue = element("queue");
    const api = new URL("api/music", document.baseURI).href;

    let room;
    let serverOffset = 0;
    let joined = false;
    let visible = false;
    let fetching = false;
    let updating = false;
    let requestVersion = 0;

    let player;
    let ready = false;
    let loading = false;
    let loadedKey;
    let appliedTimeline;
    let appliedVolume;
    let durationReported;
    let blocked = false;
    let failedKey;

    function showPlayerMessage(message, allowRetry = false) {
        playerMessage.textContent = message;
        playerMessage.hidden = !message;
        retry.hidden = !allowRetry;
    }

    function mayPlay() {
        return joined && visible && !document.hidden;
    }

    function sharedPosition() {
        const elapsed = room.playing ? Math.max(0, Date.now() + serverOffset - room.startedAt) / 1000 : 0;
        return Math.min(room.position + elapsed, room.track.duration ?? Infinity);
    }

    function syncPlayer() {
        if (!ready) return;
        if (!mayPlay() || !room?.track) {
            if (player.getPlayerState() === YT.PlayerState.PLAYING || player.getPlayerState() === YT.PlayerState.BUFFERING) {
                player.pauseVideo();
            }
            return;
        }

        const { track, playing, timeline } = room;
        if (failedKey === track.key || (blocked && playing)) return;
        const position = sharedPosition();
        if (appliedVolume !== room.volume) {
            player.setVolume(room.volume);
            appliedVolume = room.volume;
        }
        if (loadedKey !== track.key || (!playing && appliedTimeline !== timeline)) {
            loadedKey = track.key;
            appliedTimeline = timeline;
            const options = { videoId: track.id, startSeconds: position };
            if (playing) player.loadVideoById(options);
            else player.cueVideoById(options);
            return;
        }

        const state = player.getPlayerState();
        if (playing && state !== YT.PlayerState.BUFFERING) {
            if (appliedTimeline !== timeline || Math.abs(player.getCurrentTime() - position) > 2) {
                player.seekTo(position, true);
            }
            if (state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.ENDED) player.playVideo();
            appliedTimeline = timeline;
        } else if (!playing && (state === YT.PlayerState.PLAYING || state === YT.PlayerState.BUFFERING)) {
            player.pauseVideo();
        }
    }

    function reportDuration() {
        const track = room?.track;
        if (!track || !room.isDm || !ready || updating || track.duration || loadedKey !== track.key || durationReported === track.key) return;
        const url = player.getVideoUrl();
        const duration = player.getDuration();
        if (!url || !Number.isFinite(duration) || duration <= 0 || new URL(url).searchParams.get("v") !== track.id) return;
        durationReported = track.key;
        sendCommand("/control", { type: "duration", key: track.key, seconds: duration }, true).then(success => {
            if (!success && durationReported === track.key) durationReported = undefined;
        });
    }

    function loadPlayer() {
        if (player || loading) return;
        loading = true;
        const createPlayer = () => {
            if (player) return;
            player = new YT.Player("music-video", {
                playerVars: { playsinline: 1, origin: location.origin },
                events: {
                    onReady: () => {
                        ready = true;
                        loading = false;
                        showPlayerMessage("");
                        syncPlayer();
                    },
                    onStateChange: ({ data }) => {
                        if (data === YT.PlayerState.PLAYING && !mayPlay()) player.pauseVideo();
                        if (data === YT.PlayerState.PLAYING || data === YT.PlayerState.CUED) reportDuration();
                    },
                    onAutoplayBlocked: () => {
                        blocked = true;
                        showPlayerMessage("Select Start playback to hear the shared video.", true);
                    },
                    onError: () => {
                        failedKey = loadedKey;
                        showPlayerMessage("YouTube couldn’t play this video here.", true);
                    }
                }
            });
        };

        if (window.YT?.Player) {
            createPlayer();
            return;
        }
        window.onYouTubeIframeAPIReady = createPlayer;
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.addEventListener("error", () => {
            loading = false;
            script.remove();
            showPlayerMessage("YouTube couldn’t load. Try Start playback again.", true);
        });
        document.head.append(script);
    }

    function renderPlayback() {
        join.textContent = joined ? "Leave playback" : "Join playback";
        dock.hidden = !joined || !room?.track;
        if (!dock.hidden) loadPlayer();
        syncPlayer();
    }

    function renderRoom(next, offset) {
        if (room?.track?.key !== next.track?.key) {
            failedKey = undefined;
            if (!blocked) showPlayerMessage("");
        }
        const volumeChanged = next.volume !== room?.volume;
        const queueChanged = next.revision !== room?.revision || next.isDm !== room?.isDm;
        room = next;
        serverOffset = offset;
        join.disabled = false;
        const message = next.track ? (next.playing ? "Shared playback is active." : "Shared playback is paused.") : "No video is playing.";
        if (status.textContent !== message) status.textContent = message;
        login.hidden = next.isDm;
        controls.hidden = !next.isDm;
        playPause.disabled = seek.querySelector("button").disabled = !next.track;
        element("skip").disabled = !next.track;
        playPause.textContent = next.playing ? "Pause for everyone" : "Resume for everyone";
        if (volumeChanged && document.activeElement !== volume) volume.value = next.volume;
        if (queueChanged) {
            queue.replaceChildren(...(next.queue ?? []).map(track => {
                const item = document.createElement("li");
                const link = document.createElement("a");
                link.href = `https://www.youtube.com/watch?v=${track.id}`;
                link.textContent = track.id;
                link.target = "_blank";
                link.rel = "noopener";
                item.append(link);
                return item;
            }));
            element("queue-empty").hidden = queue.childElementCount > 0;
        }
        renderPlayback();
    }

    async function request(path = "", body) {
        const start = Date.now();
        const response = await fetch(`${api}${path}`, body ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(8000)
        } : { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Shared playback is unavailable on this host.");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "The music room could not complete the request.");
        return { data, offset: data.serverTime - (start + Date.now()) / 2 };
    }

    async function refresh() {
        if (fetching || updating || (view.hidden && !joined)) return;
        fetching = true;
        const version = requestVersion;
        try {
            const { data, offset } = await request();
            if (version === requestVersion) {
                renderRoom(data, offset);
                reportDuration();
            }
        } catch {
            if (version === requestVersion) status.textContent = "The shared music server is unavailable. Retrying…";
        } finally {
            fetching = false;
        }
    }

    async function sendCommand(path, body, quiet = false) {
        if (updating) return false;
        updating = true;
        requestVersion++;
        if (!quiet) feedback.textContent = "";
        try {
            const { data, offset } = await request(path, body);
            renderRoom(data, offset);
            return true;
        } catch (error) {
            if (!quiet) feedback.textContent = error.message;
            return false;
        } finally {
            updating = false;
        }
    }

    function togglePlayback() {
        joined = !joined;
        renderPlayback();
        if (joined) refresh();
    }

    new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio > 0.5;
        syncPlayer();
    }, { threshold: [0, 0.51] }).observe(video);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) syncPlayer();
        else refresh();
    });
    new MutationObserver(refresh).observe(view, { attributes: true, attributeFilter: ["hidden"] });
    setInterval(refresh, 2000);

    join.addEventListener("click", togglePlayback);
    element("leave").addEventListener("click", togglePlayback);
    retry.addEventListener("click", () => {
        blocked = false;
        failedKey = undefined;
        loadedKey = undefined;
        showPlayerMessage("");
        loadPlayer();
        syncPlayer();
    });
    login.addEventListener("submit", async event => {
        event.preventDefault();
        const input = element("password");
        const password = input.value;
        input.value = "";
        await sendCommand("/login", { password });
    });
    element("logout").addEventListener("click", () => sendCommand("/logout", {}));
    element("enqueue").addEventListener("submit", async event => {
        event.preventDefault();
        const link = element("link");
        if (await sendCommand("/control", { type: "enqueue", link: link.value })) link.value = "";
    });
    playPause.addEventListener("click", () => sendCommand("/control", { type: room.playing ? "pause" : "play", key: room.track?.key }));
    element("skip").addEventListener("click", () => sendCommand("/control", { type: "skip", key: room.track?.key }));
    seek.addEventListener("submit", event => {
        event.preventDefault();
        const value = element("timestamp").value.trim();
        if (!/^\d+(?:\.\d+)?$|^\d+:[0-5]\d$/.test(value)) {
            feedback.textContent = "Enter a timestamp such as 1:30 or 90.";
            return;
        }
        const parts = value.split(":").map(Number);
        const seconds = parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0];
        sendCommand("/control", { type: "seek", key: room.track?.key, seconds });
    });
    element("volume").addEventListener("submit", event => {
        event.preventDefault();
        sendCommand("/control", { type: "volume", volume: volume.valueAsNumber });
    });
    refresh();
})();
