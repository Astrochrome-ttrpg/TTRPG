window.campaignSections = [
    {
        id: "home",
        label: "Home",
        title: "Astrochrome Campaign Hub",
        eyebrow: "Campaign Home",
        subtitle: "Table of contents for the campaign."
    },

    {
        id: "info",
        label: "Info",
        title: "Info",
        eyebrow: "Campaign Reference",
        subtitle: "Browse campaign lore, planets, and NPCs."
    },

    {
        id: "system",
        label: "System",
        title: "System",
        eyebrow: "Campaign Rules",
        subtitle: "Rules and mechanics for the Astrochrome campaign."
    },

    {
        id: "maps",
        label: "Maps",
        title: "Maps",
        eyebrow: "World Atlas",
        subtitle: "Explore Gaia and Halkyon, territory by territory."
    },

    {
        id: "characters",
        label: "Current Party",
        title: "Current Party",
        eyebrow: "Party Roster",
        subtitle: "Select a party member."
    },

    {
        id: "create-character",
        label: "CAC",
        title: "Create a Character",
        eyebrow: "Campaign Reference",
        subtitle: "Browse races, classes, skills, abilities, and character guidelines."
    },

    {
        id: "campaign-tools",
        label: "Tools",
        title: "Campaign Tools",
        eyebrow: "Table Utilities",
        subtitle: "Open campaign tools."
    },

    {
        id: "music-player",
        label: "Music Player",
        unavailable: true,
        title: "Music Player",
        eyebrow: "Campaign Audio",
        subtitle: "Create or join a password-protected campaign music session."
    },

    {
        id: "campaign-lore",
        parentId: "info",
        title: "Lore",
        eyebrow: "Campaign Archive",
        subtitle: "Discover the origins of Gaia and Halkyon, the Primordials, and the Triple M."
    },

    {
        id: "planets",
        parentId: "info",
        title: "Planets",
        eyebrow: "Campaign Archive",
        subtitle: "Discover the known worlds created with the Triple M."
    },

    {
        id: "npcs",
        parentId: "info",
        title: "NPCs",
        eyebrow: "Campaign Cast",
        subtitle: "[PLACEHOLDER - Named NPC information will be added later.]"
    },

    {
        id: "combat-mechanics",
        parentId: "system",
        title: "Combat Mechanics",
        eyebrow: "Campaign Rules",
        subtitle: "Browse the rules for combat."
    },

    {
        id: "leveling-system",
        parentId: "system",
        title: "Leveling System",
        eyebrow: "Campaign Rules",
        subtitle: "Leveling rules are pending."
    },

    {
        id: "skill-trees",
        parentId: "system",
        title: "Skill Trees",
        eyebrow: "Campaign Rules",
        subtitle: "A personalized radial progression system with unlocks across campaigns."
    },

    {
        id: "attacking",
        parentId: "combat-mechanics",
        title: "Attacking",
        eyebrow: "Combat Mechanics",
        subtitle: "Base damage, stat checks, and attack bonuses."
    },

    {
        id: "movement",
        parentId: "combat-mechanics",
        title: "Movement",
        eyebrow: "Combat Mechanics",
        subtitle: "Movement is guided by character stats and the encounter."
    },

    {
        id: "creativity",
        parentId: "combat-mechanics",
        title: "Creativity",
        eyebrow: "Combat Mechanics",
        subtitle: "Use abilities, surroundings, and equipment in creative ways."
    },

    {
        id: "duo-attacks",
        parentId: "combat-mechanics",
        title: "Duo Attacks",
        eyebrow: "Combat Mechanics",
        subtitle: "Two characters coordinate a combined attack."
    },

    {
        id: "team-attacks",
        parentId: "combat-mechanics",
        title: "Team Attacks",
        eyebrow: "Combat Mechanics",
        subtitle: "Multiple party members coordinate a shared attack."
    },

    {
        id: "fusion",
        parentId: "combat-mechanics",
        title: "Fusion",
        eyebrow: "Combat Mechanics",
        subtitle: "Compatible characters combine into a single being."
    }
];


window.campaignTools = [
    {
        label: "Dice Roller",
        id: "dice-roller"
    },

    {
        label: "Currency Converter",
        id: "currency-converter"
    },

    {
        label: "Character Sheet Creator",
        id: "character-sheet-creator",
        placeholder: "[PLACEHOLDER - Character Sheet Creator will be reworked here later.]"
    }
];


// One Omnix is 1,000 thousandths of an Omnix.
window.campaignCurrencies = [
    { name: "Neura", origin: "Halkyon and Okaran", omnixThousandths: 100000 },
    { name: "Omnix", origin: "Gaia · Universally accepted", omnixThousandths: 1000 },
    { name: "Credit", origin: "Omnix coin", omnixThousandths: 250 },
    { name: "Firite", origin: "Emberhelm", omnixThousandths: 20 },
    { name: "Scrift", origin: "Atherea", omnixThousandths: 10 },
    { name: "Scale", origin: "Skaldrin", omnixThousandths: 1 },
    { name: "Pince", origin: "Silks Reach", omnixThousandths: 1 }
];
