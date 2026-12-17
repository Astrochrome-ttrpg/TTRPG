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
        subtitle: "Browse campaign lore, maps, and NPCs."
    },

    {
        id: "system",
        label: "System",
        title: "System",
        eyebrow: "Campaign Rules",
        subtitle: "Rules and mechanics for the Astrochrome campaign."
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
        subtitle: "[PLACEHOLDER - Character creation information will be provided later.]"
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
        title: "Music Player",
        eyebrow: "Campaign Audio",
        subtitle: "Listen to the campaign’s shared YouTube playback."
    },

    {
        id: "campaign-lore",
        parentId: "info",
        title: "Lore",
        eyebrow: "Campaign Archive",
        subtitle: "[PLACEHOLDER - Campaign lore and setup will be provided later.]"
    },

    {
        id: "maps",
        parentId: "info",
        title: "Maps",
        eyebrow: "World Atlas",
        subtitle: "Explore Gaia and Halkyon, territory by territory."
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
        subtitle: "Skill tree rules are pending."
    },

    {
        id: "attacking",
        parentId: "combat-mechanics",
        title: "Attacking",
        eyebrow: "Combat Mechanics",
        subtitle: "Attack rules are pending."
    },

    {
        id: "creativity",
        parentId: "combat-mechanics",
        title: "Creativity",
        eyebrow: "Combat Mechanics",
        subtitle: "Creativity rules are pending."
    },

    {
        id: "duo-attacks",
        parentId: "combat-mechanics",
        title: "Duo Attacks",
        eyebrow: "Combat Mechanics",
        subtitle: "Duo attack rules are pending."
    },

    {
        id: "team-attacks",
        parentId: "combat-mechanics",
        title: "Team Attacks",
        eyebrow: "Combat Mechanics",
        subtitle: "Team attack rules are pending."
    },

    {
        id: "fusion",
        parentId: "combat-mechanics",
        title: "Fusion",
        eyebrow: "Combat Mechanics",
        subtitle: "Fusion rules are pending."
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
