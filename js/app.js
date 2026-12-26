const campaignSections = window.campaignSections || [];
const campaignTools = window.campaignTools || [];
const campaignCurrencies = window.campaignCurrencies || [];
const roster = window.characterRoster || [];
const characterDetails = window.characterDetails || {};
const skillTreeSelections = new Map();
const skillTreePathSelections = new Map();
const characterPortraitIndexes = new Map();
const skillTreeAccess = new Set();
const skillTreeStorageKey = "astrochrome.skillTrees.v1";
const skillTreeAttemptsPrefix = "astrochrome.skillTreeAttempts.v3:";
const skillTreeAttemptLimit = 3;
const skillTreeLockouts = [5, 45, 300].map(minutes => minutes * 60 * 1000);
const startingSkillPoints = 10;
const skillTreeCosts = [3, 5, 6, 6, 8];
const skillTreeAttempts = new Map();
let skillTreeAttemptsStorageAvailable = true;
let skillTreeLockoutTimer;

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

function writeSkillTreeData(data) {
    try {
        localStorage.setItem(skillTreeStorageKey, JSON.stringify(data));
        return true;
    } catch {
        return false;
    }
}

function migrateLegacyZepakuiSkillTreeData() {
    const data = readSkillTreeData();
    if (!data.zepakui && data.fenix) {
        data.zepakui = data.fenix;
        delete data.fenix;
        writeSkillTreeData(data);
    }
}

function getCharacterTreeData(character) {
    const data = readSkillTreeData();
    const entry = data[character.id] || {};
    if (character.id === "apollo" && !entry.apolloTreeResetV3) {
        entry.points = startingSkillPoints;
        entry.unlocked = [];
        entry.unlockCosts = {};
        entry.apolloTreeResetV3 = true;
        data[character.id] = entry;
        writeSkillTreeData(data);
    }
    if (character.id === "zepakui" && !entry.zepakuiFiveSPApplied) {
        entry.points = 5;
        entry.zepakuiFiveSPApplied = true;
        data[character.id] = entry;
        writeSkillTreeData(data);
    }
    return {
        all: data,
        entry: {
            points: Number.isFinite(entry.points) ? Math.max(0, entry.points) : startingSkillPoints,
            unlocked: Array.isArray(entry.unlocked) ? entry.unlocked : [],
            unlockCosts: entry.unlockCosts || {},
            currentHP: Number.isFinite(entry.currentHP) ? entry.currentHP : null,
            apolloTreeResetV3: Boolean(entry.apolloTreeResetV3),
            zepakuiFiveSPApplied: Boolean(entry.zepakuiFiveSPApplied)
        }
    };
}

async function hashSkillTreePassword(password) {
    const bytes = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function getSkillTreeAttempts(characterId) {
    let attempts = skillTreeAttempts.get(characterId);
    if (skillTreeAttemptsStorageAvailable) {
        try {
            const saved = localStorage.getItem(skillTreeAttemptsPrefix + characterId);
            attempts = saved ? JSON.parse(saved) : null;
            skillTreeAttempts.set(characterId, attempts);
        } catch {
            skillTreeAttemptsStorageAvailable = false;
        }
    }
    return {
        failed: Number.isInteger(attempts?.failed) ? Math.max(0, Math.min(attempts.failed, skillTreeAttemptLimit - 1)) : 0,
        lockouts: Number.isInteger(attempts?.lockouts) ? Math.max(0, Math.min(attempts.lockouts, skillTreeLockouts.length)) : 0,
        lockedUntil: Number.isFinite(attempts?.lockedUntil) && attempts.lockedUntil > Date.now() ? attempts.lockedUntil : 0
    };
}

function saveSkillTreeAttempts(characterId, attempts) {
    skillTreeAttempts.set(characterId, attempts);
    try {
        localStorage.setItem(skillTreeAttemptsPrefix + characterId, JSON.stringify(attempts));
    } catch {
        skillTreeAttemptsStorageAvailable = false;
    }
}

function canEditSkillTree(character) {
    if (getSkillTreeAttempts(character.id).lockedUntil) {
        skillTreeAccess.delete(character.id);
        return false;
    }
    return skillTreeAccess.has(character.id);
}

function recordSkillTreeAttempt(characterId, matches) {
    const { failed, lockouts, lockedUntil } = getSkillTreeAttempts(characterId);
    if (lockedUntil) return false;
    if (matches) {
        saveSkillTreeAttempts(characterId, { failed: 0, lockouts: 0, lockedUntil: 0 });
    } else if (failed + 1 === skillTreeAttemptLimit) {
        const nextLockout = Math.min(lockouts + 1, skillTreeLockouts.length);
        const until = Date.now() + skillTreeLockouts[nextLockout - 1];
        saveSkillTreeAttempts(characterId, { failed: 0, lockouts: nextLockout, lockedUntil: until });
        skillTreeAccess.delete(characterId);
    } else {
        saveSkillTreeAttempts(characterId, { failed: failed + 1, lockouts, lockedUntil: 0 });
    }
    return matches;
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


function getCharacterCombatStats(character, entry) {
    const details = characterDetails[character.id] || {};
    const stats = { ...details.stats, baseDamage: details.stats?.baseDamage ?? character.baseDamage };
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
    if (baseDamageD6 && typeof stats.baseDamage === "string") {
        stats.baseDamage = stats.baseDamage.replace(/^(\d+)d6\b/i, (_, dice) => `${Number(dice) + baseDamageD6}d6`);
    }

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
    const { stats, souls } = getCharacterCombatStats(character, entry);
    document.querySelector("[data-base-damage]").textContent = stats.baseDamage ?? "—";
    renderHP(stats, character);
    renderCoreStats(stats, character.id === "apollo");
    renderSouls(souls);
}


function renderInventory({ weapons = [], others = [], omnix = 250, credits = 0, weaponArt } = {}) {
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

        entries.forEach(({ name, description }, index) => {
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

    renderInventory(details.inventory);
    window.characterOST.render(details.characterOST);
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
    const isAuthenticated = canEditSkillTree(character);
    const { failed, lockedUntil } = getSkillTreeAttempts(character.id);
    pointsDisplay.textContent = `Skill points: ${entry.points}`;
    passwordLabel.textContent = `Enter ${character.name}'s skill tree password`;
    if (passwordInput.dataset.characterId !== character.id || lockedUntil) {
        passwordInput.value = "";
        passwordInput.dataset.characterId = character.id;
    }
    passwordInput.autocomplete = "current-password";
    passwordButton.textContent = "Unlock Tree";
    passwordInput.disabled = passwordButton.disabled = Boolean(lockedUntil);
    clearTimeout(skillTreeLockoutTimer);
    if (lockedUntil) {
        updateSkillTreeLockoutCountdown(character, passwordStatus, lockedUntil);
    } else if (failed && !isAuthenticated) {
        passwordStatus.textContent = `That password did not match. Attempts remaining: ${skillTreeAttemptLimit - failed}.`;
    } else {
        passwordStatus.textContent = isAuthenticated ? "Skill tree unlocked for this session." : "";
    }
    passwordForm.hidden = isAuthenticated;

    const activePathDetails = selectedPath ? pathDetails(selectedPath) : null;
    const activePathDescriptions = [...(activePathDetails?.descriptions || [])];
    for (const progress of activePathDetails?.progress || []) {
        const values = activePathDetails.unlocks
            .filter((_, index) => entry.unlocked.includes(`${selectedPath}-${index + 1}`))
            .map(unlock => unlock.progressValues?.[progress.key])
            .filter(Number.isFinite);
        if (progress.base != null) values.push(progress.base);
        if (!values.length) continue;
        const current = progress.additive ? values.reduce((total, value) => total + value, 0) : Math.max(...values);
        activePathDescriptions.push(`${progress.prefix}${current}${progress.suffix}`);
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
    function refreshEditingAccess(character) {
        if (isSelectedSheet(character)) {
            renderSkillTree(character);
            renderCharacterStats(character);
        }
    }
    window.addEventListener("storage", event => {
        if (!event.key?.startsWith(skillTreeAttemptsPrefix)) return;
        const id = event.key.slice(skillTreeAttemptsPrefix.length);
        const { lockedUntil } = getSkillTreeAttempts(id);
        if (lockedUntil) skillTreeAccess.delete(id);
        const character = getSelectedCharacter();
        if (character.id !== id || !isSelectedSheet(character)) return;
        if (lockedUntil) refreshEditingAccess(character);
        else renderSkillTree(character);
    });

    passwordForm.addEventListener("submit", async event => {
        event.preventDefault();
        const character = getSelectedCharacter();
        const { id } = character;
        if (checkingPasswords.has(id) || getSkillTreeAttempts(id).lockedUntil) return;
        checkingPasswords.add(id);
        try {
            const passwordHash = await hashSkillTreePassword(input.value);
            const record = () => recordSkillTreeAttempt(id, passwordHash === character.treePasswordHash);
            const accepted = navigator.locks ? await navigator.locks.request(skillTreeAttemptsPrefix + id, record) : record();
            if (accepted && !getSkillTreeAttempts(id).lockedUntil) {
                skillTreeAccess.add(id);
                if (isSelectedSheet(character)) input.value = "";
            }
            refreshEditingAccess(character);
            if (!accepted && isSelectedSheet(character) && !input.disabled) input.select();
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
        const { all, entry } = getCharacterTreeData(character);
        const { stats, hpBonus } = getCharacterCombatStats(character, entry);
        const valueText = currentHPElement.textContent.trim();
        const value = /^\d+$/.test(valueText) ? Number(valueText) : NaN;
        if (!Number.isInteger(value) || (Number.isFinite(stats.maxHP) && value > stats.maxHP)) {
            renderHP(stats, character);
            return;
        }

        entry.currentHP = value - hpBonus;
        all[character.id] = entry;
        if (writeSkillTreeData(all)) stats.currentHP = value;
        renderHP(stats, character);
    });

    tree.querySelector(".tree-unlock-button").addEventListener("click", () => {
        const character = getSelectedCharacter();
        if (!canEditSkillTree(character)) return;
        const selected = skillTreeSelections.get(character.id);
        if (!selected) return;

        const { all, entry } = getCharacterTreeData(character);
        const path = selected.dataset.path;
        const tier = Number(selected.dataset.tier);
        const key = `${path}-${tier}`;
        const nodeCost = getSkillTreeCost(tier);
        if (entry.unlocked.includes(key) || entry.points < nodeCost) return;
        entry.points -= nodeCost;
        entry.unlocked.push(key);
        entry.unlockCosts[key] = nodeCost;
        all[character.id] = entry;
        if (writeSkillTreeData(all)) {
            renderSkillTree(character);
            renderCharacterStats(character, entry);
        }
    });

    tree.querySelector(".tree-refund-button").addEventListener("click", () => {
        const character = getSelectedCharacter();
        if (!canEditSkillTree(character)) return;
        const selected = skillTreeSelections.get(character.id);
        if (!selected?.classList.contains("tree-node")) return;

        const { all, entry } = getCharacterTreeData(character);
        const path = selected.dataset.path;
        const tier = Number(selected.dataset.tier);
        const key = `${path}-${tier}`;
        const isUnlocked = entry.unlocked.includes(key);
        if (!isUnlocked) return;

        entry.unlocked = entry.unlocked.filter(unlockedKey => unlockedKey !== key);
        const { stats, hpBonus } = getCharacterCombatStats(character, entry);
        if (entry.currentHP !== null && entry.currentHP + hpBonus > stats.maxHP) {
            entry.currentHP = stats.maxHP - hpBonus;
        }
        const refundCost = entry.unlockCosts[key] ?? 1;
        entry.points += refundCost;
        delete entry.unlockCosts[key];
        all[character.id] = entry;
        if (writeSkillTreeData(all)) {
            renderSkillTree(character);
            renderCharacterStats(character, entry);
        }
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

    if (soulName === "hate") {
        card.querySelector(".soul-name").textContent = `Hate (CN: ${soul.cn})`;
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
    const hideForms = character.hasTransformations === false;
    document.getElementById("forms").hidden = hideForms;
    document.querySelector('.main-nav a[href="#forms"]').hidden = hideForms;
    document.querySelectorAll(".apollo-only").forEach(section => {
        section.hidden = !isApollo;
    });
    renderCharacterOverview(character, details, isApollo);
    renderCharacterStats(character);
    renderCharacterContent(details);
    renderSkillTree(character);
}


function renderCampaignView() {
    saveNavigation();
    const activeSection = getCampaignSection(appState.activeCampaignView);
    const isCharacterView = appState.activeCampaignView === "characters";

    updateCampaignNavigation();
    setCampaignViewsVisible();
    setCharacterAreaVisible(isCharacterView);

    if (isCharacterView) {
        renderCharacter(getSelectedCharacter());
        return;
    }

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

migrateLegacyZepakuiSkillTreeData();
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
