const campaignSections = window.campaignSections || [];
const campaignTools = window.campaignTools || [];
const campaignCurrencies = window.campaignCurrencies || [];
const roster = window.characterRoster || [];
const characterDetails = window.characterDetails || {};
const skillTreeSelections = new Map();
const skillTreePathSelections = new Map();
const characterPortraitIndexes = new Map();
const characterData = window.characterData;
const skillTreeStorageKey = "astrochrome.skillTrees.v1";
const skillTreeAttemptLimit = 3;
const startingSkillPoints = 10;
const skillTreeCosts = [3, 5, 6, 6, 8];
const skillTreeAttempts = new Map();
const sheetEditingBases = new Map();
const sheetSaveStates = new Map();
let formRollPending = false;
let manaOverflowMessage = "";
let skillTreeLockoutTimer;
let sheetSessionTimer;

function getSkillTreeCost(tier) {
    return skillTreeCosts[tier - 1] || 0;
}

function readSkillTreeData() {
    try {
        return JSON.parse(localStorage.getItem(skillTreeStorageKey) || "{}");
    } catch {
        return {};
    }
}

function getCharacterTreeData(character) {
    const row = getVisibleSheetRow(character.id);
    if (row) {
        return { entry: {
            points: row.skill_points, unlocked: Object.keys(row.unlocked_skills),
            unlockCosts: { ...row.unlocked_skills }, currentHP: row.base_current_hp, maxHP: row.base_max_hp
        } };
    }

    const data = readSkillTreeData();
    const saved = data[character.id] || (character.id === "zepakui" && data.fenix) || {};
    const resetApollo = character.id === "apollo" && !saved.apolloTreeResetV3;
    const resetZepakui = character.id === "zepakui" && !saved.zepakuiFiveSPApplied;
    return { entry: {
        points: resetZepakui ? 5 : !resetApollo && Number.isFinite(saved.points) ? Math.max(0, saved.points) : startingSkillPoints,
        unlocked: !resetApollo && Array.isArray(saved.unlocked) ? saved.unlocked : [],
        unlockCosts: (!resetApollo && saved.unlockCosts) || {},
        currentHP: Number.isFinite(saved.currentHP) ? saved.currentHP : null
    } };
}

function getVisibleSheetRow(id) {
    return characterData.drafts.get(id)?.row
        ?? (characterData.sessionFor(id) && sheetEditingBases.get(id))
        ?? characterData.records.get(id);
}

function getSkillTreeAttempts(id) {
    const attempt = skillTreeAttempts.get(id) || {};
    return { failed: attempt.failed || 0, lockedUntil: attempt.lockedUntil > Date.now() ? attempt.lockedUntil : 0 };
}

function canEditSkillTree(character) {
    return Boolean(characterData.records.has(character.id) && characterData.sessionFor(character.id)
        && sheetSaveStates.get(character.id) !== "Saving...");
}

function showSkillTreeLockout(status, lockedUntil) {
    const remaining = Math.max(1, lockedUntil - Date.now());
    const [unit, unitMs] = remaining > 3600000
        ? ["hour", 3600000]
        : remaining > 60000 ? ["minute", 60000] : ["second", 1000];
    const amount = Math.ceil(remaining / unitMs);
    const message = `Locked out for the next ${amount} ${unit}${amount === 1 ? "" : "s"}.`;
    if (status.textContent !== message) status.textContent = message;
    return remaining - (amount - 1) * unitMs;
}

function updateSkillTreeLockoutCountdown(character, status, lockedUntil) {
    const delay = showSkillTreeLockout(status, lockedUntil);
    skillTreeLockoutTimer = setTimeout(() => {
        const { lockedUntil: remainingLock } = getSkillTreeAttempts(character.id);
        if (remainingLock) updateSkillTreeLockoutCountdown(character, status, remainingLock);
        else renderSkillTree(character);
    }, delay);
}

const appState = {
    activeCampaignView: "home",
    selectedCharacterId: "apollo",
    selectedToolId: "dice-roller"
};


// Preserve navigation across reloads in this browser tab.
const navigationStorageKey = "astrochrome.navigation.v1";

function saveNavigation() {
    try {
        sessionStorage.setItem(navigationStorageKey, JSON.stringify(appState));
    } catch {
        // Navigation still works when browser storage is unavailable.
    }
}

function restoreNavigation() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(navigationStorageKey) || "{}");
        const savedView = saved.activeCampaignView;
        const viewId = ["duo-attacks", "team-attacks"].includes(savedView) ? "combined-attacks" : savedView;
        if (campaignSections.some(section => section.id === viewId)) {
            appState.activeCampaignView = viewId;
        }
        const selectedCharacterId = saved.selectedCharacterId === "fenix"
            ? "zepakui"
            : saved.selectedCharacterId;
        if (roster.some(character => character.id === selectedCharacterId)) {
            appState.selectedCharacterId = selectedCharacterId;
        }
        if (campaignTools.some(tool => tool.id === saved.selectedToolId)) {
            appState.selectedToolId = saved.selectedToolId;
        }
    } catch {
        // Use the default navigation state if storage is unavailable or invalid.
    }
}


function getCampaignSection(viewId) {
    return campaignSections.find((section) => {
        return section.id === viewId;
    }) || campaignSections[0];
}


function getSelectedCharacter() {
    return roster.find((character) => {
        return character.id === appState.selectedCharacterId;
    }) || roster[0];
}


function setCharacterAccent(character) {
    document.documentElement.style.setProperty(
        "--character-accent",
        character.accent
    );

    const sheet = document.querySelector(".character-sheet");
    const skillTree = document.getElementById("skill-tree");
    sheet.querySelector(".life-force-card")?.classList.toggle("fabian-life-force", character.id === "fabian");
    sheet.querySelector(".level-card")?.classList.toggle("fabian-level-card", character.id === "fabian");
    sheet.querySelector(".logo-card")?.classList.toggle("fabian-logo-card", character.id === "fabian");
    if (character.id === "zepakui") {
        sheet.style.setProperty("--sheet-accent-text", character.accent);
        sheet.style.setProperty("--sheet-accent-border", character.accent);
        skillTree.style.setProperty("--sheet-accent-text", "white");
    } else {
        sheet.style.removeProperty("--sheet-accent-text");
        sheet.style.removeProperty("--sheet-accent-border");
        skillTree.style.removeProperty("--sheet-accent-text");
    }
}


function renderHeaderForCampaign(section) {
    const eyebrowElement = document.querySelector(".character-title .eyebrow");
    const nameElement = document.querySelector(".character-title h1");
    const subtitleElement = document.querySelector(".character-subtitle");

    if (eyebrowElement) {
        eyebrowElement.textContent = section.eyebrow;
    }

    if (nameElement) {
        nameElement.textContent = section.title;
    }

    if (subtitleElement) {
        subtitleElement.textContent = section.subtitle;
        subtitleElement.hidden = false;
    }
}


function renderHeaderForCharacter(character, profile) {
    const eyebrowElement = document.querySelector(".character-title .eyebrow");
    const nameElement = document.querySelector(".character-title h1");
    const subtitleElement = document.querySelector(".character-subtitle");

    if (eyebrowElement) {
        eyebrowElement.textContent = `Player: ${character.headerPlayerName || character.player}`;
    }

    if (nameElement) {
        nameElement.textContent = character.name;
    }

    if (subtitleElement) {
        const { race, characterClass, alignment } = profile;
        const level = profile.level ?? character.level;
        const description = [race, characterClass, level == null ? null : `Level ${level}`, alignment];
        subtitleElement.textContent = description.filter(Boolean).join(" • ");
        subtitleElement.hidden = !subtitleElement.textContent;
    }
}


function renderCampaignNavigation() {
    const nav = document.querySelector(".campaign-nav");

    if (!nav) {
        return;
    }

    nav.innerHTML = "";

    campaignSections.filter(section => !section.parentId).forEach((section) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "campaign-nav-button";
        button.dataset.campaignView = section.id;
        button.setAttribute("aria-pressed", "false");
        button.disabled = section.unavailable === true;
        button.textContent = button.disabled ? `${section.label} (Unavailable)` : section.label;

        button.addEventListener("click", () => {
            selectCampaignView(section.id);
        });

        nav.appendChild(button);
    });
}


function renderCampaignBackButtons() {
    document.querySelectorAll(".campaign-view, .character-sheet").forEach((view) => {
        const viewId = view.dataset.campaignView;
        if (viewId === "home") return;

        const section = getCampaignSection(viewId);
        const parent = getCampaignSection(section.parentId ?? "home");
        const parentView = document.querySelector(`.campaign-view[data-campaign-view="${parent.id}"]`);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "campaign-nav-button campaign-back-button";
        button.textContent = `Back to ${parent.label ?? parent.title}`;

        button.addEventListener("click", () => {
            selectCampaignView(parent.id);

            const opener = parentView.querySelector(`[data-view-target="${viewId}"]`);
            const heading = parentView.querySelector(".section-heading h2");
            if (opener) {
                opener.focus();
            } else if (heading) {
                heading.tabIndex = -1;
                heading.focus();
            }
        });

        view.appendChild(button);
    });
}


function updateCampaignNavigation() {
    const buttons = document.querySelectorAll(".campaign-nav .campaign-nav-button");
    let activeSection = getCampaignSection(appState.activeCampaignView);
    while (activeSection.parentId) {
        activeSection = getCampaignSection(activeSection.parentId);
    }

    buttons.forEach((button) => {
        const isActive = button.dataset.campaignView === activeSection.id;

        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}


function renderCharacterSelector() {
    const selector = document.querySelector(".character-selector");

    if (!selector) {
        return;
    }

    selector.innerHTML = "";

    roster.forEach((character) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "character-selector-button";
        button.dataset.character = character.id;
        button.style.setProperty("--selector-accent", character.accent);
        button.setAttribute("aria-pressed", "false");

        button.innerHTML = `
            <span class="selector-name">${character.name}</span>
            <span class="selector-player">${character.headerPlayerName || character.player}</span>
        `;

        button.addEventListener("click", () => {
            selectCharacter(character.id);
        });

        selector.appendChild(button);
    });
}


function renderCampaignTools() {
    const toolGrid = document.querySelector(".tool-grid");

    if (!toolGrid) {
        return;
    }

    toolGrid.innerHTML = "";

    campaignTools.forEach((tool) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "tool-card card";
        button.dataset.tool = tool.id;
        button.setAttribute("aria-pressed", "false");
        button.textContent = tool.label;

        button.addEventListener("click", () => {
            selectCampaignTool(tool.id);
        });

        toolGrid.appendChild(button);
    });

    renderCampaignToolDetail();
}


function getSelectedTool() {
    return campaignTools.find((tool) => {
        return tool.id === appState.selectedToolId;
    }) || campaignTools[0];
}


function renderCampaignToolDetail() {
    const tool = getSelectedTool();
    const titleElement = document.querySelector(".tool-detail-title");
    const descriptionElement =
        document.querySelector(".tool-detail-description");
    const buttons = document.querySelectorAll(".tool-card");

    if (!tool) {
        return;
    }

    buttons.forEach((button) => {
        const isActive = button.dataset.tool === tool.id;

        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    if (titleElement) {
        titleElement.textContent = tool.label;
    }

    if (descriptionElement) {
        descriptionElement.textContent = tool.placeholder ?? "";
        descriptionElement.hidden = !tool.placeholder;
    }

    document.querySelectorAll("[data-tool-panel]").forEach(panel => {
        panel.hidden = panel.dataset.toolPanel !== tool.id;
    });
}


function selectCampaignTool(toolId) {
    appState.selectedToolId = toolId;
    saveNavigation();
    renderCampaignToolDetail();
}


function setupCurrencyConverter() {
    const panel = document.querySelector(".currency-converter-panel");
    const amount = panel.querySelector("#currencyAmount");
    const from = panel.querySelector("#currencyFrom");
    const to = panel.querySelector("#currencyTo");
    const result = panel.querySelector("output");
    const numberFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 12 });

    for (const currency of campaignCurrencies) {
        const label = `${currency.name} (${currency.origin})`;
        from.add(new Option(label, currency.name));
        to.add(new Option(label, currency.name));
    }
    from.value = "Neura";
    to.value = "Omnix";

    function updateConversion() {
        const value = amount.valueAsNumber;
        if (!Number.isFinite(value) || value < 0) {
            result.value = "Enter an amount of zero or more.";
            return;
        }

        const source = campaignCurrencies[from.selectedIndex];
        const target = campaignCurrencies[to.selectedIndex];
        const converted = value * (source.omnixThousandths / target.omnixThousandths);
        if (!Number.isFinite(converted) || (value > 0 && converted === 0)) {
            result.value = "This conversion is outside the supported range.";
            return;
        }

        result.value = `${numberFormat.format(value)} ${source.name} = ${numberFormat.format(converted)} ${target.name}`;
    }

    panel.addEventListener("input", updateConversion);
    updateConversion();
}


function getDiceColorValue() {
    const diceColor = document.getElementById("diceColor");
    const customDiceColor = document.getElementById("customDiceColor");
    const colorValue = diceColor ? diceColor.value : "white";
    const customColor = customDiceColor ? customDiceColor.value : "#8bb8ff";
    const diceColors = {
        red: "#ff7b7b",
        orange: "#ffb366",
        yellow: "#ffe680",
        green: "#9cffb2",
        blue: "#8bb8ff",
        purple: "#d5a3ff",
        white: "#ffffff",
        custom: customColor
    };

    return diceColors[colorValue] || diceColors.white;
}


function setRollResultColor(color) {
    document.documentElement.style.setProperty(
        "--roll-result-color",
        color
    );
}


function getRollMode() {
    const selectedModeInput =
        document.querySelector('input[name="rollMode"]:checked');

    return selectedModeInput ? selectedModeInput.value : "normal";
}


function clearDcOutcome() {
    const dcOutcome = document.getElementById("dcOutcome");

    if (!dcOutcome) {
        return;
    }

    dcOutcome.textContent = "";
    dcOutcome.classList.remove("show", "success", "failure", "impossible");
}


function showDcOutcome(result) {
    const dcOutcome = document.getElementById("dcOutcome");

    if (!dcOutcome) {
        return;
    }

    dcOutcome.textContent = result.label;
    dcOutcome.classList.remove("show", "success", "failure", "impossible");
    void dcOutcome.offsetWidth;
    dcOutcome.classList.add("show", result.className);
}


function rollSingleDie(numberOfSides) {
    return Math.floor(Math.random() * numberOfSides) + 1;
}


function rollDice() {
    const inputField = document.getElementById("diceInput");
    const resultArea = document.getElementById("resultArea");
    const dcInput = document.getElementById("dcTarget");

    if (!inputField || !resultArea || !dcInput) {
        return;
    }

    const input = inputField.value.replace(/\s+/g, "");
    const parsed = input.match(/^(\d+)d(\d+)([+-]\d+)?$/i);

    if (!parsed) {
        resultArea.value =
            "Invalid input. Use a dice expression like 2d6+3 or 1d20-1.";
        clearDcOutcome();
        return;
    }

    const numberOfDice = parseInt(parsed[1], 10);
    const numberOfSides = parseInt(parsed[2], 10);
    const modifier = parsed[3] ? parseInt(parsed[3], 10) : 0;

    if (
        Number.isNaN(numberOfDice) ||
        Number.isNaN(numberOfSides) ||
        Number.isNaN(modifier) ||
        numberOfDice <= 0 ||
        numberOfSides <= 0
    ) {
        resultArea.value =
            "Invalid numbers. Dice count and side count must be positive.";
        clearDcOutcome();
        return;
    }

    const rollMode = getRollMode();
    const modifierText = modifier >= 0 ? `+${modifier}` : `${modifier}`;
    const modeLabel = rollMode === "normal" ? "" : ` (${rollMode})`;
    let result =
        `Rolling ${numberOfDice}d${numberOfSides}` +
        `${modifier !== 0 ? modifierText : ""}${modeLabel}...\n\n`;
    let total = 0;

    for (let i = 1; i <= numberOfDice; i++) {
        if (rollMode === "normal") {
            const roll = rollSingleDie(numberOfSides);
            result += `Die ${i}: ${roll}\n`;
            total += roll;
        } else {
            const rollA = rollSingleDie(numberOfSides);
            const rollB = rollSingleDie(numberOfSides);
            const kept =
                rollMode === "advantage"
                    ? Math.max(rollA, rollB)
                    : Math.min(rollA, rollB);

            result += `Die ${i}: ${rollA} / ${rollB} -> ${kept}\n`;
            total += kept;
        }
    }

    total += modifier;
    result += `\nModifier: ${modifier}\n`;
    result += `Total: ${total}\n`;

    const dcRaw = dcInput.value.trim();

    if (dcRaw) {
        const dcValue = parseInt(dcRaw, 10);

        if (Number.isNaN(dcValue) || dcValue < 0) {
            resultArea.value = "Invalid number to pass. Use 0 or higher.";
            clearDcOutcome();
            return;
        }

        const maxPossibleTotal = (numberOfDice * numberOfSides) + modifier;
        const impossible = dcValue > maxPossibleTotal;
        const passed = total >= dcValue;
        const outcome = impossible
            ? {
                label: "IMPOSSIBLE",
                className: "impossible"
            }
            : {
                label: passed ? "SUCCESS" : "FAILURE",
                className: passed ? "success" : "failure"
            };

        result += `Number To Pass: ${dcValue}`;
        result += ` (${outcome.label})\n`;
        showDcOutcome(outcome);
    } else {
        clearDcOutcome();
    }

    result += `Highest Possible Roll: ${(numberOfDice * numberOfSides) + modifier}`;
    resultArea.value = result;
    setRollResultColor(getDiceColorValue());
}


function setupDiceRoller() {
    const rollButton = document.getElementById("rollBtn");
    const diceInput = document.getElementById("diceInput");
    const diceColor = document.getElementById("diceColor");
    const customDiceColor = document.getElementById("customDiceColor");
    const customColorWrap = document.getElementById("customColorWrap");

    if (rollButton) {
        rollButton.addEventListener("click", rollDice);
    }

    if (diceInput) {
        diceInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                rollDice();
            }
        });
    }

    document.querySelectorAll("[data-dice]").forEach((button) => {
        button.addEventListener("click", () => {
            if (!diceInput) {
                return;
            }

            diceInput.value = button.dataset.dice;
            diceInput.focus();
        });
    });

    if (diceColor) {
        diceColor.addEventListener("change", () => {
            if (customColorWrap) {
                customColorWrap.classList.toggle(
                    "show",
                    diceColor.value === "custom"
                );
            }

            setRollResultColor(getDiceColorValue());
        });
    }

    if (customDiceColor) {
        customDiceColor.addEventListener("input", () => {
            if (diceColor && diceColor.value === "custom") {
                setRollResultColor(getDiceColorValue());
            }
        });
    }

    setRollResultColor(getDiceColorValue());
}


function updateCharacterSelector(character) {
    const buttons = document.querySelectorAll(".character-selector-button");

    buttons.forEach((button) => {
        const isActive = button.dataset.character === character.id;

        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}


function setCampaignViewsVisible() {
    const views = document.querySelectorAll(".campaign-view");

    views.forEach((view) => {
        view.hidden =
            view.dataset.campaignView !== appState.activeCampaignView;
    });
}


function setCharacterAreaVisible(isVisible) {
    const characterSelectorSection =
        document.querySelector(".character-selector-section");

    if (characterSelectorSection) {
        characterSelectorSection.hidden = !isVisible;
    }

    document.querySelector(".character-sheet").hidden = !isVisible;
    if (!isVisible) {
        clearTimeout(skillTreeLockoutTimer);
        window.characterOST.close();
    }
}


function getCharacterPortraits(details) {
    if (Array.isArray(details.portraits) && details.portraits.length) {
        return details.portraits;
    }
    return details.portrait ? [{ src: details.portrait }] : [];
}


function renderCharacterPortrait(character, details) {
    const portraits = getCharacterPortraits(details);
    const savedIndex = characterPortraitIndexes.get(character.id) || 0;
    const index = portraits.length ? savedIndex % portraits.length : 0;
    const image = document.querySelector('[data-character-image="portrait"]');
    const hasPortrait = portraits.length > 0;
    const portraitPlaceholder = document.querySelector(".portrait-placeholder");
    const caption = document.querySelector("[data-portrait-caption]");

    image.hidden = !hasPortrait;
    caption.hidden = !hasPortrait;
    if (hasPortrait) {
        const portrait = portraits[index];
        image.src = portrait.src;
        caption.textContent = portrait.label ?? "General Appearance";
        image.alt = portraits.length > 1
            ? `${character.name} portrait ${index + 1} of ${portraits.length}`
            : `${character.name} portrait`;
    } else {
        image.removeAttribute("src");
        image.alt = "";
        caption.textContent = "";
    }

    portraitPlaceholder.classList.toggle("has-carousel", portraits.length > 1);
    document.querySelector("[data-portrait-placeholder]").hidden = hasPortrait;
    document.querySelectorAll("[data-portrait-prev], [data-portrait-next]").forEach(button => {
        button.hidden = portraits.length < 2;
    });
}


function setupPortraitCarousel() {
    const changePortrait = direction => {
        const character = getSelectedCharacter();
        const details = characterDetails[character.id] || {};
        const portraits = getCharacterPortraits(details);
        if (portraits.length < 2) return;

        const current = characterPortraitIndexes.get(character.id) || 0;
        characterPortraitIndexes.set(character.id, (current + direction + portraits.length) % portraits.length);
        renderCharacterPortrait(character, details);
    };

    document.querySelector("[data-portrait-prev]").addEventListener("click", () => changePortrait(-1));
    document.querySelector("[data-portrait-next]").addEventListener("click", () => changePortrait(1));
}


function setupCharacterImageLightbox() {
    const dialog = document.querySelector(".logo-lightbox");
    const content = dialog.querySelector(".logo-lightbox-content");

    document.querySelector(".character-layout").addEventListener("click", event => {
        const portrait = event.target.closest("[data-portrait-zoom]")?.querySelector("img");
        const image = portrait || event.target.closest(".character-logo");
        if (!image || image.hidden || dialog.open) return;

        const enlargedImage = image.cloneNode(true);
        enlargedImage.removeAttribute("data-character-image");
        enlargedImage.classList.remove("character-logo");
        enlargedImage.classList.add("logo-lightbox-art");
        dialog.setAttribute("aria-label", portrait ? "Expanded character portrait" : "Expanded character logo");
        content.replaceChildren(enlargedImage);
        dialog.showModal();
    });

    dialog.querySelector(".logo-lightbox-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
        if (!dialog.open) content.replaceChildren();
    });
}


function mixAccentWithWhite(hexColor, accentPercent) {
    const hex = hexColor.replace("#", "").slice(0, 6);
    const channels = [0, 2, 4].map(start => parseInt(hex.slice(start, start + 2), 16));
    const mixed = channels.map(channel => Math.round(255 + (channel - 255) * accentPercent / 100));
    return `#${mixed.map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
}


function addBaseDamageDice(damage, dice) {
    if (!dice || typeof damage !== "string") return damage;
    return damage.replace(/^(\d+)d6\b/i, (_, count) => `${Number(count) + dice}d6`);
}

function getCharacterCombatStats(character, entry) {
    const details = characterDetails[character.id] || {};
    const stats = { ...details.stats, baseDamage: details.stats?.baseDamage ?? character.baseDamage };
    stats.maxHP = entry.maxHP ?? stats.maxHP;
    const paths = details.skillTreePaths || [];
    const bonuses = {};
    const statCNs = {};
    const cnReductions = {};
    const hate = details.souls?.hate;
    let hateCN = hate?.cn;
    let hateThreshold = hate?.threshold;

    for (const key of new Set(entry.unlocked)) {
        if (typeof key !== "string") continue;
        const [path, tier] = key.split("-").map(Number);
        const unlock = paths[path - 1]?.unlocks?.[tier - 1];
        for (const [stat, bonus] of Object.entries(unlock?.statBoosts || {})) {
            bonuses[stat] = (bonuses[stat] ?? 0) + bonus;
        }
        for (const [stat, cn] of Object.entries(unlock?.statCNs || {})) {
            statCNs[stat] = Math.min(statCNs[stat] ?? Infinity, cn);
        }
        for (const [stat, reduction] of Object.entries(unlock?.cnReductions || {})) {
            cnReductions[stat] = (cnReductions[stat] ?? 0) + reduction;
        }
        if (unlock?.hateCN != null) hateCN = Math.min(hateCN ?? Infinity, unlock.hateCN);
        if (unlock?.hateThreshold != null) hateThreshold = Math.min(hateThreshold ?? Infinity, unlock.hateThreshold);
    }

    const { currentHP: hpBonus = 0, maxHP: maxHPBonus = 0, baseDamageD6 = 0, ...coreBonuses } = bonuses;
    for (const [key, stat] of Object.entries(stats)) {
        const name = stat?.name?.toLowerCase() ?? key;
        const bonus = coreBonuses[name];
        const cn = statCNs[name];
        const reduction = cnReductions[name];
        if (bonus === undefined && cn === undefined && reduction === undefined) continue;
        const reducedCN = Number.isFinite(stat.cn) ? stat.cn - (reduction ?? 0) : stat.cn;
        stats[key] = {
            ...stat,
            value: Number.isFinite(stat.value) ? stat.value + (bonus ?? 0) : stat.value,
            cn: cn === undefined ? reducedCN : Math.min(reducedCN ?? Infinity, cn)
        };
    }
    stats.baseDamage = addBaseDamageDice(stats.baseDamage, baseDamageD6);

    // Save HP before current-HP bonuses so those bonuses can be reapplied after reload.
    const currentHP = entry.currentHP ?? stats.currentHP;
    if (Number.isFinite(stats.maxHP)) stats.maxHP += maxHPBonus;
    if (Number.isFinite(currentHP)) {
        stats.currentHP = Math.max(0, Math.min(currentHP + hpBonus, stats.maxHP ?? Infinity));
    }

    const souls = hate ? { ...details.souls, hate: { ...hate, cn: hateCN, threshold: hateThreshold } } : details.souls;
    return { stats, hpBonus, souls };
}


function renderCharacterOverview(character, details, isApollo) {
    const fields = {
        ...details.profile,
        name: character.name,
        profileName: details.profile?.fullName ?? character.name,
        player: character.player,
        level: details.profile?.level ?? character.level,
        lifeForce: details.stats?.lifeForce
    };

    document.querySelectorAll("[data-character-field]").forEach(field => {
        field.textContent = fields[field.dataset.characterField] ?? "—";
    });

    document.querySelectorAll("[data-character-image]").forEach(image => {
        const kind = image.dataset.characterImage;
        if (kind === "portrait") return;
        const source = details[kind];
        image.hidden = !source;
        if (source) {
            image.src = source;
            image.alt = `${character.name} character ${kind}`;
        } else {
            image.removeAttribute("src");
            image.alt = "";
        }
    });

    renderCharacterPortrait(character, details);
    const showApolloLogo = isApollo && !details.logo;
    document.querySelector("[data-apollo-logo]").toggleAttribute("hidden", !showApolloLogo);
    document.querySelector("[data-logo-placeholder]").hidden = showApolloLogo || Boolean(details.logo);

    const temporaryLink = document.querySelector(".temporary-character-link");
    const link = character.temporaryLink;
    temporaryLink.hidden = !link;
    temporaryLink.textContent = link?.label ?? "";
    if (link) {
        temporaryLink.href = link.url;
    } else {
        temporaryLink.removeAttribute("href");
    }
}


function renderHP(stats, character) {
    const currentHPElement = document.querySelector(".hp-current");
    const maxHPElement = document.querySelector(".hp-max");
    const hpBarFill = document.querySelector(".hp-bar-fill");

    const { currentHP, maxHP } = stats;
    const canEditHP = Boolean(character && canEditSkillTree(character));
    currentHPElement.contentEditable = String(canEditHP);
    if (canEditHP) {
        currentHPElement.setAttribute("role", "textbox");
        currentHPElement.setAttribute("aria-label", "Current HP, editable");
        currentHPElement.setAttribute("title", "Edit current HP directly");
    } else {
        currentHPElement.removeAttribute("role");
        currentHPElement.removeAttribute("aria-label");
        currentHPElement.removeAttribute("title");
    }
    const hpPercent = currentHP != null && maxHP > 0 ? (currentHP / maxHP) * 100 : 0;

    if (currentHPElement) {
        currentHPElement.textContent = currentHP ?? "—";
    }

    if (maxHPElement) {
        maxHPElement.textContent = maxHP ?? "—";
    }

    if (hpBarFill) {
        hpBarFill.style.width = `${hpPercent}%`;
    }
}


function setupCoreStats() {
    const template = document.getElementById("additional-stat-card");
    for (let number = 5; number <= 12; number++) {
        const card = template.content.firstElementChild.cloneNode(true);
        card.dataset.coreStat = `stat${number}`;
        card.dataset.statNumber = number;
        template.before(card);
    }
}


function renderCoreStats(stats, isApollo) {
    document.querySelectorAll("[data-core-stat]").forEach(card => {
        const stat = stats[card.dataset.coreStat];
        const name = card.querySelector("[data-stat-name]");
        if (name) {
            card.hidden = isApollo || !stat;
            name.textContent = stat?.name ?? `Stat ${card.dataset.statNumber}`;
        }

        const pending = isApollo ? "—" : "TBD";
        card.querySelector("strong").textContent = stat?.value ?? pending;
        card.querySelector("[data-stat-cn]").textContent = `CN: ${stat?.cn ?? pending}`;
    });
}

function renderCharacterStats(character, entry = getCharacterTreeData(character).entry) {
    const { stats, souls: baseSouls } = getCharacterCombatStats(character, entry);
    const form = getActiveForm(character);
    const souls = { ...baseSouls };
    for (const [stat, cn] of Object.entries(form?.cnOverrides ?? {})) {
        if (souls[stat]) souls[stat] = { ...souls[stat], cn };
        const key = Object.keys(stats).find(key => (stats[key]?.name?.toLowerCase() ?? key) === stat);
        if (key) stats[key] = { ...stats[key], cn };
    }
    document.querySelector("[data-base-damage]").textContent = addBaseDamageDice(stats.baseDamage, form?.baseDamageD6) ?? "—";
    document.querySelector('[data-character-field="height"]').textContent = form?.height ?? characterDetails[character.id]?.profile?.height ?? "—";
    const bonusActions = document.querySelector("[data-form-bonus-actions]");
    bonusActions.hidden = !form?.bonusActions;
    bonusActions.textContent = form?.bonusActions ? `+${form.bonusActions} bonus action` : "";
    const d20Bonus = document.querySelector("[data-form-d20-bonus]");
    d20Bonus.hidden = !form?.d20Bonus;
    d20Bonus.textContent = form?.d20Bonus ? `+${form.d20Bonus} on all d20 rolls while transformed` : "";
    renderHP(form ? {
        currentHP: Number.isFinite(stats.currentHP) ? stats.currentHP + form.currentHealthBonus : stats.currentHP,
        maxHP: Number.isFinite(stats.maxHP) ? stats.maxHP + form.healthBonus : stats.maxHP
    } : stats, character);
    renderCoreStats(stats, character.id === "apollo");
    renderSouls(souls);
}


function renderInventory({ weapons = [], others = [], omnix = 250, credits = 0, weaponArt, ...extraBalances } = {}) {
    for (const [kind, entries, emptyText] of [
        ["weapons", weapons, "No weapons recorded."],
        ["others", others, "No other items recorded."]
    ]) {
        const list = document.querySelector(`[data-inventory-list="${kind}"]`);
        list.hidden = kind === "weapons" && Boolean(weaponArt) && !entries.length;
        const displayedEntries = list.hidden ? [] : entries.length ? entries : [emptyText];
        list.replaceChildren(...displayedEntries.map(text => {
            const item = document.createElement("li");
            item.textContent = text;
            return item;
        }));
    }
    const balances = [];
    if (omnix !== null) balances.push(`${omnix} Omnix`);
    if (credits > 0) balances.push(`${credits} ${credits === 1 ? "Credit" : "Credits"}`);
    for (const { id, name } of campaignCurrencies) {
        if (Number.isFinite(extraBalances[id])) balances.push(`${extraBalances[id]} ${name}`);
    }
    document.querySelector("[data-inventory-currency]").textContent = balances.join(", ") || "No currency recorded.";

    const figure = document.querySelector("[data-inventory-art]");
    const image = figure.querySelector("img");
    figure.hidden = !weaponArt;
    figure.querySelector("figcaption").textContent = weaponArt?.title ?? "";
    image.alt = weaponArt?.alt ?? "";
    if (weaponArt) image.src = weaponArt.src;
    else image.removeAttribute("src");
}


function renderCharacterContent(details) {
    document.querySelectorAll("[data-character-cards]").forEach(container => {
        const kind = container.dataset.characterCards;
        const entries = details[kind] || [];
        container.replaceChildren();

        if (!entries.length) {
            const empty = document.createElement("p");
            empty.className = "card sheet-empty";
            empty.textContent = `No ${kind} recorded.`;
            container.append(empty);
        }

        entries.forEach((entry, index) => {
            const { id, name, description } = entry;
            const card = document.createElement("article");
            card.className = "card";
            if (kind === "forms") {
                card.classList.add("form-card");
                const number = document.createElement("p");
                number.className = "form-number";
                number.textContent = `Form ${index + 1}`;
                card.append(number);
            }
            const title = document.createElement("h3");
            title.textContent = name;
            card.append(title);
            if (description || kind === "skills" || kind === "abilities") {
                const body = document.createElement("p");
                body.textContent = description || "Description not provided.";
                card.append(body);
            }
            if (kind === "forms" && id) {
                const effects = [];
                for (const [stat, cn] of Object.entries(entry.cnOverrides ?? {})) {
                    effects.push(`${stat[0].toUpperCase()}${stat.slice(1)} CN: ${cn}`);
                }
                if (entry.baseDamageD6) effects.push(`+${entry.baseDamageD6}d6 Base DMG`);
                if (entry.healthBonus) effects.push(`+${entry.healthBonus} HP`);
                if (entry.height) effects.push(`Height: ${entry.height}`);
                if (entry.bonusActions) effects.push(`+${entry.bonusActions} bonus action`);
                if (entry.d20Bonus) effects.push(`+${entry.d20Bonus} on all d20 rolls`);
                if (effects.length) {
                    const summary = document.createElement("p");
                    summary.textContent = effects.join(" · ");
                    card.append(summary);
                }
                const button = document.createElement("button");
                button.type = "button";
                button.dataset.formId = id;
                button.textContent = "Transform";
                button.disabled = true;
                card.append(button);
                if (entry.concentrationCN) {
                    const requirement = document.createElement("p");
                    requirement.textContent = `Activation requires a raw d20 roll above Concentration CN ${entry.concentrationCN}. Roll bonuses do not apply.`;
                    const status = document.createElement("p");
                    status.dataset.formRollStatus = "";
                    status.setAttribute("role", "status");
                    card.append(requirement, status);
                }
            }
            container.append(card);
        });
    });

    document.querySelectorAll("[data-character-list], [data-character-story]").forEach(container => {
        const key = container.dataset.characterList || "backstory";
        const entries = details[key]?.length ? details[key] : ["No details recorded."];
        const tag = container.hasAttribute("data-character-list") ? "li" : "p";
        container.replaceChildren(...entries.map(text => {
            const entry = document.createElement(tag);
            entry.textContent = text;
            return entry;
        }));
    });

    window.characterOST.render(details.characterOST);
}

function getActiveForm(character) {
    const row = getVisibleSheetRow(character.id);
    const form = characterDetails[character.id]?.forms?.find(({ id }) => id === row?.active_form_id);
    if (!form || (form.requiredSkill && !Object.hasOwn(row?.unlocked_skills ?? {}, form.requiredSkill))) return null;
    const healthBonus = form.healthBonus ?? 0;
    return { ...form, healthBonus, currentHealthBonus: Math.min(row.form_current_hp_bonus ?? healthBonus, healthBonus) };
}

function renderFormControls(character) {
    const forms = document.getElementById("forms");
    const buttons = forms.querySelectorAll("[data-form-id]");
    const active = getActiveForm(character);
    const canEdit = canEditSkillTree(character);
    const skills = getCharacterTreeData(character).entry.unlocked;
    const savedSkills = characterData.records.get(character.id)?.unlocked_skills ?? {};
    let hasVisibleForm = false;
    for (const button of buttons) {
        const isActive = active?.id === button.dataset.formId;
        const card = button.closest(".form-card");
        const form = characterDetails[character.id].forms.find(({ id }) => id === button.dataset.formId);
        card.hidden = Boolean(form.requiredSkill && !skills.includes(form.requiredSkill));
        hasVisibleForm ||= !card.hidden;
        const needsSkillSave = Boolean(form.requiredSkill && !Object.hasOwn(savedSkills, form.requiredSkill));
        button.textContent = isActive ? "Revert Form" : form.concentrationCN ? "Roll to Transform" : "Transform";
        button.disabled = !canEdit || Boolean(active && !isActive) || needsSkillSave || Boolean(form.concentrationCN && formRollPending);
        card.classList.toggle("is-transformed", isActive);
        const status = card.querySelector("[data-form-roll-status]");
        if (status) {
            status.textContent = needsSkillSave ? "Save the Remaster unlock to roll for Mana Overflow." : manaOverflowMessage;
            status.hidden = !status.textContent;
        }
    }
    const hideForms = character.hasTransformations === false || Boolean(buttons.length && !hasVisibleForm);
    forms.hidden = hideForms;
    document.querySelector('.main-nav a[href="#forms"]').hidden = hideForms;
    forms.querySelector("[data-forms-locked]").hidden = !hasVisibleForm || Boolean(characterData.sessionFor(character.id));
}

function setupForms() {
    document.getElementById("forms").addEventListener("click", async event => {
        const button = event.target.closest("[data-form-id]");
        const character = getSelectedCharacter();
        if (!button || button.disabled || !canEditSkillTree(character)) return;
        const form = characterDetails[character.id]?.forms?.find(({ id }) => id === button.dataset.formId);
        if (!form) return;
        const active = getActiveForm(character);
        if (active?.id === form.id) {
            if (form.concentrationCN) manaOverflowMessage = "";
            changeSheet(character.id, { active_form_id: null, form_current_hp_bonus: null });
        } else if (!active) {
            if (form.concentrationCN) {
                const revision = (characterData.drafts.get(character.id)?.base ?? getVisibleSheetRow(character.id)).revision;
                formRollPending = true;
                manaOverflowMessage = "Rolling Concentration…";
                renderFormControls(character);
                try {
                    const { roll, passed } = await characterData.rollManaOverflow(revision);
                    manaOverflowMessage = passed ? `Rolled ${roll}. Mana Overflow activated. Save Changes to keep it.`
                        : `Rolled ${roll}. Concentration failed.`;
                    if (!passed || getSelectedCharacter() !== character || !canEditSkillTree(character)
                        || !getCharacterTreeData(character).entry.unlocked.includes(form.requiredSkill)) return;
                    if ((characterData.drafts.get(character.id)?.base ?? getVisibleSheetRow(character.id)).revision !== revision) {
                        manaOverflowMessage = "The sheet changed during the roll. Roll again to transform.";
                        return;
                    }
                } catch {
                    manaOverflowMessage = "Could not roll for Mana Overflow. Check that the unlock is saved and try again.";
                    return;
                } finally {
                    formRollPending = false;
                    if (getSelectedCharacter() === character) renderFormControls(character);
                }
            }
            changeSheet(character.id, { active_form_id: form.id, form_current_hp_bonus: form.healthBonus ?? 0 });
        }
        renderFormControls(character);
        renderCharacterStats(character);
        renderSheetSaveStatus(character);
    });
}


function getSkillPathProgress(unlocks, progress) {
    const values = unlocks.map(unlock => unlock.progressValues?.[progress.key]).filter(Number.isFinite);
    if (progress.base != null) values.push(progress.base);
    if (!values.length) return null;
    return progress.additive ? values.reduce((total, value) => total + value, 0) : Math.max(...values);
}

function renderSkillRollModifiers(paths, unlocked) {
    const modifiers = [];
    paths.forEach((path, pathIndex) => {
        const nodes = (path.unlocks ?? []).filter((_, tier) => unlocked.includes(`${pathIndex + 1}-${tier + 1}`));
        nodes.forEach((node, index) => {
            if (!node.rollModifier) return;
            if (node.rollModifierGroup && nodes.slice(index + 1).some(later => later.rollModifierGroup === node.rollModifierGroup)) return;
            modifiers.push([node.name, node.rollModifier]);
        });
        for (const progress of path.progress ?? []) {
            if (!progress.rollLabel) continue;
            const value = getSkillPathProgress(nodes, progress);
            if (value != null) modifiers.push([progress.rollLabel, `+${value}${progress.rollSuffix}`]);
        }
    });

    const list = document.querySelector("[data-skill-roll-modifiers]");
    list.replaceChildren(...modifiers.map(([name, modifier]) => {
        const item = document.createElement("div");
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = name;
        description.textContent = modifier;
        item.append(term, description);
        return item;
    }));
    list.hidden = !modifiers.length;
    document.querySelector("[data-skill-roll-modifiers-empty]").hidden = !list.hidden;
}

function renderSkillTree(character) {
    const tree = document.getElementById("skill-tree");
    tree.dataset.characterId = character.id;
    const selected = skillTreeSelections.get(character.id);
    const selectedPath = skillTreePathSelections.get(character.id) || selected?.dataset.path || null;
    const paths = characterDetails[character.id]?.skillTreePaths || [];
    const pathDetails = path => paths[Number(path) - 1] || null;
    const pathName = path => {
        const details = pathDetails(path);
        return typeof details === "string" ? details : details?.name;
    };
    const unlockDetails = (path, tier) => pathDetails(path)?.unlocks?.[Number(tier) - 1];
    const nodeName = (path, tier) => {
        const name = pathName(path);
        return unlockDetails(path, tier)?.name ?? (name ? `${name} ${tier}` : `Path ${path}, tier ${tier}`);
    };

    tree.querySelector(".character-tree").setAttribute("aria-label", `${character.name}'s six-path skill tree`);
    tree.querySelectorAll(".tree-label").forEach(label => {
        const { path } = label.dataset;
        label.textContent = pathName(path) ?? `Path ${path}`;
        const labelX = Number(label.getAttribute("x"));
        label.style.textAnchor = labelX < 320 ? "start" : labelX > 320 ? "end" : "middle";
        const isSelectedPath = path === selectedPath;
        label.classList.toggle("selected-path", isSelectedPath);
        label.setAttribute("role", "button");
        label.setAttribute("tabindex", "0");
        label.setAttribute("aria-pressed", String(isSelectedPath));
    });
    tree.querySelectorAll(".tree-lines line[data-path]").forEach(line => {
        const isSelectedPath = line.dataset.path === selectedPath;
        line.classList.toggle("selected-path", isSelectedPath);
        line.setAttribute("role", "button");
        line.setAttribute("tabindex", "0");
        line.setAttribute("aria-label", pathName(line.dataset.path) ?? `Path ${line.dataset.path}`);
        line.setAttribute("aria-pressed", String(isSelectedPath));
    });
    const selectedPathLine = selectedPath
        ? tree.querySelector(`.tree-lines line[data-path="${selectedPath}"]`)
        : null;
    if (selectedPathLine) {
        const gradient = tree.querySelector("#selected-path-gradient");
        gradient.setAttribute("x1", "320");
        gradient.setAttribute("y1", "320");
        gradient.setAttribute("x2", selectedPathLine.getAttribute("x2"));
        gradient.setAttribute("y2", selectedPathLine.getAttribute("y2"));
        const highlightColor = character.id === "cadaver" ? "#BD88FF" : character.accent;
        const offsets = [0, 20, 40, 60, 80, 100];
        const intensities = [30, 30, 48, 65, 82, 100];
        const stops = offsets.map((offset, index) => {
            const stop = document.createElementNS("http://www.w3.org/2000/svg", "stop");
            stop.setAttribute("offset", `${offset}%`);
            stop.setAttribute("stop-color", mixAccentWithWhite(highlightColor, intensities[index]));
            return stop;
        });
        gradient.replaceChildren(...stops);
    }
    tree.querySelectorAll(".tree-node").forEach(node => {
        const tier = Number(node.dataset.tier);
        const accentMix = Math.round(30 + ((tier - 1) / 4) * 70);
        const pathAccent = character.id === "cadaver" && node.dataset.path === selectedPath
            ? "#BD88FF"
            : "var(--character-accent)";
        node.style.setProperty(
            "--tree-tier-color",
            `color-mix(in srgb, ${pathAccent} ${accentMix}%, white)`
        );
        const isSelected = node === selected;
        node.classList.toggle("selected", isSelected);
        node.setAttribute("aria-pressed", String(isSelected));
        node.setAttribute("aria-label", nodeName(node.dataset.path, node.dataset.tier));
    });
    const characterNode = tree.querySelector(".tree-center");
    const characterNodeSelected = selected === characterNode;
    characterNode.classList.toggle("selected", characterNodeSelected);
    characterNode.setAttribute("aria-pressed", String(characterNodeSelected));
    characterNode.setAttribute("aria-label", `${character.name}, character node`);

    const title = tree.querySelector(".tree-info-title");
    const pointsDisplay = tree.querySelector(".tree-points-display");
    const cost = tree.querySelector(".tree-info-cost");
    const description = tree.querySelector(".tree-info-description");
    const pathDescriptionList = tree.querySelector(".tree-info-path-description");
    const pathNotesSection = tree.querySelector(".tree-info-path-notes");
    const pathNotesHeading = pathNotesSection.querySelector(".tree-info-notes-heading");
    const pathNotesList = pathNotesSection.querySelector(".tree-info-notes-list");
    const unassignedNotesSection = tree.querySelector(".tree-info-unassigned-notes");
    const unassignedNotesList = tree.querySelector(".tree-info-unassigned-list");
    const unlockButton = tree.querySelector(".tree-unlock-button");
    const refundButton = tree.querySelector(".tree-refund-button");
    const passwordForm = tree.querySelector(".tree-password-form");
    const passwordLabel = tree.querySelector(".tree-password-label");
    const passwordInput = tree.querySelector(".tree-password-input");
    const passwordButton = tree.querySelector(".tree-password-button");
    const passwordStatus = tree.querySelector(".tree-password-status");
    const { entry } = getCharacterTreeData(character);
    renderSkillRollModifiers(paths, entry.unlocked);
    const isAuthenticated = canEditSkillTree(character);
    const { failed, lockedUntil } = getSkillTreeAttempts(character.id);
    const xp = getVisibleSheetRow(character.id)?.xp;
    pointsDisplay.textContent = xp == null ? `Skill points: ${entry.points}` : `Skill points: ${entry.points} · XP: ${xp}`;
    passwordLabel.textContent = `Enter ${character.name}'s skill tree password`;
    if (passwordInput.dataset.characterId !== character.id || lockedUntil) {
        passwordInput.value = "";
        passwordInput.dataset.characterId = character.id;
    }
    passwordInput.autocomplete = "current-password";
    const gmButton = tree.querySelector("[data-gm-unlock]");
    const ready = characterData.configured && characterData.records.has(character.id);
    passwordInput.disabled = !ready;
    passwordButton.disabled = !ready || Boolean(lockedUntil);
    gmButton.disabled = !ready;
    gmButton.hidden = !characterData.configured;
    clearTimeout(skillTreeLockoutTimer);
    if (!characterData.configured) {
        passwordStatus.textContent = "Online character editing has not been configured.";
    } else if (!ready) {
        passwordStatus.textContent = "Waiting for saved character data.";
    } else if (lockedUntil) {
        updateSkillTreeLockoutCountdown(character, passwordStatus, lockedUntil);
    } else if (failed && !isAuthenticated) {
        passwordStatus.textContent = `That password did not match. Attempts remaining: ${skillTreeAttemptLimit - failed}.`;
    } else {
        passwordStatus.textContent = isAuthenticated ? "Skill tree unlocked for this session." : "";
    }
    passwordForm.hidden = Boolean(characterData.sessionFor(character.id));

    const activePathDetails = selectedPath ? pathDetails(selectedPath) : null;
    const activePathDescriptions = [...(activePathDetails?.descriptions || [])];
    for (const progress of activePathDetails?.progress || []) {
        const unlocked = activePathDetails.unlocks.filter((_, index) => entry.unlocked.includes(`${selectedPath}-${index + 1}`));
        const current = getSkillPathProgress(unlocked, progress);
        if (current != null) activePathDescriptions.push(`${progress.prefix}${current}${progress.suffix}`);
    }
    pathDescriptionList.replaceChildren(...activePathDescriptions.map(text => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
    }));
    pathDescriptionList.hidden = activePathDescriptions.length === 0;

    const pathNotes = activePathDetails?.developmentNotes || [];
    pathNotesHeading.textContent = activePathDetails?.developmentNotesTitle || "Path development notes";
    pathNotesList.replaceChildren(...pathNotes.map(text => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
    }));
    pathNotesSection.hidden = pathNotes.length === 0;

    const unassignedNotes = characterDetails[character.id]?.skillTreeDevelopmentNotes || [];
    unassignedNotesList.replaceChildren(...unassignedNotes.map(note => {
        const item = document.createElement("li");
        const label = document.createElement("strong");
        label.textContent = `${note.title}: `;
        item.append(label, document.createTextNode(note.description));
        return item;
    }));
    unassignedNotesSection.hidden = unassignedNotes.length === 0;

    tree.querySelectorAll(".tree-node").forEach(node => {
        const key = `${node.dataset.path}-${node.dataset.tier}`;
        const isUnlocked = entry.unlocked.includes(key);
        const nodeCost = getSkillTreeCost(Number(node.dataset.tier));
        node.classList.toggle("unlocked", isUnlocked);
        node.setAttribute("aria-label", `${nodeName(node.dataset.path, node.dataset.tier)}, ${nodeCost} Skill Points${isUnlocked ? ", unlocked" : ""}`);
    });
    if (selected === characterNode) {
        title.textContent = `${character.name} — Character Node`;
        cost.textContent = character.title || character.name;
        description.textContent = "Starting point for all six skill paths.";
        unlockButton.hidden = true;
        refundButton.hidden = true;
        return;
    }
    if (!selected) {
        if (activePathDetails) {
            title.textContent = activePathDetails.name;
            cost.textContent = "5 unlock slots. Total path cost: 28 SP.";
            description.textContent = activePathDetails.unlocks?.length
                ? "Select an unlock to see its effect and SP cost."
                : "Select one of this path's unlock slots to see its cost. Unlock descriptions remain unassigned.";
        } else {
            title.textContent = "Select a path or unlock";
            cost.textContent = "Each path has five unlock slots.";
            description.textContent = "Select a path or node to inspect its details.";
        }
        unlockButton.hidden = true;
        refundButton.hidden = true;
        return;
    }

    const path = selected.dataset.path;
    const tier = Number(selected.dataset.tier);
    const nodeCost = getSkillTreeCost(tier);
    title.textContent = nodeName(path, tier);
    const key = `${path}-${tier}`;
    const isUnlocked = entry.unlocked.includes(key);
    const unlockDescription = unlockDetails(path, tier)?.description;
    cost.textContent = `SP cost: ${nodeCost}`;
    description.textContent = `${isUnlocked ? "Already unlocked. " : ""}${unlockDescription || "Unlock description has not been assigned yet."}`;
    unlockButton.hidden = isUnlocked || !isAuthenticated;
    unlockButton.disabled = entry.points < nodeCost;
    unlockButton.textContent = entry.points < nodeCost ? `Need ${nodeCost} SP` : "Unlock";
    refundButton.hidden = !isUnlocked || !isAuthenticated;
    refundButton.disabled = false;
    refundButton.textContent = "Refund";
}


function setupSkillTree() {
    const tree = document.getElementById("skill-tree");
    const header = document.querySelector(".site-header");
    const updateAnchorOffset = () => {
        tree.style.setProperty("--skill-tree-header-height", `${header.offsetHeight}px`);
    };
    header.querySelector('a[href="#skill-tree"]').addEventListener("click", updateAnchorOffset);
    new ResizeObserver(updateAnchorOffset).observe(header);

    document.querySelectorAll("#skill-tree .tree-node, #skill-tree .tree-center").forEach(node => {
        const selectNode = () => {
            const character = getSelectedCharacter();
            skillTreeSelections.set(character.id, node);
            if (node.classList.contains("tree-node")) {
                skillTreePathSelections.set(character.id, node.dataset.path);
            } else {
                skillTreePathSelections.delete(character.id);
            }
            renderSkillTree(character);
        };
        node.addEventListener("click", selectNode);
        node.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectNode();
            }
        });
    });

    const selectPath = element => {
        const character = getSelectedCharacter();
        skillTreeSelections.delete(character.id);
        skillTreePathSelections.set(character.id, element.dataset.path);
        renderSkillTree(character);
    };
    tree.querySelectorAll(".tree-label, .tree-lines line[data-path]").forEach(pathControl => {
        pathControl.addEventListener("click", () => selectPath(pathControl));
        pathControl.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectPath(pathControl);
            }
        });
    });

    const passwordForm = tree.querySelector(".tree-password-form");
    const input = tree.querySelector(".tree-password-input");
    const status = tree.querySelector(".tree-password-status");
    const checkingPasswords = new Set();
    const isSelectedSheet = character => appState.activeCampaignView === "characters" && character === getSelectedCharacter();
    passwordForm.addEventListener("submit", async event => {
        event.preventDefault();
        const character = getSelectedCharacter();
        const { id } = character;
        const asGM = event.submitter?.value === "gm";
        if (!characterData.records.has(id) || checkingPasswords.has(id) || (!asGM && getSkillTreeAttempts(id).lockedUntil)) return;
        checkingPasswords.add(id);
        const password = input.value;
        input.value = "";
        try {
            const result = await characterData.unlock(id, password, asGM);
            if (!asGM) skillTreeAttempts.set(id, { failed: result.failed, lockedUntil: Date.parse(result.lockedUntil) });
            if (result.token) sheetEditingBases.set(id, characterData.records.get(id));
            if (isSelectedSheet(character)) {
                refreshSheetEditor(character);
                if (!result.token && asGM) {
                    if (result.lockedUntil) showSkillTreeLockout(status, Date.parse(result.lockedUntil));
                    else status.textContent = "That GM password did not match.";
                } else if (!result.token && !getSkillTreeAttempts(id).failed && !getSkillTreeAttempts(id).lockedUntil) {
                    status.textContent = "Could not unlock this character.";
                }
            }
        } catch {
            if (isSelectedSheet(character)) status.textContent = "Could not check the password. Try again.";
        } finally {
            checkingPasswords.delete(id);
        }
    });

    const currentHPElement = document.querySelector(".hp-current");
    currentHPElement.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            currentHPElement.blur();
        }
    });
    currentHPElement.addEventListener("blur", () => {
        const character = getSelectedCharacter();
        if (!canEditSkillTree(character)) return;
        const { entry } = getCharacterTreeData(character);
        const { stats, hpBonus } = getCharacterCombatStats(character, entry);
        const form = getActiveForm(character);
        const valueText = currentHPElement.textContent.trim();
        const value = /^\d+$/.test(valueText) ? Number(valueText) : NaN;
        const maxHP = Number.isFinite(stats.maxHP) ? stats.maxHP + (form?.healthBonus ?? 0) : Infinity;
        if (!Number.isSafeInteger(value) || value > maxHP) {
            renderCharacterStats(character, entry);
            return;
        }

        const id = character.id;
        // Keep temporary health separate even when an edit uses up part of the form's bonus.
        const untransformedHP = form
            ? Math.max(0, Math.min(value - form.currentHealthBonus, stats.maxHP ?? Infinity))
            : value;
        const baseCurrentHP = untransformedHP - hpBonus;
        const formBonus = form ? value - untransformedHP : null;
        if (baseCurrentHP !== entry.currentHP || (form && formBonus !== form.currentHealthBonus)) {
            changeSheet(id, { base_current_hp: baseCurrentHP, form_current_hp_bonus: formBonus });
        }
        renderCharacterStats(character);
        renderSheetSaveStatus(character);
    });

    tree.querySelector(".tree-unlock-button").addEventListener("click", () => {
        const character = getSelectedCharacter();
        if (!canEditSkillTree(character)) return;
        const selected = skillTreeSelections.get(character.id);
        if (!selected) return;

        const { entry } = getCharacterTreeData(character);
        const path = selected.dataset.path;
        const tier = Number(selected.dataset.tier);
        const key = `${path}-${tier}`;
        const nodeCost = getSkillTreeCost(tier);
        if (entry.unlocked.includes(key) || entry.points < nodeCost) return;
        entry.points -= nodeCost;
        entry.unlocked.push(key);
        entry.unlockCosts[key] = nodeCost;
        changeSheet(character.id, {
            skill_points: entry.points, unlocked_skills: entry.unlockCosts, base_current_hp: entry.currentHP
        });
        refreshSheetEditor(character);
    });

    tree.querySelector(".tree-refund-button").addEventListener("click", () => {
        const character = getSelectedCharacter();
        if (!canEditSkillTree(character)) return;
        const selected = skillTreeSelections.get(character.id);
        if (!selected?.classList.contains("tree-node")) return;

        const { entry } = getCharacterTreeData(character);
        const path = selected.dataset.path;
        const tier = Number(selected.dataset.tier);
        const key = `${path}-${tier}`;
        const isUnlocked = entry.unlocked.includes(key);
        if (!isUnlocked) return;

        entry.unlocked = entry.unlocked.filter(unlockedKey => unlockedKey !== key);
        const { stats, hpBonus } = getCharacterCombatStats(character, entry);
        if (entry.currentHP !== null) {
            entry.currentHP = Math.max(-hpBonus, Math.min(entry.currentHP, stats.maxHP - hpBonus));
        }
        const refundCost = entry.unlockCosts[key] ?? 1;
        if (entry.points > 2147483647 - refundCost) return;
        entry.points += refundCost;
        delete entry.unlockCosts[key];
        const active = getActiveForm(character);
        if (active?.requiredSkill === key) manaOverflowMessage = "";
        changeSheet(character.id, {
            skill_points: entry.points, unlocked_skills: entry.unlockCosts, base_current_hp: entry.currentHP,
            ...(active?.requiredSkill === key ? { active_form_id: null, form_current_hp_bonus: null } : {})
        });
        refreshSheetEditor(character);
    });
}


function updateSoulCard(soulName, soul) {
    const card = document.querySelector(`.soul-card.${soulName}`);

    if (!card) {
        console.warn(`Soul card not found: ${soulName}`);
        return;
    }

    const levelElement = card.querySelector(".soul-level");
    const progressFill = card.querySelector(".progress-fill");
    const progressText = card.querySelector(".progress-text");

    if (soulName === "hate" || soulName === "determination") {
        const name = soulName === "hate" ? "Hate" : "Determination";
        card.querySelector(".soul-name").textContent = `${name} (CN: ${soul.cn})`;
    }

    const progressPercent =
        (soul.progress / soul.threshold) * 100;

    if (levelElement) {
        levelElement.textContent = `Level ${soul.level}`;
    }

    if (progressFill) {
        progressFill.style.width = `${progressPercent}%`;
    }

    if (progressText) {
        progressText.textContent =
            `${soul.progress} / ${soul.threshold}`;
    }
}


function renderSouls(souls) {
    if (!souls) {
        return;
    }

    Object.entries(souls).forEach(([soulName, soul]) => {
        updateSoulCard(soulName, soul);
    });
}


function updateMainNavigation() {
    const mainNav = document.querySelector(".main-nav");

    if (!mainNav) {
        return;
    }

    mainNav.hidden = appState.activeCampaignView !== "characters";
}


function renderCharacter(character) {
    const details = characterDetails[character.id] || {};
    const isApollo = character.id === "apollo";

    setCharacterAccent(character);
    renderHeaderForCharacter(character, details.profile || {});
    updateCharacterSelector(character);
    updateMainNavigation();
    document.querySelectorAll(".apollo-only").forEach(section => {
        section.hidden = !isApollo;
    });
    renderCharacterOverview(character, details, isApollo);
    renderCharacterStats(character);
    renderCharacterContent(details);
    refreshSheetEditor(character);
}

function changeSheet(id, values) {
    characterData.change(id, values, sheetEditingBases.get(id));
    sheetSaveStates.delete(id);
}

function renderCurrencyInputs(character, inventory) {
    const editor = document.querySelector("[data-currency-inputs]");
    editor.hidden = !characterData.sessionFor(character.id) || !inventory;
    document.querySelector("[data-inventory-currency]").hidden = !editor.hidden;
    const canEdit = canEditSkillTree(character);
    const added = editor.querySelector("[data-added-currencies]");
    const button = editor.querySelector("[data-add-currency]");
    const optional = campaignCurrencies.filter(({ id }) => id !== "omnix" && id !== "credits");
    const available = optional.filter(({ id }) => !Object.hasOwn(inventory ?? {}, id));
    added.replaceChildren(...optional.filter(({ id }) => Object.hasOwn(inventory ?? {}, id)).map(({ id, name }) => {
        const input = document.createElement("input");
        Object.assign(input, {
            type: "number", name: id, min: "0", max: "999999999.999", step: "0.001", required: true
        });
        const label = document.createElement("label");
        label.append(name, input);
        return label;
    }));
    for (const input of editor.querySelectorAll("input")) {
        input.disabled = !canEdit;
        input.value = inventory?.[input.name] ?? "";
    }
    button.disabled = !canEdit || !available.length;
    button.setAttribute("aria-expanded", "false");
    editor.querySelector("[data-currency-picker]").hidden = true;
    editor.querySelector("[data-currency-choice]").replaceChildren(
        new Option("Choose a currency", ""),
        ...available.map(({ id, name }) => new Option(name, id))
    );
}

function refreshSheetEditor(character) {
    clearTimeout(sheetSessionTimer);
    clearTimeout(skillTreeLockoutTimer);
    const session = characterData.sessionFor(character.id);
    if (session) {
        if (!sheetEditingBases.get(character.id)) {
            sheetEditingBases.set(character.id, characterData.records.get(character.id));
        }
        sheetSessionTimer = setTimeout(() => refreshSheetEditor(character), Math.max(0, session.expiresAt * 1000 - Date.now()));
    } else {
        sheetEditingBases.delete(character.id);
    }

    renderSkillTree(character);
    renderCharacterStats(character);
    renderFormControls(character);
    const saved = getVisibleSheetRow(character.id);
    const details = characterDetails[character.id];
    renderInventory({ ...details?.inventory, ...saved?.inventory });

    renderCurrencyInputs(character, saved?.inventory);
    renderSheetSaveStatus(character);
}

function renderSheetSaveStatus(character) {
    const id = character.id;
    const draft = characterData.drafts.get(id);
    const latest = characterData.records.get(id);
    const base = draft?.base ?? sheetEditingBases.get(id);
    const stale = base && latest && latest.revision > base.revision;
    const message = sheetSaveStates.get(id);
    const status = document.querySelector("[data-character-save-status]");
    const rebase = document.querySelector("[data-character-rebase]");
    document.querySelector("[data-sheet-save-controls]").hidden = !characterData.sessionFor(id) && !draft;
    document.querySelector("[data-character-save]").disabled = !draft || !canEditSkillTree(character) || Boolean(stale);
    rebase.hidden = !stale || !canEditSkillTree(character);
    rebase.textContent = draft ? "Review with latest data" : "Load latest data";
    const detail = stale ? "A newer version of this sheet is available."
        : draft && !characterData.sessionFor(id) ? "Unlock this sheet again to save your draft." : "";
    status.textContent = [message || (draft ? "Unsaved Changes" : ""), detail].filter(Boolean).join(" ");
}

function setupSheetSave() {
    const currencyInputs = document.querySelector("[data-currency-inputs]");
    const addCurrency = currencyInputs.querySelector("[data-add-currency]");
    const currencyPicker = currencyInputs.querySelector("[data-currency-picker]");
    const currencyChoice = currencyInputs.querySelector("[data-currency-choice]");
    addCurrency.addEventListener("click", () => {
        currencyPicker.hidden = !currencyPicker.hidden;
        addCurrency.setAttribute("aria-expanded", String(!currencyPicker.hidden));
        if (!currencyPicker.hidden) currencyChoice.focus();
    });
    currencyChoice.addEventListener("change", () => {
        const id = currencyChoice.value;
        const character = getSelectedCharacter();
        if (!id || !campaignCurrencies.some(currency => currency.id === id) || !canEditSkillTree(character)) return;
        const { inventory } = getVisibleSheetRow(character.id);
        if (Object.hasOwn(inventory, id)) return;
        const nextInventory = { ...inventory, [id]: 0 };
        changeSheet(character.id, { inventory: nextInventory });
        renderCurrencyInputs(character, nextInventory);
        currencyInputs.querySelector(`input[name="${id}"]`).focus();
        renderSheetSaveStatus(character);
    });
    currencyInputs.addEventListener("input", event => {
        const input = event.target;
        if (input.tagName !== "INPUT") return;
        const character = getSelectedCharacter();
        const id = character.id;
        if (!input.validity.valid || !canEditSkillTree(character)) return;
        const row = getVisibleSheetRow(id);
        const value = input.value === "" ? null : input.valueAsNumber;
        changeSheet(id, { inventory: { ...row.inventory, [input.name]: value } });
        renderSheetSaveStatus(character);
    });

    const controls = document.querySelector("[data-sheet-save-controls]");
    controls.querySelector("[data-character-save]").addEventListener("click", async () => {
        const character = getSelectedCharacter();
        const id = character.id;
        if (!canEditSkillTree(character) || !characterData.drafts.has(id)) return;
        const invalidCurrencyInput = currencyInputs.querySelector("input:invalid");
        if (invalidCurrencyInput) {
            invalidCurrencyInput.reportValidity();
            return;
        }
        sheetSaveStates.set(id, "Saving...");
        refreshSheetEditor(character);
        try {
            await characterData.save(id);
            sheetEditingBases.set(id, characterData.records.get(id));
            sheetSaveStates.set(id, "Changes Saved!");
        } catch {
            sheetSaveStates.set(id, "Save Failed - Please Try Again");
        }
        if (appState.activeCampaignView === "characters" && getSelectedCharacter() === character) {
            refreshSheetEditor(character);
        }
    });

    controls.querySelector("[data-character-rebase]").addEventListener("click", () => {
        const character = getSelectedCharacter();
        const id = character.id;
        const latest = characterData.records.get(id);
        if (characterData.drafts.has(id)) {
            const pendingManaOverflow = id === "specter" && getActiveForm(character)?.id === "mana-overflow";
            if (!window.confirm("Apply your edited fields to the latest sheet for review? If you save afterward, your edits can replace newer changes to those same fields.")) return;
            if (!characterData.rebase(id, latest)) {
                sheetSaveStates.set(id, "Could not apply the skill changes to the available skill points.");
                renderSheetSaveStatus(character);
                return;
            }
            if (pendingManaOverflow && latest.active_form_id !== "mana-overflow") {
                manaOverflowMessage = "The sheet changed. Roll again to activate Mana Overflow.";
            }
            if (characterData.drafts.has(id)) {
                const { entry } = getCharacterTreeData(character);
                const { stats, hpBonus } = getCharacterCombatStats(character, entry);
                characterData.change(id, { base_current_hp: stats.currentHP - hpBonus }, latest);
            }
        }
        sheetEditingBases.set(id, latest);
        sheetSaveStates.delete(id);
        refreshSheetEditor(character);
    });

    window.addEventListener("beforeunload", event => {
        if (!characterData.drafts.size) return;
        event.preventDefault();
        event.returnValue = "";
    });
}


function renderCampaignView() {
    saveNavigation();
    const activeSection = getCampaignSection(appState.activeCampaignView);
    const isCharacterView = appState.activeCampaignView === "characters";

    updateCampaignNavigation();
    setCampaignViewsVisible();
    setCharacterAreaVisible(isCharacterView);

    if (isCharacterView) {
        const character = getSelectedCharacter();
        if (characterData.sessionFor(character.id) && !characterData.drafts.has(character.id)) {
            sheetEditingBases.set(character.id, characterData.records.get(character.id));
        }
        renderCharacter(character);
        characterData.observe(character.id, () => {
            const activeInput = document.activeElement?.matches(".hp-current, [data-currency-inputs] input");
            if (characterData.drafts.has(character.id) || (activeInput && sheetEditingBases.get(character.id))) {
                renderSheetSaveStatus(character);
            } else {
                if (characterData.sessionFor(character.id)) {
                    sheetEditingBases.set(character.id, characterData.records.get(character.id));
                }
                refreshSheetEditor(character);
            }
        }, () => {
            document.querySelector(".tree-password-status").textContent = "Could not load the saved sheet. Retrying...";
        });
        return;
    }

    clearTimeout(sheetSessionTimer);
    clearTimeout(skillTreeLockoutTimer);
    characterData.observe(null);
    setCharacterAccent({
        accent: "#504795"
    });
    updateMainNavigation();
    renderHeaderForCampaign(activeSection);
}


function selectCampaignView(viewId) {
    appState.activeCampaignView = viewId;
    renderCampaignView();
}


function selectCharacter(characterId) {
    appState.selectedCharacterId = characterId;
    appState.activeCampaignView = "characters";
    renderCampaignView();
}


document.querySelectorAll("[data-view-target]").forEach((button) => {
    button.addEventListener("click", () => {
        selectCampaignView(button.dataset.viewTarget);
    });
});

restoreNavigation();
renderCampaignNavigation();
renderCampaignBackButtons();
renderCharacterSelector();
renderCampaignTools();
setupDiceRoller();
setupCurrencyConverter();
setupCoreStats();
setupPortraitCarousel();
setupCharacterImageLightbox();
setupSkillTree();
setupForms();
setupSheetSave();
renderCampaignView();

// Reapply the existing section link after its content becomes visible.
if (appState.activeCampaignView === "characters" && location.hash) {
    requestAnimationFrame(() => {
        const section = document.getElementById(location.hash.slice(1));
        if (section && section.getClientRects().length) {
            section.scrollIntoView();
        }
    });
}
