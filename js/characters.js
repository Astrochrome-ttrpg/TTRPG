function createSkillWebPath(name, descriptions, developmentNotesTitle = "", developmentNotes = []) {
    return {
        name,
        descriptions,
        unlockDescriptions: Array(5).fill(null),
        developmentNotesTitle,
        developmentNotes
    };
}


window.characterRoster = [
    {
        id: "apollo",
        name: "Apollo",
        title: "Soul Warrior",
        level: 10,
        baseDamage: "3d6",
        player: "Alex",
        accent: "#FF0000",
        skillPoints: 10,
        treePasswordHash: "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b",
        temporaryLink: {
            label: "Original Apollo Sheet",
            url: "https://docs.google.com/presentation/d/1dvqEAUdZUQQkslpxCu9iCjRraVhQgzu-2BGl2dI8tSA/edit?usp=sharing"
        }
    },

    {
        id: "cadaver",
        name: "Cadaver",
        title: "Chained to Time",
        level: 10,
        baseDamage: "2d6",
        player: "Brayden",
        accent: "#AFA6D8",
        treePasswordHash: "d4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35",
        temporaryLink: {
            label: "Original Cadaver Sheet",
            url: "https://docs.google.com/presentation/d/1gzRlNgxuLXuXU1WZ7_W0T8TWGVna0auMpX-4gNTBTLM/edit?usp=sharing"
        }
    },

    {
        id: "dakon",
        name: "Dakon",
        title: "Saiyan Experiment",
        level: 10,
        baseDamage: "4d6",
        player: "Dominic",
        accent: "#FFA7FE",
        treePasswordHash: "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce",
        temporaryLink: {
            label: "Original Dakon Sheet",
            url: "https://docs.google.com/presentation/d/1L0jyBm1Rj9YBD7gtcDvV0sbDdU7jgUYj-m3-c4PzqwY/edit?usp=sharing"
        }
    },

    {
        id: "fabian",
        name: "Fabian",
        title: "Cosmic Cloud",
        level: 10,
        baseDamage: "1d6",
        player: "Ethan",
        accent: "#00FFA6",
        treePasswordHash: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
        hasTransformations: false,
        temporaryLink: {
            label: "Original Fabian Sheet",
            url: "https://docs.google.com/presentation/d/1acyuuqcn-hhHtfSds2mPqBhuZxMZsG15F6zgEKqyprQ/edit?usp=sharing"
        }
    },

    {
        id: "orion-orvesta",
        name: "Orion Orvesta",
        title: "Vampiric Sunbreather",
        level: 10,
        baseDamage: "2d6",
        player: "Liam",
        accent: "#4A7FDA",
        treePasswordHash: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
        hasTransformations: false,
        temporaryLink: {
            label: "Original Orion Orvesta Sheet",
            url: "https://docs.google.com/presentation/d/1z7M0s4fdIqCKDwqr3f9kUCC9qHLpGKq-rTpvzCSNChw/edit?usp=sharing"
        }
    },
    {
        id: "specter",
        name: "Specter",
        title: "Master of Mana",
        level: 10,
        baseDamage: "2d6",
        player: "Jordan",
        accent: "#8E1CFF",
        treePasswordHash: "e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683",
        temporaryLink: {
            label: "Original Specter Sheet",
            url: "https://docs.google.com/presentation/d/1-tRoWOtFv1Z1JwUzGrT3Il4m05mLmSNkFvIpelHiZW4/edit?usp=sharing"
        }
    },
    {
        id: "zepakui",
        name: "Zepakui",
        title: "Ancient Saiyan",
        level: 5,
        baseDamage: "3d6",
        player: "Hatim",
        accent: "#FFBF00",
        treePasswordHash: "7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451",
        temporaryLink: {
            label: "Original Zepakui Sheet",
            url: "https://docs.google.com/presentation/d/16qleP3dUnuKHBJT8zq36qw30Hq5jxNJGNTdGuGW0xQ4/edit?usp=sharing"
        }
    }
];



window.characterDetails = {
    apollo: {
        portrait: "images/Player Characters/Apollo Portrait.png",
        profile: {
            race: "Human",
            characterClass: "Sorcerer",
            level: 10,
            age: 27,
            height: "6'5\"",
            weight: "194 lbs",
            alignment: "Neutral Good"
        },

        stats: {
            currentHP: 375,
            maxHP: 375,
            lifeForce: 1575,
            attack: { value: 19, cn: 9 },
            defense: { value: 30, cn: 14 },
            energy: { value: 35, cn: 6 },
            stamina: { value: 15, cn: 7 }
        },

        skills: [
            { name: "Parkour", description: "Increased mobility and faster movement." },
            { name: "Creativity", description: "More intricate ideas for weapons and attacks." },
            { name: "Energy Boost", description: "Increases Energy stat." }
        ],

        abilities: [
            { name: "Flight", description: "Use energy to achieve controlled flight." },
            { name: "Energy Control", description: "Channel emotional energy into attacks, manifestations and other abilities." }
        ],

        skillTreePaths: [
            createSkillWebPath("Fortitude", ["Focuses on mental and emotional strength."]),
            createSkillWebPath("Defense", ["Provides a Defense stat boost."]),
            createSkillWebPath("Health", ["Increases the Health stat.", "Also slightly increases healing."]),
            createSkillWebPath("Stamina", ["Provides a Stamina stat boost."]),
            createSkillWebPath("Strength", ["Provides an Attack stat boost.", "Increases Soul Energy damage."]),
            createSkillWebPath("Animosity", ["Helps the Hate stat become easier to obtain."])
        ],

        forms: [
            { name: "Determined", description: "Apollo's established Determination-based form." }
        ],

        personality: [
            "Determined",
            "Kind-hearted",
            "Short-fused",
            "Laid-back / relaxed",
            "Internally energetic"
        ],

        appearance: [
            "Brown hair with black tips",
            "Black and red outer jacket with shoulder padding",
            "Dark red hoodie",
            "Black shirt",
            "Black gloves",
            "Black pants",
            "Black / dark-red shoes"
        ],

        backstory: [
            "Growing up in a loving home, Apollo cared deeply for his family. However, his parents expected great things from their only child, placing considerable pressure on him.",
            "When Apollo was 23, his parents died in a tragic accident. Left with himself and the expectations they had placed upon him, Apollo left home to pursue something grand.",
            "He decided to become a hero for hire. Through training, Apollo learned to harness his emotions into raw energy, beginning with the Determination that drove him to make a name for himself and make his parents proud."
        ],

        souls: {
            determination: {
                level: 2,
                progress: 6,
                threshold: 35
            },

            bravery: {
                level: 0,
                progress: 11,
                threshold: 35
            },

            justice: {
                level: 0,
                progress: 3,
                threshold: 35
            },

            kindness: {
                level: 1,
                progress: 7,
                threshold: 35
            },

            patience: {
                level: 0,
                progress: 3,
                threshold: 35
            },

            integrity: {
                level: 0,
                progress: 2,
                threshold: 35
            },

            perseverance: {
                level: 0,
                progress: 1,
                threshold: 35
            },

            fear: {
                level: 0,
                progress: 2,
                threshold: 35
            },

            hate: {
                level: 0,
                progress: 0,
                threshold: 35
            }
        }
    },

    cadaver: {
        portrait: "images/Player Characters/cadaver portrait.png",
        logo: "images/Player Characters/Cadaver Logo.png",
        profile: {
            race: "Half-Barkora",
            characterClass: "Katachi",
            level: 10,
            age: 19,
            height: "5'4\"",
            weight: "147 lbs.",
            alignment: "Chaotic Good"
        },

        stats: {
            currentHP: 500,
            maxHP: 500,
            lifeForce: 1000,
            attack: { value: 17, cn: 8 },
            defense: { value: 10, cn: 12 },
            energy: { value: 17, cn: 9 },
            stamina: { value: 15, cn: 6 },
            stat5: { name: "Charisma", value: 7, cn: 13 },
            stat6: { name: "Concentration", value: 11, cn: 14 },
            stat7: { name: "Dexterity", value: 15, cn: 7 },
            stat8: { name: "Stealth", value: 10, cn: 10 },
            stat9: { name: "Perception", value: 9, cn: 11 },
            stat10: { name: "Strength", value: 14, cn: 6 },
            stat11: { name: "Intelligence", value: 12, cn: 8 },
            stat12: { name: "Precision", value: 11, cn: 9 }
        },

        skills: [
            { name: "Parkour" },
            { name: "Comedic Relief" }
        ],

        abilities: [
            { name: "Superpower (Wings)" },
            { name: "Elemental Power (Inferno)" },
            { name: "Energy Control" }
        ],

        skillTreePaths: [
            createSkillWebPath("Weapon Proficiency", ["Improves weapon proficiency."]),
            createSkillWebPath("Stealth", ["Provides a Stealth stat boost."]),
            createSkillWebPath("Stamina", ["Provides a Stamina stat boost."]),
            createSkillWebPath("Demonic", ["Helps Cadaver fight the demonic control over his body."]),
            createSkillWebPath("Fire", ["Increases elemental Fire ability damage."]),
            createSkillWebPath("Mobility", ["Improves the Agility stat."])
        ]
    },

    fabian: {
        portrait: "images/Player Characters/Fabian Portrait.png",
        logo: "images/Player Characters/Fabian Logo.png",
        profile: {
            fullName: "Fabian Alfred Ronan Tutorial",
            race: "Fusion (Phasmoton / Globbix)",
            characterClass: "Sorcerer",
            level: 10,
            age: "Unknown",
            height: "Inconsistent",
            weight: "0 lbs",
            alignment: "True Neutral"
        },

        stats: {
            currentHP: 375,
            maxHP: 375,
            lifeForce: 825,
            attack: { value: 2, cn: 16 },
            defense: { value: 29, cn: 3 },
            energy: { value: 8, cn: 5 },
            stamina: { value: 11, cn: 9 },
            stat5: { name: "Intelligence", value: 32, cn: 2 },
            stat6: { name: "Patience", value: 19, cn: 6 },
            stat7: { name: "Focus", value: 10, cn: 10 },
            stat8: { name: "Charisma", value: 14, cn: 7 },
            stat9: { name: "Mental Strength", value: 15, cn: 5 },
            stat10: { name: "Perception", value: 13, cn: 4 },
            stat11: { name: "Dexterity", value: 7, cn: 16 },
            stat12: { name: "Influence", value: 35, cn: 3 }
        },

        skills: [
            { name: "Comedic Relief" },
            { name: "Sense" }
        ],

        abilities: [
            { name: "Telekinesis" },
            { name: "Telepathy" },
            { name: "Superpower (Flow the time of objects)" }
        ],

        skillTreePaths: [
            createSkillWebPath("Multitasking", ["Increases the maximum number of objects Fabian can move simultaneously.", "Current maximum: 3 objects."]),
            createSkillWebPath("Weightlifter", ["Increases the maximum weight of objects Fabian can lift.", "Current maximum: 25 lbs."]),
            createSkillWebPath("Focus", ["Improves his ability to catch objects.", "Improves the speed of moving objects.", "Improves object trajectory and aiming."]),
            createSkillWebPath("Telepathy", ["Improves control over other minds.", "Increases communication distance."]),
            createSkillWebPath("Support", ["Contains the Power Technique called Save Scum.", "When another player fails a CN check, Fabian can assist their action to fix the failure.", "This ability improves through the path."]),
            createSkillWebPath("Psych Boost", ["Grants +1d6 on attack rolls.", "Grants +3 on d20 rolls involving non-attack actions."])
        ],

        personality: [
            "They know everything, but nobody believes them."
        ],

        appearance: [
            "A seafoam cyan, floating glob with miscellaneous colored orbs within the glob."
        ]
    },

    dakon: {
        portrait: "images/Player Characters/Dakon Portrait.png",
        logo: "images/Player Characters/Dakon Logo.png",
        profile: {
            race: "Saiyan / Colossus",
            characterClass: "Brawler",
            level: 10,
            age: 19,
            height: "7'6\"",
            weight: "500 lbs",
            alignment: "Chaotic Neutral"
        },

        stats: {
            currentHP: 562,
            maxHP: 575,
            lifeForce: 1600,
            attack: { value: 15, cn: 7 },
            defense: { value: 15, cn: 9 },
            energy: { value: 25, cn: 8 },
            stamina: { value: 8, cn: 11 },
            stat5: { name: "Intimidation", value: 9, cn: 7 },
            stat6: { name: "Dexterity", value: 10, cn: 9 },
            stat7: { name: "Control", value: 6, cn: 14 },
            stat8: { name: "Patience", value: 8, cn: 13 },
            stat9: { name: "Agility", value: 9, cn: 16 },
            stat10: { name: "Concentration", value: 12, cn: 11 },
            stat11: { name: "Strength", value: 11, cn: 6 },
            stat12: { name: "Anger", value: 14, cn: 10 }
        },

        skills: [
            { name: "Slice and Dice" },
            { name: "Energy Boost" },
            { name: "Powerlift" }
        ],

        abilities: [
            { name: "Superpower (Flight)" },
            { name: "Energy Control" }
        ],

        skillTreePaths: [
            createSkillWebPath("Wrath", ["Becoming angrier increases Dakon's strength.", "Also decreases enemy Defense."]),
            createSkillWebPath("Bulwark", ["Increases Health and Defense."]),
            createSkillWebPath(
                "Ki Control",
                ["Develops proficiency in ki.", "Includes ki weapons, armor, attacks, and techniques."],
                "Additional Ki Control mechanics currently identified:",
                [
                    "Ki charge boost and reduced charge time.",
                    "Ki Battleaxe.",
                    "Ki Bind.",
                    "Ki Armor.",
                    "Negates one-fourth of incoming physical damage.",
                    "Negates one-half of incoming energy damage."
                ]
            ),
            createSkillWebPath("Zenkai", ["When an enemy's power is greater than or equal to Dakon's, he gains twice the XP and recovers faster.", "After experiencing a near-death situation, Dakon receives a small permanent increase in power."]),
            createSkillWebPath("Forms", ["Increases transformation duration and durability.", "Boosts Concentration and Control while transformed."]),
            createSkillWebPath("Divinity", ["Dakon's Zamasu DNA provides a healing factor.", "Progression is milestone-based."])
        ],

        forms: [
            { name: "Ikari/Wrath" }
        ],

        personality: [
            "Quite the gentle giant. He doesn't mean to destroy yet he gets out of control when angered. Just don't get him mad and all hell WON'T break loose..."
        ],

        backstory: [
            "Born the son of a chef, Dakon was made to carry on the legacy of his father's restaurant, The Crunchy Coop. Unfortunately, this was not his destiny. Their restaurant went under, and they sold their child for enough to kickstart it back up. Little did they know who their child's buyer was, for his intentions were to destroy the cosmos. Zamasu had had enough with his failures throughout every universe, so he decided to make his own perfect form. He used his own DNA along with the biomatter of Broly (Z) to fuse into the child's body. Dakon was the ultimate fighter, capable of channeling god ki with immense strength, but world domination was not in his heart. After escaping Zamasu's grasp, he now travels the cosmos in search of his purpose and skills as a culinary artist."
        ]
    },

    specter: {
        portrait: "images/Player Characters/Specter Portrait.png",
        profile: {
            fullName: "Dan Specter",
            race: "Human",
            characterClass: "Sorcerer",
            level: 10,
            age: 20,
            height: "6'0\"",
            weight: "180",
            alignment: "Lawful Neutral"
        },

        stats: {
            currentHP: 315,
            maxHP: 315,
            lifeForce: 1295,
            attack: { value: 13, cn: 7 },
            defense: { value: 10, cn: 12 },
            energy: { value: 16, cn: 11 },
            stamina: { value: 20, cn: 12 },
            stat5: { name: "Mana", value: 35, cn: 3 },
            stat6: { name: "Perception", value: 20, cn: 8 },
            stat7: { name: "Agility", value: 15, cn: 7 },
            stat8: { name: "Concentration", value: 15, cn: 10 },
            stat9: { name: "Intelligence", value: 16, cn: 6 },
            stat10: { name: "Stealth", value: 12, cn: 9 },
            stat11: { name: "Persuasion", value: 10, cn: 12 },
            stat12: { name: "Dexterity", value: 11, cn: 8 }
        },

        skills: [
            { name: "Sense" },
            { name: "Energy Boost" }
        ],

        abilities: [
            { name: "Energy Control" },
            { name: "Telekinesis" },
            { name: "Power Hungry (copy)" }
        ],

        skillTreePaths: [
            createSkillWebPath("Condense", ["Focuses mana into hardened energy for different techniques."]),
            createSkillWebPath("Remaster", ["Adapts current energy to previous mana capabilities and spells."]),
            createSkillWebPath("Spellcarve", ["Uses Power Hungry to adapt techniques into usable mana spells."]),
            createSkillWebPath("Concentration", ["Provides a Concentration stat boost."]),
            createSkillWebPath("Agility", ["Provides an Agility stat boost."]),
            createSkillWebPath("Defense", ["Provides a Defense stat boost."])
        ]
    },

    zepakui: {
        portrait: "images/Player Characters/Zekapui Portrait.png",
        logo: "images/Player Characters/Zepakui Logo.png",
        profile: {
            race: "Ancient Saiyan",
            characterClass: "Brawler / Platformer",
            level: 5,
            age: 20,
            height: "5'7\"",
            weight: "150 lbs",
            alignment: "Chaotic Good"
        },

        stats: {
            currentHP: 500,
            maxHP: 500,
            lifeForce: 1000,
            attack: { value: 19, cn: 8 },
            defense: { value: 7, cn: 15 },
            energy: { value: 14, cn: 9 },
            stamina: { value: 9, cn: 12 },
            stat5: { name: "Perception", value: 12, cn: 10 },
            stat6: { name: "Concentration", value: 8, cn: 14 },
            stat7: { name: "Adaptation", value: 26, cn: 6 },
            stat8: { name: "Agility", value: 24, cn: 5 },
            stat9: { name: "Instinct", value: 22, cn: 7 },
            stat10: { name: "Intelligence", value: 10, cn: 11 },
            stat11: { name: "Stealth", value: 5, cn: 14 },
            stat12: { name: "Control", value: 6, cn: 16 }
        },

        skills: [
            { name: "Sense" },
            { name: "Energy Boost" },
            { name: "Creativity" }
        ],

        abilities: [
            { name: "Superpower (Monkey See, Monkey Do)" },
            { name: "Power Hungry (Copy)" }
        ],

        skillTreePaths: [
            createSkillWebPath("Copy Storage (Energy)", ["Focuses on storing copied Energy abilities."]),
            createSkillWebPath("Copy Storage (Physical)", ["Focuses on storing copied Physical abilities."]),
            createSkillWebPath("Ki Control", ["Focuses on energy adaptation and ki knowledge."]),
            createSkillWebPath("Spirit Control", ["Includes spirit fission, stealing ki, healing, and related abilities."]),
            createSkillWebPath("Instinct", ["Improves Zepakui's reflexes."]),
            createSkillWebPath("Creativity", ["Focuses on combining abilities and creating combos."])
        ]
    },

    "orion-orvesta": {
        portrait: "images/Player Characters/Orion With Jacket.png",
        portraits: [
            "images/Player Characters/Orion With Jacket.png",
            "images/Player Characters/Orion no Jacket.png"
        ],
        profile: {
            race: "Half Vampire",
            characterClass: "Sorcerer",
            level: 10,
            age: 18,
            height: "6'5\"",
            weight: "238 lbs",
            alignment: "Chaotic Good"
        },

        stats: {
            currentHP: 462,
            maxHP: 475,
            lifeForce: 1500,
            attack: { value: 9, cn: 7 },
            defense: { value: 7, cn: 12 },
            energy: { value: 12, cn: 10 },
            stamina: { value: 6, cn: 14 },
            stat5: { name: "Charisma", value: 35, cn: 2 },
            stat6: { name: "Luck", value: 25, cn: 5 },
            stat7: { name: "Perception", value: 17, cn: 8 },
            stat8: { name: "Street Smarts", value: 19, cn: 6 },
            stat9: { name: "Concentration", value: 2, cn: 3 },
            stat10: { name: "Agility", value: 12, cn: 9 },
            stat11: { name: "Determination", value: 12, cn: 10 },
            stat12: { name: "Dexterity", value: 7, cn: 16 }
        },

        skills: [
            { name: "Comedic Relief" },
            { name: "Parkour" },
            { name: "Sense" }
        ],

        abilities: [
            { name: "Energy Control" },
            { name: "Power Hungry (steal)" }
        ],

        skillTreePaths: [
            createSkillWebPath("Hamon", ["Provides an Energy stat increase."]),
            createSkillWebPath("Control", ["Provides a Concentration stat increase."]),
            createSkillWebPath("Stand", ["Unlocks Orion's Stand and its capabilities."]),
            createSkillWebPath("Genetics", ["Increases the amount of DNA Orion can copy."]),
            createSkillWebPath("Sunlight", ["Allows Orion to absorb energy from the sun and use it to fuel Hamon."]),
            createSkillWebPath("Vampirism", ["Gradually unlocks additional vampire techniques."])
        ],

        skillTreeDevelopmentNotes: [
            {
                title: "Current",
                description: "Allows Orion to control the positive and negative aspects of his Hamon energy. Its exact placement within the six paths has not yet been determined."
            }
        ]
    }
};
