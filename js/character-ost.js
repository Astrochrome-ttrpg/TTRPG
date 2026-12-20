(() => {
    const list = document.querySelector("[data-character-ost]");
    const empty = document.querySelector("[data-character-ost-empty]");
    const panel = document.querySelector("[data-ost-player]");
    const panelHome = panel.parentElement;
    const track = panel.querySelector("[data-ost-track]");
    const video = panel.querySelector("[data-ost-video]");
    const status = panel.querySelector("[data-ost-status]");
    const toggle = panel.querySelector("[data-ost-toggle]");
    const back = panel.querySelector("[data-ost-rewind]");
    const forward = panel.querySelector("[data-ost-forward]");
    const youtubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"];
    const observedViewability = new Map();
    let currentTracks = null;
    let activeTrack;
    let player;
    let playing = false;
    let generation = 0;

    function message(text) {
        status.textContent = text;
        status.hidden = !text;
    }

    function showViewability(element, viewable) {
        element.hidden = viewable === undefined;
        element.textContent = viewable === undefined ? "" : viewable ? "viewable on this site" : "not viewable on this site";
    }

    function updateControls(ready, isPlaying = false, canSeek = false) {
        playing = isPlaying;
        toggle.textContent = playing ? "Pause" : "Play";
        toggle.disabled = !ready;
        back.disabled = forward.disabled = !canSeek;
    }

    function close() {
        generation++;
        player?.destroy();
        player = undefined;
        video.replaceChildren();
        updateControls(false);
        panel.hidden = true;
        message("");
        if (activeTrack) {
            const { button, slot, label } = activeTrack;
            button.textContent = "Play here";
            button.setAttribute("aria-label", `Play ${label} here`);
            button.setAttribute("aria-expanded", "false");
            slot.hidden = true;
            panelHome.append(panel);
            activeTrack = undefined;
        }
    }

    function getVideoID(url) {
        const parts = url.pathname.split("/");
        const id = url.hostname === "youtu.be" ? parts[1] :
            ["embed", "live", "shorts"].includes(parts[1]) ? parts[2] : url.searchParams.get("v");
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    async function playHere(id, entry) {
        const wasOpen = activeTrack === entry;
        close();
        if (wasOpen) return;
        activeTrack = entry;
        const request = generation;
        const { button, slot, label, viewability } = entry;
        const recordViewability = viewable => {
            observedViewability.set(id, viewable);
            showViewability(viewability, viewable);
        };
        button.textContent = "Close player";
        button.setAttribute("aria-label", `Close player for ${label}`);
        button.setAttribute("aria-expanded", "true");
        track.textContent = label;
        slot.append(panel);
        slot.hidden = false;
        panel.hidden = false;
        message("Loading YouTube…");
        let failed = false;
        try {
            const YT = await window.loadYouTubePlayerAPI();
            if (request !== generation) return;
            const mount = document.createElement("div");
            video.append(mount);
            player = new YT.Player(mount, {
                videoId: id,
                playerVars: { playsinline: 1, controls: 1, origin: location.origin },
                events: {
                    onReady({ target }) {
                        if (request !== generation) return;
                        updateControls(true);
                        message("");
                        target.playVideo();
                    },
                    onStateChange({ data }) {
                        if (request !== generation || failed) return;
                        const playing = data === YT.PlayerState.PLAYING;
                        const buffering = data === YT.PlayerState.BUFFERING;
                        const paused = data === YT.PlayerState.PAUSED;
                        updateControls(true, playing || buffering, playing || buffering || paused);
                        if (playing) {
                            recordViewability(true);
                            message("");
                        }
                    },
                    onAutoplayBlocked() {
                        if (request !== generation) return;
                        updateControls(true);
                        message("Select Play to start playback.");
                    },
                    onError({ data } = {}) {
                        if (request !== generation) return;
                        failed = true;
                        if (data === 101 || data === 150 || data === 100) recordViewability(false);
                        updateControls(false);
                        message("This video couldn’t play here. Use its YouTube link to open it directly.");
                    }
                }
            });
        } catch {
            if (request === generation) message("YouTube couldn’t load. Close and reopen the player to retry, or use the YouTube link.");
        }
    }

    function render(tracks) {
        if (tracks === currentTracks) return;
        close();
        currentTracks = tracks;
        let hasLinks = false;
        let slotNumber = 0;
        const renderTrack = ({ cue, title, url, viewableOnSite }, group) => {
            const item = document.createElement("li");
            const label = [cue, title].filter(Boolean).join(" — ") || "Open on YouTube";
            const playerLabel = group ? `${group} — ${label}` : label;
            const linkURL = URL.canParse(url) ? new URL(url) : null;
            if (linkURL?.protocol !== "https:" || !youtubeHosts.includes(linkURL.hostname)) {
                item.textContent = label;
                return item;
            }

            const row = document.createElement("div");
            row.className = "character-ost-track";
            const link = document.createElement("a");
            link.href = linkURL.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = label;
            row.append(link);
            item.append(row);
            hasLinks = true;

            const id = getVideoID(linkURL);
            if (id) {
                const slot = document.createElement("div");
                slot.id = `character-ost-video-${++slotNumber}`;
                slot.hidden = true;
                const button = document.createElement("button");
                button.type = "button";
                button.className = "campaign-nav-button";
                button.textContent = "Play here";
                button.setAttribute("aria-label", `Play ${playerLabel} here`);
                button.setAttribute("aria-controls", slot.id);
                button.setAttribute("aria-expanded", "false");
                const viewability = document.createElement("span");
                viewability.className = "character-ost-viewability";
                showViewability(viewability, observedViewability.get(id) ?? viewableOnSite);
                const entry = { button, slot, label: playerLabel, viewability };
                button.addEventListener("click", () => playHere(id, entry));
                row.append(button, viewability);
                item.append(slot);
            }
            return item;
        };
        const items = (tracks || []).map(entry => {
            if (!entry.group) return renderTrack(entry);
            const item = document.createElement("li");
            item.className = "character-ost-group";
            const heading = document.createElement("h3");
            heading.textContent = entry.group;
            const groupTracks = document.createElement("ul");
            groupTracks.append(...entry.tracks.map(track => renderTrack(track, entry.group)));
            item.append(heading, groupTracks);
            return item;
        });
        list.replaceChildren(...items);
        list.hidden = !items.length;
        empty.hidden = hasLinks;
    }

    function seek(offset) {
        const duration = player.getDuration();
        if (!duration) return;
        player.seekTo(Math.max(0, Math.min(duration, player.getCurrentTime() + offset)), true);
    }

    toggle.addEventListener("click", () => {
        if (playing) player.pauseVideo();
        else player.playVideo();
    });
    back.addEventListener("click", () => seek(-10));
    forward.addEventListener("click", () => seek(10));

    window.characterOST = { render, close };
})();
