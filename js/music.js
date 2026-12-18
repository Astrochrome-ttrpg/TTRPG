(() => {
    const view = document.querySelector('[data-campaign-view="music-player"]');
    const field = id => document.getElementById(`music-${id}`);
    const status = field("status");
    const code = new URL(location.href).searchParams.get("musicRoom");
    if (getCampaignSection(view.dataset.campaignView).unavailable) {
        status.textContent = "Music Player is currently unavailable.";
        if (code) selectCampaignView(view.dataset.campaignView);
        return;
    }

    const endpoint = new URL("api/music", document.baseURI);
    const lobby = field("lobby");
    const panel = field("session");
    const feedback = field("feedback");
    const invite = field("invite-link");
    const playbackPlayer = window.createCampaignMusicPlayer((type, data) => {
        if (session?.role !== "host" || session.status === "ended") return false;
        return control(type, data);
    });
    const sharedVolume = field("shared-volume");

    let session;
    let stream;
    let requestPending = false;
    let refreshPending = false;
    let revision = 0;
    let clockOffset = 0;

    async function request(path = "", data) {
        const started = Date.now();
        const response = await fetch(endpoint.href + path, {
            method: data ? "POST" : "GET",
            headers: data ? { "Content-Type": "application/json" } : {},
            body: data ? JSON.stringify(data) : undefined,
            cache: "no-store",
            signal: AbortSignal.timeout(8000)
        });
        if (!response.headers.get("content-type")?.includes("application/json")) {
            throw new Error("Music sessions require the hosted campaign server.");
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "The music server could not complete the request.");
        if (result.session?.serverTime) clockOffset = result.session.serverTime - (started + Date.now()) / 2;
        return result.session;
    }

    function render(next) {
        const previousPlayback = session?.playback;
        session = next;
        const active = session && session.status !== "ended";
        lobby.hidden = Boolean(active);
        panel.hidden = !active;
        if (!active) {
            playbackPlayer.update(null, clockOffset);
            status.textContent = next?.status === "ended" ? "This music session has ended." : "Create a session or join with an invite code and password.";
            return;
        }

        status.textContent = session.status === "reconnecting" ? "Waiting for the host to reconnect…" : "You’re connected to the music session.";
        const isHost = session.role === "host";
        field("name").textContent = session.name;
        field("role").textContent = isHost ? "Host" : "Listener";
        field("invite").hidden = !isHost;
        field("end").hidden = !isHost;
        field("leave").hidden = isHost;
        const playback = session.playback;
        field("host-playback").hidden = !isHost;
        field("current").textContent = playback.track?.title ?? "No video selected.";
        field("toggle").textContent = playback.playing ? "Pause" : "Play";
        field("toggle").disabled = field("stop").disabled = field("seek").querySelector("button").disabled = !playback.track;
        field("next").disabled = field("dock-next").disabled = !playback.queue.length;
        field("dock-next").hidden = !isHost;
        if (previousPlayback?.volume !== playback.volume && document.activeElement !== sharedVolume) sharedVolume.value = playback.volume;
        if (previousPlayback?.version !== playback.version) {
            field("queue").replaceChildren(...playback.queue.map(track => {
                const item = document.createElement("li");
                item.textContent = track.title;
                return item;
            }));
            field("queue-empty").hidden = Boolean(playback.queue.length);
        }
        playbackPlayer.update(session, clockOffset);
        if (isHost) {
            const url = new URL(location.href);
            url.hash = "";
            url.searchParams.set("musicRoom", session.code);
            invite.value = url.href;
        }
    }

    function stopStream() {
        stream?.close();
        stream = undefined;
    }

    function showSession(next) {
        const sameRoom = session?.code === next?.code;
        if (sameRoom && next && next.serverTime < session.serverTime) return;
        if (sameRoom && next && next.status !== "ended" &&
            (session.status === "ended" || next.playback.version < session.playback.version)) return;
        render(next);
        if (!next || next.status === "ended") {
            stopStream();
            return;
        }
        if (sameRoom && stream && stream.readyState !== EventSource.CLOSED) return;
        stopStream();
        const connection = new EventSource(endpoint.href + "/events");
        stream = connection;
        connection.addEventListener("session", event => {
            if (stream !== connection) return;
            const state = JSON.parse(event.data);
            if (state.code === session?.code) showSession(state);
        });
        connection.addEventListener("error", () => {
            if (stream !== connection) return;
            status.textContent = "Connection lost. Reconnecting…";
            refresh();
        });
    }

    async function refresh() {
        if (requestPending || refreshPending) return;
        refreshPending = true;
        const version = revision;
        try {
            const next = await request();
            if (version === revision) showSession(next);
        } catch (error) {
            if (version === revision) {
                status.textContent = session ? "Connection lost. Reconnecting…" : error.message;
            }
        } finally {
            refreshPending = false;
        }
    }

    async function submit(path, data, button) {
        if (requestPending) return false;
        requestPending = true;
        revision++;
        if (button) button.disabled = true;
        feedback.textContent = "";
        try {
            const next = await request(path, data);
            if (button) button.disabled = false;
            showSession(next);
            return true;
        } catch (error) {
            feedback.textContent = error.message;
            if (button) button.disabled = false;
            return false;
        } finally {
            requestPending = false;
        }
    }

    for (const action of ["create", "join"]) {
        const form = field(action);
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const values = Object.fromEntries(new FormData(form));
            if (await submit("/" + action, values, form.querySelector("button"))) form.reset();
        });
    }

    field("leave").addEventListener("click", event => submit("/leave", {}, event.currentTarget));
    field("end").addEventListener("click", event => {
        if (window.confirm("End this music session for everyone?")) submit("/end", {}, event.currentTarget);
    });
    const control = (type, data, button) => submit("/control", { type, key: session?.playback?.track?.key, ...data }, button);
    field("add-track").addEventListener("submit", async event => {
        event.preventDefault();
        const form = event.currentTarget;
        if (await control("add", Object.fromEntries(new FormData(form)), form.querySelector("button"))) form.reset();
    });
    field("toggle").addEventListener("click", event => control(session.playback.playing ? "pause" : "play", {}, event.currentTarget));
    field("stop").addEventListener("click", event => control("stop", {}, event.currentTarget));
    field("next").addEventListener("click", event => control("next", {}, event.currentTarget));
    field("dock-next").addEventListener("click", event => control("next", {}, event.currentTarget));
    field("seek").addEventListener("submit", event => {
        event.preventDefault();
        const value = field("seek-position").value.trim();
        if (!/^(?:\d+(?:\.\d+)?|\d+:[0-5]\d)$/.test(value)) {
            feedback.textContent = "Enter a timestamp such as 1:30 or 90.";
            return;
        }
        const parts = value.split(":").map(Number);
        const position = parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0];
        control("seek", { position }, event.currentTarget.querySelector("button"));
    });
    field("shared").addEventListener("submit", event => {
        event.preventDefault();
        control("volume", { volume: sharedVolume.valueAsNumber }, event.currentTarget.querySelector("button"));
    });
    field("open").addEventListener("click", () => {
        document.querySelector('.campaign-nav-button[data-campaign-view="music-player"]')?.click();
    });
    field("copy").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(invite.value);
            feedback.textContent = "Invite link copied.";
        } catch {
            invite.select();
            feedback.textContent = "Select and copy the invite link.";
        }
    });

    if (code && /^[\da-f]{12}$/i.test(code)) {
        field("join-code").value = code.toUpperCase();
        document.querySelector('.campaign-nav-button[data-campaign-view="music-player"]')?.click();
    }
    window.addEventListener("online", refresh);
    new MutationObserver(() => {
        if (!view.hidden) refresh();
    }).observe(view, { attributes: true, attributeFilter: ["hidden"] });
    setInterval(() => {
        if (!view.hidden || (session && session.status !== "ended")) {
            if (!stream || stream.readyState === EventSource.CLOSED) refresh();
        }
    }, 5000);
    setInterval(() => {
        if (session?.status === "active" && stream?.readyState === EventSource.OPEN) refresh();
    }, 20000);
    refresh();
})();
