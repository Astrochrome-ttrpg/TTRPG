window.createCampaignMusicPlayer = function createCampaignMusicPlayer() {
    const dock = document.getElementById("music-dock");
    const video = dock.querySelector(".music-video");
    const status = document.getElementById("music-player-message");
    const retry = document.getElementById("music-retry");
    const enable = document.getElementById("music-enable");
    const volume = document.getElementById("music-personal");
    const progress = document.getElementById("music-progress");
    const title = document.getElementById("music-dock-title");
    const storageKey = "astrochrome.music.volume";
    const enableKey = "astrochrome.music.enabledRoom";
    try {
        volume.value = localStorage.getItem(storageKey) ?? "100";
    } catch {
        // Playback still works when browser storage is unavailable.
    }

    let roomCode;
    let playback;
    let clockOffset = 0;
    let enabled = false;
    let visible = false;
    let blocked = false;
    let failedKey;
    let loading = false;
    let ready = false;
    let player;
    let loadedKey;
    let timeline;
    let appliedVolume;

    function message(text, canStart = false) {
        status.textContent = text;
        status.hidden = !text;
        retry.hidden = !canStart;
    }

    function mayPlay() {
        return enabled && visible && !document.hidden && Boolean(playback?.track);
    }

    function roomPosition() {
        return playback.position + (playback.playing ? Math.max(0, Date.now() + clockOffset - playback.anchor) / 1000 : 0);
    }

    function applyVolume() {
        const effective = Math.round(playback.volume * Number(volume.value) / 100);
        if (effective !== appliedVolume) {
            player.setVolume(effective);
            appliedVolume = effective;
        }
    }

    function sync() {
        if (!ready) return;
        const states = YT.PlayerState;
        const state = player.getPlayerState();
        if (!mayPlay()) {
            if (state === states.PLAYING || state === states.BUFFERING) player.pauseVideo();
            return;
        }

        const { track, playing } = playback;
        if (failedKey === track.key || (blocked && playing)) return;
        applyVolume();
        const moved = timeline !== playback.timeline;
        const sameTrack = loadedKey === track.key;
        const duration = sameTrack ? player.getDuration() || Infinity : Infinity;
        const position = Math.min(roomPosition(), duration);
        if (!sameTrack || (moved && (!playing || state === states.ENDED))) {
            loadedKey = track.key;
            timeline = playback.timeline;
            const options = { videoId: track.id, startSeconds: position };
            if (playing) player.loadVideoById(options);
            else player.cueVideoById(options);
            return;
        }

        if (!playing) {
            if (state === states.PLAYING || state === states.BUFFERING) player.pauseVideo();
        } else if (state !== states.BUFFERING && state !== states.ENDED) {
            if (moved || Math.abs(player.getCurrentTime() - position) > 2) player.seekTo(position, true);
            if (state !== states.PLAYING) player.playVideo();
            timeline = playback.timeline;
        }
    }

    function loadPlayer() {
        if (player || loading) return;
        loading = true;
        message("Loading YouTube…");
        const create = () => {
            player = new YT.Player("music-youtube", {
                playerVars: { playsinline: 1, controls: 0, origin: location.origin },
                events: {
                    onReady() {
                        ready = true;
                        loading = false;
                        message("");
                        sync();
                    },
                    onStateChange({ data }) {
                        if (data === YT.PlayerState.PLAYING && (!mayPlay() || !playback.playing)) player.pauseVideo();
                        if (data === YT.PlayerState.ENDED && mayPlay() && playback.playing) {
                            message("This video has ended.");
                        }
                    },
                    onAutoplayBlocked() {
                        if (!mayPlay()) return;
                        blocked = true;
                        message("Select Start audio to hear the session.", true);
                    },
                    onError() {
                        failedKey = loadedKey;
                        message("YouTube couldn’t play this video in your browser.", true);
                    }
                }
            });
        };
        if (window.YT?.Player) {
            create();
            return;
        }
        window.onYouTubeIframeAPIReady = create;
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.addEventListener("error", () => {
            loading = false;
            script.remove();
            message("YouTube couldn’t load. Select Start audio to try again.", true);
        });
        document.head.append(script);
    }

    function startAudio() {
        if (!roomCode) return;
        enabled = true;
        try {
            sessionStorage.setItem(enableKey, roomCode);
        } catch {
            // The choice still applies to this page.
        }
        enable.hidden = true;
        blocked = false;
        if (failedKey) loadedKey = undefined;
        failedKey = undefined;
        dock.hidden = !playback?.track;
        message("");
        if (!dock.hidden) loadPlayer();
        sync();
    }

    function update(session, offset) {
        if (roomCode !== session?.code) {
            roomCode = session?.code;
            enabled = false;
            blocked = false;
            loadedKey = undefined;
            try {
                enabled = Boolean(roomCode && sessionStorage.getItem(enableKey) === roomCode);
            } catch {
                // A fresh interaction can still enable audio.
            }
        }
        const previousKey = playback?.track?.key;
        playback = session?.playback;
        clockOffset = offset;
        enable.hidden = !session || enabled;
        dock.hidden = !playback?.track || !enabled;
        if (playback?.track?.key !== previousKey) {
            failedKey = undefined;
            message(blocked ? "Select Start audio to hear the session." : "", blocked);
        }
        if (!dock.hidden) {
            title.textContent = playback.track.title;
            loadPlayer();
        }
        sync();
    }

    new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio > 0.5;
        sync();
    }, { threshold: [0, 0.51] }).observe(video);
    document.addEventListener("visibilitychange", sync);
    enable.addEventListener("click", startAudio);
    retry.addEventListener("click", startAudio);
    volume.addEventListener("input", () => {
        try {
            localStorage.setItem(storageKey, volume.value);
        } catch {
            // The new volume still applies to this page.
        }
        if (ready && playback) applyVolume();
    });
    setInterval(sync, 4000);
    setInterval(() => {
        if (dock.hidden || !playback?.track) return;
        const duration = ready && loadedKey === playback.track.key ? player.getDuration() || Infinity : Infinity;
        const seconds = Math.floor(Math.min(roomPosition(), duration));
        const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
        progress.textContent = `${playback.playing ? "Playing" : "Paused"} · ${time}`;
    }, 500);
    return { update };
};
