window.createCampaignMusicPlayer = function createCampaignMusicPlayer(sendHostControl) {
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
    let isHost = false;
    let needsResync = true;
    let playerGeneration = 0;
    let sample;
    let armed = false;
    let ignoreUntil = 0;
    let lastGesture = 0;
    let seekPending = false;
    let gestureTimeline;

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

    function ignoreProgrammaticChange() {
        // The API does not distinguish a native gesture from an API command.
        // Wait for the player to settle on the authoritative state before sampling again.
        ignoreUntil = performance.now() + 650;
        armed = false;
        sample = undefined;
        seekPending = false;
    }

    function sendGesture(type, position) {
        const key = playback.track.key;
        const sentTimeline = playback.timeline;
        gestureTimeline = sentTimeline;
        Promise.resolve(sendHostControl(type, { key, timeline: sentTimeline, position })).then(accepted => {
            if (!accepted && playback?.track?.key === key && playback.timeline === sentTimeline) {
                if (type === "next") loadedKey = undefined;
                needsResync = true;
                sync();
            }
        }).finally(() => { gestureTimeline = undefined; });
    }

    function sampleHostPlayback() {
        if (!isHost || !ready || !mayPlay() || blocked || failedKey === loadedKey ||
            loadedKey !== playback.track.key || timeline !== playback.timeline || needsResync) return;
        const now = performance.now();
        if (now < ignoreUntil) return;

        const states = YT.PlayerState;
        const state = player.getPlayerState();
        const buffering = state === states.BUFFERING;
        const playing = buffering ? (sample?.playing ?? playback.playing) : state === states.PLAYING;
        if (!buffering && !playing && state !== states.PAUSED && state !== states.CUED) return;
        const position = player.getCurrentTime();
        if (!Number.isFinite(position) || position < 0) return;
        const videoUrl = player.getVideoUrl();
        const videoId = videoUrl && new URL(videoUrl, "https://www.youtube.com").searchParams.get("v");
        if (videoId && videoId !== playback.track.id) {
            if (!armed || gestureTimeline !== undefined) return;
            if (videoId === playback.queue[0]?.id) sendGesture("next");
            else {
                loadedKey = undefined;
                sync();
                message("Use Next video to advance the campaign queue.");
            }
            return;
        }
        if (!armed) {
            if (buffering || playing !== playback.playing) return;
            armed = true;
        }

        let jumped = false;
        if (sample) {
            if (buffering) sample.bufferStarted ??= now;
            const elapsed = sample.playing ? ((sample.bufferStarted ?? now) - sample.time) / 1000 : 0;
            const tolerance = 0.75;
            const min = sample.position + (sample.bufferStarted !== undefined || !playing ? 0 : elapsed) - tolerance;
            const max = sample.position + elapsed + tolerance;
            jumped = position < min || position > max;
            if (jumped) {
                seekPending = true;
                lastGesture = now;
            }
            if (sample.playing !== playing) lastGesture = now;
        }
        // YouTube can report the target timestamp well before a seek finishes buffering.
        if (!buffering || jumped) sample = { position, time: now, playing, bufferStarted: buffering ? now : undefined };

        if (gestureTimeline !== undefined || now - lastGesture < 250) return;
        const type = !buffering && playing !== playback.playing ? (playing ? "play" : "pause") : seekPending ? "seek" : null;
        if (!type) return;
        seekPending = false;
        sendGesture(type, position);
    }

    function sync() {
        if (!ready) return;
        const states = YT.PlayerState;
        const state = player.getPlayerState();
        if (!mayPlay()) {
            needsResync = true;
            if (state === states.PLAYING || state === states.BUFFERING) {
                ignoreProgrammaticChange();
                player.pauseVideo();
            }
            return;
        }

        const { track, playing } = playback;
        if (failedKey === track.key || (blocked && playing)) return;
        applyVolume();
        const moved = timeline !== playback.timeline;
        const sameTrack = loadedKey === track.key;
        const duration = sameTrack ? player.getDuration() || Infinity : Infinity;
        const position = Math.min(roomPosition(), duration);
        const force = needsResync;
        needsResync = false;
        if (isHost && sameTrack && !force) {
            // Give native gestures time to settle before correcting ordinary clock drift.
            if (!moved && (!playing || state !== states.PLAYING || !armed || seekPending ||
                gestureTimeline !== undefined || performance.now() - lastGesture < 500 ||
                Math.abs(player.getCurrentTime() - position) <= 2)) return;
        }
        // Acknowledge a native gesture without interrupting the iframe if it already
        // reached the accepted state. Commands from the website still apply directly.
        if (isHost && sameTrack && moved && !force && gestureTimeline === playback.timeline - 1) {
            const matchesState = state === states.BUFFERING ||
                (playing ? state === states.PLAYING : state === states.PAUSED || state === states.CUED);
            if (matchesState && Math.abs(player.getCurrentTime() - position) < 0.75) {
                timeline = playback.timeline;
                return;
            }
        }
        if (sameTrack && playing && state === states.BUFFERING) {
            needsResync = force;
            return;
        }
        if (sameTrack && !playing && (moved || force) &&
            (state === states.PAUSED || (state === states.PLAYING && Math.abs(player.getCurrentTime() - position) < 0.75))) {
            ignoreProgrammaticChange();
            timeline = playback.timeline;
            if (state === states.PLAYING) player.pauseVideo();
            else player.seekTo(position, true);
            return;
        }
        if (!sameTrack || ((moved || force) && (!playing || state === states.ENDED))) {
            ignoreProgrammaticChange();
            loadedKey = track.key;
            timeline = playback.timeline;
            const options = { videoId: track.id, startSeconds: position };
            if (playing) player.loadVideoById(options);
            else player.cueVideoById(options);
            return;
        }

        if (!playing) {
            if (state === states.PLAYING || state === states.BUFFERING) {
                ignoreProgrammaticChange();
                player.pauseVideo();
            }
        } else if (state !== states.BUFFERING && state !== states.ENDED) {
            if (moved || force || Math.abs(player.getCurrentTime() - position) > 2) {
                ignoreProgrammaticChange();
                player.seekTo(position, true);
            }
            if (state !== states.PLAYING) {
                ignoreProgrammaticChange();
                player.playVideo();
            }
            timeline = playback.timeline;
        }
    }

    function loadPlayer() {
        if (player || loading) return;
        loading = true;
        message("Loading YouTube…");
        const create = () => {
            const generation = ++playerGeneration;
            player = new YT.Player("music-youtube", {
                playerVars: { playsinline: 1, controls: isHost ? 1 : 0, origin: location.origin },
                events: {
                    onReady() {
                        if (generation !== playerGeneration) return;
                        ready = true;
                        loading = false;
                        message("");
                        sync();
                    },
                    onStateChange({ data }) {
                        if (generation !== playerGeneration) return;
                        const states = YT.PlayerState;
                        if (data === states.PLAYING && (!mayPlay() || (!isHost && !playback.playing))) {
                            ignoreProgrammaticChange();
                            player.pauseVideo();
                        }
                        if (isHost && mayPlay() && timeline === playback.timeline && loadedKey === playback.track.key) {
                            if (data === states.PLAYING && blocked) {
                                blocked = false;
                                message("");
                            }
                            const expected = playback.playing ? data === states.PLAYING : data === states.PAUSED || data === states.CUED;
                            if (expected) armed = true;
                        }
                        if (data === states.ENDED && mayPlay() && playback.playing) {
                            message("This video has ended.");
                        }
                    },
                    onAutoplayBlocked() {
                        if (generation !== playerGeneration || !mayPlay()) return;
                        blocked = true;
                        message("Select Start audio to hear the session.", true);
                    },
                    onError() {
                        if (generation !== playerGeneration) return;
                        failedKey = loadedKey;
                        message("YouTube couldn’t play this video in your browser.", true);
                    },
                    onPlaybackRateChange({ data }) {
                        if (generation === playerGeneration && data !== 1) player.setPlaybackRate(1);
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
        needsResync = true;
        if (failedKey) loadedKey = undefined;
        failedKey = undefined;
        dock.hidden = !playback?.track;
        message("");
        if (!dock.hidden) loadPlayer();
        sync();
    }

    function update(session, offset) {
        const hostControls = session?.role === "host";
        if (isHost !== hostControls && player) {
            playerGeneration++;
            player.destroy();
            const mount = document.createElement("div");
            mount.id = "music-youtube";
            video.replaceChildren(mount);
            player = undefined;
            loading = ready = false;
            loadedKey = appliedVolume = undefined;
            ignoreProgrammaticChange();
        }
        isHost = hostControls;
        if (roomCode !== session?.code) {
            roomCode = session?.code;
            enabled = false;
            blocked = false;
            loadedKey = undefined;
            needsResync = true;
            ignoreProgrammaticChange();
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
    setInterval(sampleHostPlayback, 200);
    setInterval(() => {
        if (dock.hidden || !playback?.track) return;
        const duration = ready && loadedKey === playback.track.key ? player.getDuration() || Infinity : Infinity;
        const seconds = Math.floor(Math.min(roomPosition(), duration));
        const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
        progress.textContent = `${playback.playing ? "Playing" : "Paused"} · ${time}`;
    }, 500);
    return { update };
};
