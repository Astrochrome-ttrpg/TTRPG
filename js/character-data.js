(() => {
    const { url, publishableKey } = window.characterDataConfig;
    const configured = Boolean(url && publishableKey);
    const rest = `${url}/rest/v1`;
    const records = new Map();
    const drafts = new Map();
    const sessions = new Map();
    const currencyIds = window.campaignCurrencies.map(({ id }) => id);
    let gmSession;
    let watch;
    let realtimeClient;

    async function request(path, options = {}, token) {
        const headers = { apikey: publishableKey, ...options.headers };
        if (token) headers.Authorization = `Bearer ${token}`;
        const response = await fetch(rest + path, {
            ...options, headers, cache: "no-store", signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw Object.assign(new Error("Character data request failed"), { status: response.status });
        return response.json();
    }

    function receive(row) {
        if (row.revision <= (records.get(row.id)?.revision ?? 0)) return;
        records.set(row.id, row);
        if (watch?.id === row.id) watch.onUpdate();
    }

    async function refresh(id) {
        const [row] = await request(`/character_sheets?id=eq.${encodeURIComponent(id)}&select=*`);
        if (!row) throw new Error("Character sheet is missing");
        receive(row);
    }

    function observe(id, onUpdate, onError) {
        if (watch?.id === id) return;
        if (watch) {
            clearInterval(watch.timer);
            const { channel } = watch;
            if (channel) realtimeClient.then(client => client.removeChannel(channel));
        }
        watch = null;
        if (!configured || !id) return;

        const active = { id, onUpdate, onError };
        watch = active;
        const reload = () => refresh(id).catch(() => {
            if (watch === active && !records.has(id)) onError();
        });
        reload();
        active.timer = setInterval(reload, 30000);
        realtimeClient ??= import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm")
            .then(({ createClient }) => createClient(url, publishableKey, {
                auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
            }));
        realtimeClient.then(client => {
            if (watch !== active) return;
            active.channel = client.channel(`character-sheet:${id}:${crypto.randomUUID()}`)
                .on("postgres_changes", {
                    event: "UPDATE", schema: "public", table: "character_sheets", filter: `id=eq.${id}`
                }, ({ new: row }) => receive(row))
                .subscribe(status => { if (status === "SUBSCRIBED" && watch === active) reload(); });
        }).catch(() => {
            // The refresh timer continues when Realtime or the CDN is unavailable.
            realtimeClient = null;
        });
    }

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && watch) {
            const { id, onError } = watch;
            refresh(id).catch(() => { if (watch?.id === id && !records.has(id)) onError(); });
        }
    });

    function sessionFor(id) {
        const active = session => session?.expiresAt * 1000 > Date.now();
        const player = sessions.get(id);
        if (active(player)) return player;
        if (active(gmSession)) return gmSession;
        return null;
    }

    async function unlock(id, password, asGM) {
        const response = await fetch(`${url}/functions/v1/character-unlock`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: asGM ? "gm" : id, password }),
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        });
        if (!response.ok && response.status !== 401 && response.status !== 429) {
            throw new Error("Could not unlock character");
        }
        const result = await response.json();
        if (response.ok && result.token) {
            if (result.gm) gmSession = result;
            else sessions.set(id, result);
        }
        return result;
    }

    const editableFields = [
        "base_current_hp", "skill_points", "unlocked_skills", "inventory", "active_form_id", "form_current_hp_bonus"
    ];
    const comparable = value => value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(key => [key, comparable(value[key])]))
        : value;
    const same = (left, right) => JSON.stringify(comparable(left)) === JSON.stringify(comparable(right));

    function change(id, values, original = records.get(id)) {
        const base = drafts.get(id)?.base ?? original;
        if (!base) return;
        const row = { ...(drafts.get(id)?.row ?? base), ...values };
        if (editableFields.every(key => same(row[key] ?? null, base[key] ?? null))) drafts.delete(id);
        else drafts.set(id, { base, row });
    }

    function rebase(id, latest) {
        const draft = drafts.get(id);
        if (!draft || records.get(id) !== latest) return false;
        const { base, row } = draft;
        const inventory = { ...latest.inventory };
        for (const currency of currencyIds) {
            if (row.inventory[currency] !== base.inventory[currency]) inventory[currency] = row.inventory[currency];
        }
        const unlocks = { ...latest.unlocked_skills };
        let points = latest.skill_points;
        for (const skill of Object.keys(base.unlocked_skills)) {
            if (Object.hasOwn(row.unlocked_skills, skill) || !Object.hasOwn(unlocks, skill)) continue;
            points += unlocks[skill];
            delete unlocks[skill];
        }
        for (const [skill, cost] of Object.entries(row.unlocked_skills)) {
            if (Object.hasOwn(base.unlocked_skills, skill) || Object.hasOwn(unlocks, skill)) continue;
            unlocks[skill] = cost;
            points -= cost;
        }
        if (points < 0 || points > 2147483647) return false;
        const applyDraftForm = row.active_form_id !== base.active_form_id ||
            (row.form_current_hp_bonus !== base.form_current_hp_bonus && latest.active_form_id === base.active_form_id);
        // A Mana Overflow activation roll only applies to the revision it was rolled for.
        const requiresNewRoll = row.active_form_id === "mana-overflow" && latest.active_form_id !== "mana-overflow";
        const form = applyDraftForm && !requiresNewRoll ? row : latest;
        const formUnlocked = form.active_form_id !== "mana-overflow" || Object.hasOwn(unlocks, "2-3");
        drafts.delete(id);
        change(id, {
            base_current_hp: row.base_current_hp === base.base_current_hp ? latest.base_current_hp : row.base_current_hp,
            skill_points: points, unlocked_skills: unlocks, inventory,
            active_form_id: formUnlocked ? form.active_form_id : null,
            form_current_hp_bonus: formUnlocked ? form.form_current_hp_bonus : null
        }, latest);
        return true;
    }

    async function save(id) {
        const draft = drafts.get(id);
        if (!draft) return;
        const session = sessionFor(id);
        if (!session) throw Object.assign(new Error("Editing session expired"), { status: 401 });
        const row = draft.row;
        const currency = Object.fromEntries(currencyIds
            .filter(id => Object.hasOwn(row.inventory, id))
            .map(id => [id, row.inventory[id]]));
        let saved;
        try {
            saved = await request("/rpc/astrochrome_save_with_form", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    p_id: id, p_revision: draft.base.revision, p_hp: row.base_current_hp,
                    p_unlocked: Object.keys(row.unlocked_skills),
                    p_currency: currency,
                    p_form_id: row.active_form_id ?? null,
                    p_form_hp_bonus: row.form_current_hp_bonus ?? null
                })
            }, session.token);
        } catch (error) {
            if (error.status === 409) await refresh(id).catch(() => {});
            if (error.status === 401 || error.status === 403) {
                if (sessions.get(id) === session) sessions.delete(id);
                if (gmSession === session) gmSession = null;
            }
            throw error;
        }
        drafts.delete(id);
        receive(saved);
    }

    async function rollManaOverflow(revision) {
        const session = sessionFor("specter");
        if (!session) throw new Error("Editing session expired");
        try {
            return await request("/rpc/astrochrome_roll_mana_overflow", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ p_revision: revision })
            }, session.token);
        } catch (error) {
            if (error.status === 409) await refresh("specter").catch(() => {});
            throw error;
        }
    }

    window.characterData = {
        configured, records, drafts, observe, refresh, sessionFor, unlock, change, rebase, save, rollManaOverflow
    };
})();
