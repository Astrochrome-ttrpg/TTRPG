function createSkillWebPath(name, descriptions, {
    unlocks = [],
    progress = [],
    developmentNotesTitle = "",
    developmentNotes = []
} = {}) {
    return {
        name,
        descriptions,
        unlocks,
        progress,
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
        player: "Dom",
        accent: "#FFA7FE",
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
        temporaryLink: {
            label: "Original Zepakui Sheet",
            url: "https://docs.google.com/presentation/d/16qleP3dUnuKHBJT8zq36qw30Hq5jxNJGNTdGuGW0xQ4/edit?usp=sharing"
        }
    }
];



window.characterDetails = {
    apollo: {
        portrait: "images/Player Characters/Apollo Portrait.png",
        portraits: [
            { src: "images/Player Characters/Apollo Portrait.png" },
            { src: "images/Player Characters/Apollo Portrait 2.png", label: "Determination Form" }
        ],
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
            createSkillWebPath("Fortitude", ["Improves Soul Energy control and output."], {
                unlocks: [
                    { name: "Energy Regulation", description: "Improves Apollo's ability to control and regulate his Soul Energy output. (+1 on d20 rolls that involve soul traits)", rollModifier: "+1 on d20 rolls involving Soul Traits." },
                    { name: "Multi Trait Activation", description: "Allows Apollo to use two different Soul Traits within the same turn." },
                    { name: "Output Precision", description: "Allows Apollo to adjust the amount of Soul Energy output more precisely when using his traits. (+3 on d20 rolls involving energy)", rollModifier: "+3 on d20 rolls involving energy." },
                    { name: "Soul Attack", description: "Gives +1d6 on soul energy attacks.", rollModifier: "Gives +1d6 on soul energy attacks." },
                    { name: "Multi Trait Mastery", description: "Further expands Apollo's ability to utilize multiple Soul Traits within a single turn. (+5 on d20 rolls when using 3 or more traits in a turn)", rollModifier: "+5 on d20 rolls when using three or more Soul Traits in one turn." }
                ]
            }),
            createSkillWebPath("Defense", ["Provides a Defense stat boost."], {
                unlocks: [
                    { name: "Defense Boost I", description: "+2 Defense stat.", statBoosts: { defense: 2 } },
                    { name: "Defense Boost II", description: "+2 Defense stat. Gain +2 to d20 rolls when blocking incoming attacks.", rollModifier: "Gain +2 to d20 rolls when blocking incoming attacks.", statBoosts: { defense: 2 } },
                    { name: "Defense Boost III", description: "+2 Defense stat. Gain +2 to d20 rolls when deflecting projectile attacks.", rollModifier: "Gain +2 to d20 rolls when deflecting projectile attacks.", statBoosts: { defense: 2 } },
                    { name: "Defense Boost IV", description: "+3 Defense stat. Gain +3 to d20 rolls when bracing against strong attacks.", rollModifier: "Gain +3 to d20 rolls when bracing against strong attacks.", statBoosts: { defense: 3 } },
                    { name: "Defense Boost V", description: "+3 Defense stat. Gain an additional +3 to d20 rolls when blocking, deflecting, or bracing.", rollModifier: "Gain an additional +3 to d20 rolls when blocking, deflecting, or bracing.", statBoosts: { defense: 3 } }
                ]
            }),
            createSkillWebPath("Health", ["Increases the Health stat.", "Also slightly increases healing."], {
                unlocks: [
                    { name: "Health Boost I", description: "+10 Health.", statBoosts: { currentHP: 10, maxHP: 10 } },
                    { name: "Health Boost II", description: "+10 Health. Gain +2 to healing received.", statBoosts: { currentHP: 10, maxHP: 10 } },
                    { name: "Health Boost III", description: "+20 Health. Gain +2 to d20 rolls involving healing yourself/others.", rollModifier: "Gain +2 to d20 rolls involving healing yourself/others.", statBoosts: { currentHP: 20, maxHP: 20 } },
                    { name: "Health Boost IV", description: "+20 Health. Gain an additional +25hp when being healed.", statBoosts: { currentHP: 20, maxHP: 20 } },
                    { name: "Health Boost V", description: "+50 Health. Gain an additional +5 to d20 rolls involving healing yourself/others.", rollModifier: "Gain an additional +5 to d20 rolls involving healing yourself/others.", statBoosts: { currentHP: 50, maxHP: 50 } }
                ]
            }),
            createSkillWebPath("Stamina", ["Provides a Stamina stat boost."], {
                unlocks: [
                    { name: "Stamina Boost I", description: "+2 Stamina stat.", statBoosts: { stamina: 2 } },
                    { name: "Stamina Boost II", description: "+2 Stamina stat. Reduce time needed to recover after battles.", statBoosts: { stamina: 2 } },
                    { name: "Stamina Boost III", description: "+2 Stamina stat. Improve energy recovery between encounters.", statBoosts: { stamina: 2 } },
                    { name: "Stamina Boost IV", description: "+3 Stamina stat. Reduce the energy cost of sustained actions.", statBoosts: { stamina: 3 } },
                    { name: "Stamina Boost V", description: "+3 Stamina stat. Further improve energy recovery and resistance to exhaustion.", statBoosts: { stamina: 3 } }
                ]
            }),
            createSkillWebPath("Strength", ["Provides an Attack stat boost.", "Increases Soul Energy damage."], {
                unlocks: [
                    { name: "Strength Boost I", description: "+2 Attack stat.", statBoosts: { attack: 2 } },
                    { name: "Strength Boost II", description: "+2 Attack stat. Gain +1d6 damage to all physical attacks.", rollModifier: "Gain +1d6 damage to all physical attacks.", statBoosts: { attack: 2 } },
                    { name: "Strength Boost III", description: "+2 Attack stat. Gain +1d6 damage to all Soul Energy attacks.", rollModifier: "Gain +1d6 damage to all Soul Energy attacks.", statBoosts: { attack: 2 } },
                    { name: "Strength Boost IV", description: "+3 Attack stat. Gain an additional +1 on d20 attacking rolls.", rollModifier: "Gain an additional +1 on d20 attacking rolls.", statBoosts: { attack: 3 } },
                    { name: "Strength Boost V", description: "+3 Attack stat. +1d6 to Base DMG.", rollModifier: "+1d6 to Base DMG.", statBoosts: { attack: 3, baseDamageD6: 1 } }
                ]
            }),
            createSkillWebPath("Animosity", ["Helps the Hate stat become easier to obtain."], {
                unlocks: [
                    { name: "Growing Resentment", description: "Reduce the Hate trait's unlock CN from 99 to 95.", hateCN: 95 },
                    { name: "Deepening Grudge", description: "Reduce the Hate trait's unlock CN from 95 to 90.", hateCN: 90 },
                    { name: "Lingering Hatred", description: "Reduce the XP required per Hate level from 35 to 30.", hateThreshold: 30 },
                    { name: "Unforgiving Nature", description: "Reduce the Hate trait's unlock CN from 90 to 85. Get +5 on rolls when using Hate-based attacks.", rollModifier: "+5 on rolls when using Hate-based attacks.", hateCN: 85 },
                    { name: "Pure Animosity", description: "Reduce the Hate trait's unlock CN from 85 to 80. Gain an additional +1d6 damage when using Hate-based attacks.", rollModifier: "Gain an additional +1d6 damage when using Hate-based attacks.", hateCN: 80 }
                ]
            })
        ],

        forms: [
            { id: "determination", name: "Determination Form", description: "Apollo's established Determination-based form.", cnOverrides: { determination: 1 }, bonusActions: 1 }
        ],

        inventory: {
            weaponArt: {
                title: "Soul Energy Weapons",
                src: "images/Player Characters/Apollo Soul Energy Weapons.png",
                alt: "Seven color-coded Soul Energy weapon forms, shown in order from Determination through Perseverance"
            }
        },

        characterOST: [
            {
                group: "Battle theme",
                tracks: [
                    { title: "Glitchtale OST - Vantablack [Gaster's Theme]", url: "https://www.youtube.com/watch?v=dHG3OcwzRGo", viewableOnSite: true }
                ]
            },
            {
                group: "Heavy use of Hate or Fear",
                tracks: [
                    { title: "Glitchtale (S2) - Ascended | amella Original", url: "https://www.youtube.com/watch?v=syYeU1JNUT0", viewableOnSite: true }
                ]
            }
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
                cn: 4,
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
                cn: 99,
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
            stat7: { name: "Agility", value: 15, cn: 7 },
            stat8: { name: "Stealth", value: 10, cn: 10 },
            stat9: { name: "Perception", value: 9, cn: 11 },
            stat10: { name: "Strength", value: 14, cn: 6 },
            stat11: { name: "Intelligence", value: 12, cn: 8 },
            stat12: { name: "Precision", value: 11, cn: 9 }
        },

        skills: [
            { name: "Parkour", description: "Improves mobility and agility through environments." },
            { name: "Comedic Relief", description: "Leads to more charm and funnier situations." }
        ],

        abilities: [
            { name: "Superpower (Wings)", description: "Wings that allow the user to fly and separate feathers that return back to the wings." },
            { name: "Elemental Power (Inferno)", description: "Fire energy that can be manipulated in many ways." },
            { name: "Energy Control", description: "Higher concentration and power output of energy." }
        ],

        forms: [
            { id: "demon-possessed", name: "Demon Possessed Form", cnOverrides: { attack: 4 }, baseDamageD6: 1 }
        ],

        characterOST: [
            {
                group: "Normal theme",
                tracks: [
                    {
                        title: "Captain Jack Sparrow's theme, but even drunkier",
                        url: "https://youtube.com/watch?v=8WKTOXKI8qk&is=6obFTQek_IwbRhLr",
                        viewableOnSite: false
                    }
                ]
            },
            {
                group: "Battle theme",
                tracks: [
                    {
                        title: "Oricadia - THE KING IN YELLOW (Official Music Video) [Searching For A World That Doesn’t Exist]",
                        url: "https://youtube.com/watch?v=4KxeRMQA1UY&is=SZc2S4wFM1pV5KkY",
                        viewableOnSite: true
                    }
                ]
            }
        ],

        skillTreePaths: [
            createSkillWebPath("Weapon Proficiency", ["Improves weapon proficiency."], {
                unlocks: [
                    { name: "Weapon Training I", description: "+3 on melee weapon based attack rolls.", rollModifier: "+3 on melee weapon based attack rolls." },
                    { name: "Weapon Training II", description: "Gain +2 on d20 rolls when attacking with weapons.", rollModifier: "Gain +2 on d20 rolls when attacking with weapons." },
                    { name: "Weapon Training III", description: "Improve weapon handling and combat versatility. +5 to d20 rolls when using a weapon.", rollModifier: "+5 to d20 rolls when using a weapon." },
                    { name: "Weapon Training IV", description: "Gain 1d6 when attacking using a weapon.", rollModifier: "+1d6 when attacking with a weapon." },
                    { name: "Weapon Mastery", description: "+5 on d20 rolls with weapons and +1d6 on weapon attack rolls.", rollModifier: "+5 on d20 rolls with weapons and +1d6 on weapon attack rolls." }
                ]
            }),
            createSkillWebPath("Stealth", ["Provides a Stealth stat boost."], {
                unlocks: [
                    { name: "Stealth Boost I", description: "+2 Stealth stat.", statBoosts: { stealth: 2 } },
                    { name: "Stealth Boost II", description: "+2 Stealth stat. Gain a +2 bonus to d20 rolls when sneaking.", rollModifier: "Gain a +2 bonus to d20 rolls when sneaking.", statBoosts: { stealth: 2 } },
                    { name: "Stealth Boost III", description: "+2 Stealth stat. Become harder to detect while stationary or hiding. -5 on enemy perception rolls.", rollModifier: "Enemies take −5 on Perception rolls while Cadaver is stationary or hiding.", statBoosts: { stealth: 2 } },
                    { name: "Stealth Boost IV", description: "+3 Stealth stat. Gain +3 to d20 rolls when avoiding detection.", rollModifier: "Gain +3 to d20 rolls when avoiding detection.", statBoosts: { stealth: 3 } },
                    { name: "Stealth Boost V", description: "+3 Stealth stat. Lower Stealth CN to 2.", statBoosts: { stealth: 3 }, statCNs: { stealth: 2 } }
                ]
            }),
            createSkillWebPath("Stamina", ["Provides a Stamina stat boost."], {
                unlocks: [
                    { name: "Stamina Boost I", description: "+1 Stamina stat.", statBoosts: { stamina: 1 } },
                    { name: "Stamina Boost II", description: "+2 Stamina stat. Reduce time needed to recover after battles.", statBoosts: { stamina: 2 } },
                    { name: "Stamina Boost III", description: "+2 Stamina stat. Improve energy recovery between encounters.", statBoosts: { stamina: 2 } },
                    { name: "Stamina Boost IV", description: "+3 Stamina stat. Short rests recover a bit of health.", statBoosts: { stamina: 3 } },
                    { name: "Stamina Boost V", description: "+3 Stamina stat. Gain a bonus action during each battle.", statBoosts: { stamina: 3 } }
                ]
            }),
            createSkillWebPath("Demonic", ["Helps Cadaver fight the demonic control over his body."], {
                unlocks: [
                    { name: "Demonic Resistance I", description: "Gain +2 to d20 rolls when resisting demonic influence or possession.", rollModifier: "Gain +2 to d20 rolls when resisting demonic influence or possession." },
                    { name: "Demonic Resistance II", description: "Gain +3 to d20 rolls when resisting demonic control. Reduce the effectiveness of demonic attempts to manipulate Cadaver's body.", rollModifier: "Gain +3 to d20 rolls when resisting demonic control." },
                    { name: "Demonic Adaptation", description: "Cadaver becomes more accustomed to the demonic energy within him, allowing him to consciously use it without immediately being influenced by its owner." },
                    { name: "Demonic Proficiency", description: "Gain the ability to channel demonic energy into attacks. Gain +1d6 damage when using demonic energy offensively.", rollModifier: "Gain +1d6 damage when using demonic energy offensively." },
                    { name: "Demonic Mastery", description: "Cadaver gains greater ownership over the demonic energy within him, significantly improving his resistance to possession and allowing him to use demonic techniques without relying on the demon's cooperation." }
                ]
            }),
            createSkillWebPath("Fire", ["Increases elemental Fire ability damage."], {
                unlocks: [
                    { name: "Fire Boost I", description: "Gain +1d6 damage when using fire-based attacks.", rollModifier: "Gain +1d6 damage when using fire-based attacks." },
                    { name: "Fire Boost II", description: "Increase the range of fire-based attacks and techniques." },
                    { name: "Fire Beam", description: "Unlock the ability to fire concentrated beams of fire energy." },
                    { name: "Fire Shield", description: "Unlock the ability to create shields of fire energy for defensive purposes." },
                    { name: "Fire Mastery", description: "Gain +1d6 for all fire attacks and +5 on all d20 rolls involving fire.", rollModifier: "Gain +1d6 for all fire attacks and +5 on all d20 rolls involving fire." }
                ]
            }),
            createSkillWebPath("Mobility", ["Improves the Agility stat."], {
                unlocks: [
                    { name: "Mobility Boost I", description: "+1 Agility stat.", statBoosts: { agility: 1 } },
                    { name: "Mobility Boost II", description: "+2 Agility stat. Gain +2 to d20 rolls when dodging attacks.", rollModifier: "Gain +2 to d20 rolls when dodging attacks.", statBoosts: { agility: 2 } },
                    { name: "Mobility Boost III", description: "+2 Agility stat. Gain +3 to d20 rolls when performing aerial maneuvers.", rollModifier: "Gain +3 to d20 rolls when performing aerial maneuvers.", statBoosts: { agility: 2 } },
                    { name: "Mobility Boost IV", description: "+3 Agility stat. Gain an additional +3 to d20 rolls when dodging attacks.", rollModifier: "Gain an additional +3 to d20 rolls when dodging attacks.", statBoosts: { agility: 3 } },
                    { name: "Mobility Boost V", description: "+3 Agility stat. Gain an additional +5 to d20 rolls when moving quickly.", rollModifier: "Gain an additional +5 to d20 rolls when moving quickly.", statBoosts: { agility: 3 } }
                ]
            })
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
            { name: "Comedic Relief", description: "Influence, Charisma, and Charm." },
            { name: "Sense", description: "Better perception of surroundings." }
        ],

        abilities: [
            { name: "Telekinesis", description: "Move objects with mind." },
            { name: "Telepathy", description: "Speak to others with your mind." },
            { name: "Superpower (Flow the time of objects)", description: "Control the speed of which objects move using your mind." }
        ],

        skillTreePaths: [
            createSkillWebPath("Multitasking", ["Increases the maximum number of objects Fabian can move simultaneously."], {
                progress: [{ key: "maximum", base: 3, prefix: "Current maximum: ", suffix: " objects." }],
                unlocks: [
                    { name: "Multitasking I", description: "Increase the maximum number of simultaneously controlled objects from 3 to 4.", progressValues: { maximum: 4 } },
                    { name: "Multitasking II", description: "Increase the maximum to 5 objects.", progressValues: { maximum: 5 } },
                    { name: "Multitasking III", description: "Increase the maximum to 6 objects.", progressValues: { maximum: 6 } },
                    { name: "Multitasking IV", description: "Increase the maximum to 7 objects.", progressValues: { maximum: 7 } },
                    { name: "Multitasking V", description: "Increase the maximum to 8 objects.", progressValues: { maximum: 8 } }
                ]
            }),
            createSkillWebPath("Weightlifter", ["Increases the maximum weight of objects Fabian can lift."], {
                progress: [{ key: "maximum", base: 25, prefix: "Current maximum: ", suffix: " lbs." }],
                unlocks: [
                    { name: "Weightlifter I", description: "Increase maximum lifting capacity from 25 lbs to 100 lbs. Gain +2 Mental Strength.", statBoosts: { "mental strength": 2 }, progressValues: { maximum: 100 } },
                    { name: "Weightlifter II", description: "Increase maximum lifting capacity to 200 lbs. Gain +2 Mental Strength.", statBoosts: { "mental strength": 2 }, progressValues: { maximum: 200 } },
                    { name: "Weightlifter III", description: "Increase maximum lifting capacity to 300 lbs. Gain +2 Mental Strength. Gain +2 to d20 rolls involving Mental Strength.", rollModifier: "Gain +2 to d20 rolls involving Mental Strength.", statBoosts: { "mental strength": 2 }, progressValues: { maximum: 300 } },
                    { name: "Weightlifter IV", description: "Increase maximum lifting capacity to 400 lbs. Gain +3 to d20 rolls involving Mental Strength.", rollModifier: "Gain +3 to d20 rolls involving Mental Strength.", progressValues: { maximum: 400 } },
                    { name: "Weightlifter V", description: "Increase maximum lifting capacity to 500 lbs. Gain +5 to d20 rolls involving Mental Strength.", rollModifier: "Gain +5 to d20 rolls involving Mental Strength.", progressValues: { maximum: 500 } }
                ]
            }),
            createSkillWebPath("Focus", ["Improves his ability to catch objects.", "Improves the speed of moving objects.", "Improves object trajectory and aiming."], {
                unlocks: [
                    { name: "Quick Catch", description: "Improve Fabian's ability to catch incoming objects using telekinesis. Gain +2 to d20 rolls when catching objects.", rollModifier: "Gain +2 to d20 rolls when catching objects." },
                    { name: "Accelerated Projection", description: "Improve the speed at which Fabian can launch and propel objects." },
                    { name: "Trajectory Control", description: "Gain the ability to adjust an object's trajectory while it is already moving." },
                    { name: "Precision Targeting", description: "Gain +3 to d20 rolls when aiming and directing telekinetically controlled objects.", rollModifier: "Gain +3 to d20 rolls when aiming and directing telekinetically controlled objects." },
                    { name: "Masterful Focus", description: "Gain +5 to d20 rolls involving telekinetic object manipulation, catching, and trajectory control.", rollModifier: "Gain +5 to d20 rolls involving telekinetic object manipulation, catching, and trajectory control." }
                ]
            }),
            createSkillWebPath("Telepathy", ["Improves control over other minds.", "Increases communication distance."], {
                unlocks: [
                    { name: "Telepathic Range I", description: "Increase the distance over which Fabian can communicate telepathically." },
                    { name: "Mental Clarity", description: "Improve the clarity and reliability of telepathic communication." },
                    { name: "Telepathic Influence", description: "Improve Fabian's ability to influence and control other minds." },
                    { name: "Telepathic Range II", description: "Further increase the distance over which Fabian can communicate telepathically." },
                    { name: "Mental Mastery", description: "Greatly improve Fabian's ability to communicate with and exert telepathic control over others." }
                ]
            }),
            createSkillWebPath("Support", ["Save Scum lets Fabian assist another player after a failed CN check."], {
                progress: [{
                    key: "bonus", prefix: "Current Save Scum bonus: +", suffix: ".",
                    rollLabel: "Save Scum", rollSuffix: " to the assisted player’s failed d20 roll."
                }],
                unlocks: [
                    { name: "Save Scum I", description: "Gain +2 to the assisted player's failed d20 roll when using Save Scum.", progressValues: { bonus: 2 } },
                    { name: "Save Scum II", description: "Increase the assistance bonus to +3.", progressValues: { bonus: 3 } },
                    { name: "Save Scum III", description: "Increase the assistance bonus to +4.", progressValues: { bonus: 4 } },
                    { name: "Save Scum IV", description: "Increase the assistance bonus to +5.", progressValues: { bonus: 5 } },
                    { name: "Save Scum V", description: "Increase the assistance bonus to +6.", progressValues: { bonus: 6 } }
                ]
            }),
            createSkillWebPath("Psych Boost", ["Grants +1d6 on attack rolls and +3 on non-attack d20 rolls when using psychic abilities."], {
                unlocks: [
                    { name: "Psych Boost I", description: "Gain +1d6 to attack rolls and +3 to non-attack d20 rolls when using psychic abilities.", rollModifier: "+1d6 to psychic attack rolls and +3 to non-attack d20 rolls using psychic abilities." },
                    { name: "Psych Boost II", description: "Improve psychic attack rolls by an additional +1d6.", rollModifier: "Improve psychic attack rolls by an additional +1d6." },
                    { name: "Psych Boost III", description: "Gain an additional +2 to non-attack d20 rolls when using psychic abilities.", rollModifier: "Gain an additional +2 to non-attack d20 rolls when using psychic abilities." },
                    { name: "Psych Boost IV", description: "Improve psychic attack rolls by another +1d6.", rollModifier: "Improve psychic attack rolls by another +1d6." },
                    { name: "Psych Boost V", description: "Gain an additional +3 to non-attack d20 rolls when using psychic abilities.", rollModifier: "Gain an additional +3 to non-attack d20 rolls when using psychic abilities." }
                ]
            })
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
            { name: "Slice and Dice", description: "The skill of using bladed weaponry." },
            { name: "Energy Boost", description: "Higher energy output." },
            { name: "Powerlift", description: "Strength and power." }
        ],

        abilities: [
            { name: "Superpower (Flight)", description: "The ability to fly using ki." },
            { name: "Energy Control", description: "Higher concentration and power output of energy." }
        ],

        skillTreePaths: [
            createSkillWebPath("Wrath", ["Anger increases Dakon's strength and reduces enemy Defense."], {
                unlocks: [
                    { name: "Wrath Boost I", description: "Gain +2 Attack while affected by Wrath." },
                    { name: "Intimidating Presence", description: "Enemies facing Dakon while he is enraged suffer -2 Defense." },
                    { name: "Wrath Boost II", description: "Gain an additional +2 Attack while affected by Wrath." },
                    { name: "Overwhelming Rage", description: "Enemies facing Dakon while he is enraged suffer an additional -2 Defense." },
                    { name: "Unrestrained Wrath", description: "Gain +1d6 damage while enraged.", rollModifier: "Gain +1d6 damage while enraged." }
                ]
            }),
            createSkillWebPath("Bulwark", ["Increases Health and Defense."], {
                unlocks: [
                    { name: "Health Boost I", description: "+20 Max Health.", statBoosts: { maxHP: 20 } },
                    { name: "Defense Boost I", description: "+2 Defense stat.", statBoosts: { defense: 2 } },
                    { name: "Health Boost II", description: "+20 Max Health.", statBoosts: { maxHP: 20 } },
                    { name: "Defense Boost II", description: "+3 Defense stat.", statBoosts: { defense: 3 } },
                    { name: "Unbreakable", description: "+30 Max Health and +2 Defense stat.", statBoosts: { maxHP: 30, defense: 2 } }
                ]
            }),
            createSkillWebPath(
                "Ki Control",
                ["Develops proficiency in ki.", "Includes ki weapons, armor, attacks, and techniques."],
                {
                    developmentNotesTitle: "Additional Ki Control mechanics",
                    developmentNotes: ["Ki Bind."],
                    unlocks: [
                        { name: "Ki Charging", description: "Improve the amount of ki Dakon can charge and reduce the time needed to charge it." },
                        { name: "Ki Battleaxe", description: "Unlock the ability to form a battleaxe out of ki." },
                        { name: "Ki Proficiency", description: "Improve Dakon's ability to manipulate and control ki, allowing him to shape and direct it more freely." },
                        { name: "Ki Armor", description: "Form protective ki armor that negates one-fourth of incoming physical damage." },
                        { name: "Ki Mastery", description: "Improve ki control and unlock the ability to negate one-half of incoming energy damage." }
                    ]
                }
            ),
            createSkillWebPath("Zenkai", ["Dakon gains double XP and recovers faster against equal or stronger enemies.", "Near-death experiences can permanently increase his power."], {
                unlocks: [
                    { name: "Zenkai Potential", description: "When fighting an opponent equal to or stronger than Dakon, gain double EXP." },
                    { name: "Rapid Recovery", description: "Recover from battles more quickly after fighting stronger opponents." },
                    { name: "Near-Death Growth", description: "After recovering from a near-death experience, permanently gain +1d6 Base DMG.", rollModifier: "After recovering from a near-death experience, permanently gain +1d6 Base DMG." },
                    { name: "Saiyan Adaptation", description: "When Zenkai happens, permanently gain +3 on all d20 rolls.", rollModifier: "When Zenkai happens, permanently gain +3 on all d20 rolls." },
                    { name: "Limitless Potential", description: "After a Zenkai boost, gain +10 Max Health and +2 on d20 rolls.", rollModifier: "+2 on d20 rolls after a Zenkai boost." }
                ]
            }),
            createSkillWebPath("Forms", ["Increases transformation duration and durability.", "Boosts Concentration and Control while transformed."], {
                unlocks: [
                    { name: "Form Stability I", description: "Increase the amount of time Dakon can remain transformed." },
                    { name: "Form Durability I", description: "Improve the durability of Dakon's transformations." },
                    { name: "Concentration Boost", description: "+2 Concentration while transformed." },
                    { name: "Control Boost", description: "+2 Control while transformed." },
                    { name: "Form Mastery", description: "Further increase transformation duration and durability." }
                ]
            }),
            createSkillWebPath("Divinity", ["Dakon's Zamasu DNA provides a healing factor.", "Progression is milestone-based."], {
                unlocks: [
                    { name: "Divine Recovery I", description: "Unlock a healing factor that restores 1d6 Health when activated. CN: 15.", rollModifier: "Restore 1d6 HP when activating the healing factor. CN 15.", rollModifierGroup: "healing-dice" },
                    { name: "Divine Recovery II", description: "+2 on d20 rolls when activating the healing factor.", rollModifier: "+2 on d20 rolls when activating the healing factor." },
                    { name: "Divine Recovery III", description: "Increase healing to 2d6 Health when activated.", rollModifier: "Healing factor restores 2d6 HP when activated.", rollModifierGroup: "healing-dice" },
                    { name: "Divine Recovery IV", description: "+3 on d20 rolls when activating the healing factor.", rollModifier: "+3 on d20 rolls when activating the healing factor." },
                    { name: "Divine Regeneration", description: "Reach the full potential of Dakon's Zamasu DNA, restoring 3d6 Health when activated.", rollModifier: "Healing factor restores 3d6 HP when activated.", rollModifierGroup: "healing-dice" }
                ]
            })
        ],

        forms: [
            { id: "ozaru", name: "Oozaru/Great Ape", baseDamageD6: 1, healthBonus: 100, height: "50 ft" },
            { id: "ikari", name: "Ikari/Wrath", baseDamageD6: 1, cnOverrides: { anger: 5 } }
        ],

        characterOST: [
            {
                group: "Living for himself, forsaking divinity, and being freed from bondage",
                tracks: [
                    { title: "Headed for Disaster", url: "https://youtu.be/UNJPqUDgypY?si=CEwdj_5oc23VV7UW", viewableOnSite: false },
                    { title: "Currents - Making Circles (Lyrics)", url: "https://youtu.be/kfHNsCvYdoo?si=XuEDtL5KVYgqM7BF", viewableOnSite: false },
                    { title: "Breaking Benjamin - Close to Heaven (Lyrics)", url: "https://youtu.be/nYSM56rOOJE?si=xiXWpWGW65_6ssp_", viewableOnSite: false },
                    { title: "Linkin Park - Somewhere I Belong / Lyrics", url: "https://www.youtube.com/watch?v=7G4XbaFuYXk", viewableOnSite: false }
                ]
            },
            {
                group: "Unyielding strength, impending wrath, and fighting spirit",
                tracks: [
                    { title: 'Dragon Ball Super: Beerus - Full Opening "Onogami" by MEGATERA・ZERO (Lyrics)', url: "https://www.youtube.com/watch?v=5ern774wJrQ", viewableOnSite: false },
                    { title: "Super Street Fighter IV - Volcanic Rim Stage (Oceania)", url: "https://www.youtube.com/watch?v=pHlhcqctS9Y", viewableOnSite: true },
                    { title: "Find Your Flame", url: "https://www.youtube.com/watch?v=4gzIL8_G4Xs", viewableOnSite: true }
                ]
            },
            {
                group: "Absolute wrath and titan-like strength",
                tracks: [
                    { title: "Hiroyuki Sawano Attack on Titan suite ''ətˈæk 0N tάɪtn'' (Epic Cut)", url: "https://www.youtube.com/watch?v=TQ4M8KCyCS4", viewableOnSite: false },
                    { title: "Attack On Titan - Vogel im Käfig OST HD (Epic Battle Version)", url: "https://www.youtube.com/watch?v=8wgRoEE2e30", viewableOnSite: false }
                ]
            }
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
        logo: "images/Player Characters/Specter Logo.svg",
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
            { name: "Sense", description: "Better perception of surroundings." },
            { name: "Energy Boost", description: "Higher energy output." }
        ],

        abilities: [
            { name: "Energy Control", description: "Higher concentration and power output of energy." },
            { name: "Telekinesis", description: "Move objects using mana." },
            { name: "Power Hungry (Copy)", description: "Observe and copy techniques, then convert them to spells." }
        ],

        forms: [
            {
                id: "mana-overflow", name: "Mana Overflow", requiredSkill: "2-3", concentrationCN: 10,
                healthBonus: 85, baseDamageD6: 1, d20Bonus: 5,
                cnOverrides: { attack: 5, defense: 5, energy: 5, stamina: 5 }
            }
        ],

        skillTreePaths: [
            createSkillWebPath("Condense", ["Focuses mana into hardened energy for different techniques."], {
                unlocks: [
                    { name: "Mana Condensation I", description: "Unlock the ability to condense mana into hardened energy for offensive and defensive techniques." },
                    { name: "Reinforced Mana", description: "Improve the durability and strength of condensed mana, making it more effective for blocking and defending against attacks. Gain +2 to defensive d20 rolls using condensed mana and +1d6 damage to condensed mana attacks.", rollModifier: "Gain +2 to defensive d20 rolls using condensed mana and +1d6 damage to condensed mana attacks." },
                    { name: "Mana Shaping", description: "Improve the ability to shape condensed mana into different forms, including weapons, shields, and other constructs. Gain +2 to d20 rolls when shaping and manipulating condensed mana.", rollModifier: "Gain +2 to d20 rolls when shaping and manipulating condensed mana." },
                    { name: "Advanced Condensation", description: "Improve the density and effectiveness of condensed mana. Gain +1d6 damage to condensed mana attacks and +3 to d20 rolls when creating or maintaining condensed mana constructs.", rollModifier: "Gain +1d6 damage to condensed mana attacks and +3 to d20 rolls when creating or maintaining condensed mana constructs." },
                    { name: "Masterful Condensation", description: "Reach the full potential of mana condensation, allowing Specter to create more complex and powerful hardened-energy techniques. Gain an additional +1d6 damage to condensed mana attacks and +3 to d20 rolls when creating or manipulating complex constructs.", rollModifier: "Gain an additional +1d6 damage to condensed mana attacks and +3 to d20 rolls when creating or manipulating complex constructs." }
                ]
            }),
            createSkillWebPath("Remaster", ["Adapts current energy to previous mana capabilities and spells."], {
                unlocks: [
                    { name: "Energy Adaptation I", description: "Improve the compatibility between Specter's natural mana and the energy system, allowing him to utilize his mana more effectively. Gain +2 to d20 rolls involving energy adaptation and mana control.", rollModifier: "Gain +2 to d20 rolls involving energy adaptation and mana control." },
                    { name: "Expanded Reserves", description: "Increase the amount of energy and mana Specter can access. Gain +3 on d20 mana rolls.", rollModifier: "Gain +3 on d20 mana rolls." },
                    { name: "Mana Recovery", description: "Improve how quickly Specter replenishes his available energy. Gain +2 to d20 rolls involving mana recovery, recharging, and energy restoration. Unlocks Mana Overflow.", rollModifier: "Gain +2 to d20 rolls involving mana recovery, recharging, and energy restoration." },
                    { name: "Energy Efficiency", description: "Reduce the amount of energy required to maintain and perform mana-based techniques. Gain +2 to d20 rolls involving the control and maintenance of mana-based techniques.", rollModifier: "Gain +2 to d20 rolls involving the control and maintenance of mana-based techniques." },
                    { name: "Complete Remastering", description: "Fully adapt his mana to the energy system, greatly increasing his energy capabilities and reducing his reliance on a limited energy pool. Gain an additional +1d6 damage to mana-based offensive attacks and +3 to d20 rolls involving energy adaptation and mana control.", rollModifier: "Gain an additional +1d6 damage to mana-based offensive attacks and +3 to d20 rolls involving energy adaptation and mana control." }
                ]
            }),
            createSkillWebPath("Spellcarve", ["Uses Power Hungry to adapt techniques into usable mana spells."], {
                unlocks: [
                    { name: "Spell Translation", description: "Unlock the ability to copy a technique and adapt it into a usable mana-based spell." },
                    { name: "Arcane Adaptation", description: "Improve the ability to translate techniques that don't naturally use magic or energy into mana-based spells. Gain an additional +2 to relevant d20 rolls.", rollModifier: "+2 on relevant d20 rolls when adapting techniques that do not naturally use magic or energy into mana-based spells." },
                    { name: "Spell Expansion", description: "Expand the variety of effects Specter can reproduce through magic, including offensive, defensive, movement, and utility techniques. Gain +1d6 damage when using offensive spells adapted from copied techniques.", rollModifier: "Gain +1d6 damage when using offensive spells adapted from copied techniques." },
                    { name: "Spell Innovation", description: "Modify and customize previously adapted spells, allowing Specter to create new variations and magical effects. Gain +3 to d20 rolls involving spell modification and creation.", rollModifier: "Gain +3 to d20 rolls involving spell modification and creation." },
                    { name: "Grimoire Mastery", description: "Master the conversion of copied techniques into magic, allowing Specter to develop entirely new spells from the abilities and techniques he has learned. Gain an additional +1d6 damage when using offensive spells adapted from copied techniques and +3 to d20 rolls involving spell creation and modification.", rollModifier: "Gain an additional +1d6 damage when using offensive spells adapted from copied techniques and +3 to d20 rolls involving spell creation and modification." }
                ]
            }),
            createSkillWebPath("Concentration", ["Provides a Concentration stat boost."], {
                unlocks: [
                    { name: "Concentration Boost I", description: "+2 Concentration stat.", statBoosts: { concentration: 2 } },
                    { name: "Concentration Boost II", description: "+2 Concentration stat.", statBoosts: { concentration: 2 } },
                    { name: "Concentration Boost III", description: "+2 Concentration stat.", statBoosts: { concentration: 2 } },
                    { name: "Concentration Boost IV", description: "+3 Concentration stat.", statBoosts: { concentration: 3 } },
                    { name: "Concentration Boost V", description: "+3 Concentration stat.", statBoosts: { concentration: 3 } }
                ]
            }),
            createSkillWebPath("Agility", ["Provides an Agility stat boost."], {
                unlocks: [
                    { name: "Agility Boost I", description: "+2 Agility stat.", statBoosts: { agility: 2 } },
                    { name: "Agility Boost II", description: "+2 Agility stat. CN lowered by 2.", statBoosts: { agility: 2 }, cnReductions: { agility: 2 } },
                    { name: "Agility Boost III", description: "+2 Agility stat. +3 on d20 Agility rolls.", rollModifier: "+3 on d20 Agility rolls.", statBoosts: { agility: 2 } },
                    { name: "Agility Boost IV", description: "+3 Agility stat. +3 on mobility-based rolls.", rollModifier: "+3 on mobility-based rolls.", statBoosts: { agility: 3 } },
                    { name: "Agility Boost V", description: "+3 Agility stat. Gain a bonus movement action.", statBoosts: { agility: 3 } }
                ]
            }),
            createSkillWebPath("Defense", ["Provides a Defense stat boost."], {
                unlocks: [
                    { name: "Defense Boost I", description: "+2 Defense stat.", statBoosts: { defense: 2 } },
                    { name: "Defense Boost II", description: "+2 Defense stat. Defense CN lowered by 2.", statBoosts: { defense: 2 }, cnReductions: { defense: 2 } },
                    { name: "Defense Boost III", description: "+2 Defense stat. +3 on d20 Defense rolls.", rollModifier: "+3 on d20 Defense rolls.", statBoosts: { defense: 2 } },
                    { name: "Defense Boost IV", description: "+3 Defense stat. +3 on defensive-based rolls, such as blocking, deflecting, and bracing.", rollModifier: "+3 on defensive-based rolls, such as blocking, deflecting, and bracing.", statBoosts: { defense: 3 } },
                    { name: "Defense Boost V", description: "+3 Defense stat. Take 3d6 less damage from attacks.", rollModifier: "Take 3d6 less damage from attacks.", statBoosts: { defense: 3 } }
                ]
            })
        ]
    },

    zepakui: {
        portrait: "images/Player Characters/Zekapui Portrait.png",
        portraits: [
            { src: "images/Player Characters/Zekapui Portrait.png" },
            { src: "images/Player Characters/Zepakui Portrait 2.png", label: "Alternate Appearance" }
        ],
        logo: "images/Player Characters/Zepakui Logo.png",
        inventory: { omnix: null, credits: 1 },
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
            { name: "Sense", description: "Better perception of surroundings." },
            { name: "Energy Boost", description: "Higher energy output." },
            { name: "Creativity", description: "Allow for more range of ideas for attacks/techniques." }
        ],

        abilities: [
            { name: "Superpower (Monkey See, Monkey Do)", description: "Scan and store attacks/moves." },
            { name: "Power Hungry (Copy)", description: "Observe and copy techniques from others." }
        ],

        forms: [
            { id: "ozaru", name: "Oozaru/Great Ape", baseDamageD6: 1, healthBonus: 100, height: "50 ft" }
        ],

        characterOST: [
            {
                group: "Creativity and innovation — Fun",
                tracks: [
                    { title: "STREET FIGHTER V : Zeku Theme (full version)", url: "https://www.youtube.com/watch?v=twoOZHLFpiY", viewableOnSite: true },
                    { title: "Fake!", url: "https://www.youtube.com/watch?v=b6r2szg2kL8&list=RDb6r2szg2kL8&start_radio=1", viewableOnSite: false }
                ]
            },
            {
                group: "Creativity and innovation — Serious",
                tracks: [
                    { title: "Kitsch", url: "https://www.youtube.com/watch?v=lDggtBn0YAY", viewableOnSite: true }
                ]
            },
            {
                group: "Locked in / Stakes are high / Hunting shit / Jungle maxing",
                tracks: [
                    { title: 'Akuma\'s stage "Killing Moon" - Arranged', url: "https://www.youtube.com/watch?v=LdMCVDGOdUc&list=RDLdMCVDGOdUc&start_radio=1", viewableOnSite: true }
                ]
            },
            {
                group: "About to go Super Saiyan — General",
                tracks: [
                    { title: "Drums Of Liberation Theme - Epic Version", url: "https://www.youtube.com/watch?v=R-HG7__GW_g&list=RDR-HG7__GW_g&start_radio=1", viewableOnSite: true }
                ]
            },
            {
                group: "About to go Super Saiyan — Tribal",
                tracks: [
                    { title: "A Tribe Called Red - Electric Pow Wow Drum (Official Audio)", url: "https://www.youtube.com/watch?v=cj3U0z64_m4&list=RDcj3U0z64_m4&start_radio=1", viewableOnSite: false }
                ]
            },
            {
                group: "Serious primal bloodlust theme",
                tracks: [
                    { title: "Radiohead - Myxomatosis (Instrumental)", url: "https://www.youtube.com/watch?v=spNdDIh6uDU&list=RDspNdDIh6uDU&start_radio=1", viewableOnSite: false },
                    { title: "black and blue", url: "https://www.youtube.com/watch?v=Slxldq_lRrY&list=RDSlxldq_lRrY&start_radio=1", viewableOnSite: false }
                ]
            },
            {
                group: "General aura farm music",
                tracks: [
                    { title: "Six Days (Remix)", url: "https://www.youtube.com/watch?v=W3_c4-4OMbM&list=RDW3_c4-4OMbM&start_radio=1", viewableOnSite: false }
                ]
            }
        ],

        skillTreePaths: [
            createSkillWebPath("Copy Storage (Energy)", ["Focuses on storing copied Energy abilities."], {
                progress: [
                    { key: "permanent", base: 5, prefix: "Permanent Energy copy slots: ", suffix: "." },
                    { key: "temporary", base: 0, prefix: "Temporary Energy copy slots: ", suffix: ".", additive: true }
                ],
                unlocks: [
                    { name: "Energy Storage I", description: "Increase permanent Energy copy slots from 5 to 7. Gain 1 temporary Energy copy slot.", progressValues: { permanent: 7, temporary: 1 } },
                    { name: "Energy Storage II", description: "Increase permanent Energy copy slots from 7 to 9. Gain 1 additional temporary Energy copy slot.", progressValues: { permanent: 9, temporary: 1 } },
                    { name: "Energy Storage III", description: "Increase permanent Energy copy slots from 9 to 11. Gain 1 additional temporary Energy copy slot.", progressValues: { permanent: 11, temporary: 1 } },
                    { name: "Energy Storage IV", description: "Increase permanent Energy copy slots from 11 to 13. Gain 1 additional temporary Energy copy slot.", progressValues: { permanent: 13, temporary: 1 } },
                    { name: "Energy Storage V", description: "Increase permanent Energy copy slots from 13 to 15. Gain 1 additional temporary Energy copy slot.", progressValues: { permanent: 15, temporary: 1 } }
                ]
            }),
            createSkillWebPath("Copy Storage (Physical)", ["Focuses on storing copied Physical abilities."], {
                progress: [
                    { key: "permanent", base: 5, prefix: "Permanent Physical copy slots: ", suffix: "." },
                    { key: "temporary", base: 0, prefix: "Temporary Physical copy slots: ", suffix: ".", additive: true }
                ],
                unlocks: [
                    { name: "Physical Storage I", description: "Increase permanent Physical copy slots from 5 to 7. Gain 1 temporary Physical copy slot.", progressValues: { permanent: 7, temporary: 1 } },
                    { name: "Physical Storage II", description: "Increase permanent Physical copy slots from 7 to 9. Gain 1 additional temporary Physical copy slot.", progressValues: { permanent: 9, temporary: 1 } },
                    { name: "Physical Storage III", description: "Increase permanent Physical copy slots from 9 to 11. Gain 1 additional temporary Physical copy slot.", progressValues: { permanent: 11, temporary: 1 } },
                    { name: "Physical Storage IV", description: "Increase permanent Physical copy slots from 11 to 13. Gain 1 additional temporary Physical copy slot.", progressValues: { permanent: 13, temporary: 1 } },
                    { name: "Physical Storage V", description: "Increase permanent Physical copy slots from 13 to 15. Gain 1 additional temporary Physical copy slot.", progressValues: { permanent: 15, temporary: 1 } }
                ]
            }),
            createSkillWebPath("Ki Control", ["Focuses on energy adaptation and ki knowledge."], {
                unlocks: [
                    { name: "Ki Awareness", description: "Improve Zepakui's ability to recognize and interpret different energy signatures. Gain +2 to d20 rolls involving copying or manipulating energy-based abilities.", rollModifier: "Gain +2 to d20 rolls involving copying or manipulating energy-based abilities." },
                    { name: "Ki Adaptation", description: "Improve Zepakui's ability to adapt his own energy to match different energy types and techniques. Gain an additional +2 to relevant d20 rolls.", rollModifier: "+2 on relevant d20 rolls when adapting energy to different energy types or techniques." },
                    { name: "Ki Manipulation", description: "Improve Zepakui's ability to shape, direct, and control energy. Gain an additional +2 to relevant d20 rolls.", rollModifier: "+2 on relevant d20 rolls when shaping, directing, or controlling energy." },
                    { name: "Ki Efficiency", description: "Improve the efficiency of Zepakui's energy usage, reducing the energy needed to perform energy-based techniques. Gain an additional +3 to relevant d20 rolls.", rollModifier: "+3 on relevant d20 rolls involving energy efficiency." },
                    { name: "Ki Mastery", description: "Bring together his understanding, adaptation, and manipulation of energy, allowing him to copy and utilize energy-based techniques more effectively. Gain an additional +3 to relevant d20 rolls.", rollModifier: "+3 on relevant d20 rolls when copying or using energy-based techniques." }
                ]
            }),
            createSkillWebPath("Spirit Control", ["Includes spirit fission, stealing ki, healing, and related abilities."], {
                unlocks: [
                    { name: "Spirit Awareness", description: "Improve Zepakui's ability to sense and understand spiritual energy." },
                    { name: "Spirit Fission", description: "Unlock the ability to separate and divide spiritual energy." },
                    { name: "Ki Stealing", description: "Unlock the ability to take ki from another individual and absorb it into himself." },
                    { name: "Spirit Restoration", description: "Use spiritual energy to heal himself and restore his condition." },
                    { name: "Spirit Mastery", description: "Improve his control over spiritual energy, strengthening his ability to divide, absorb, and restore it." }
                ]
            }),
            createSkillWebPath("Instinct", ["Improves Zepakui's reflexes."], {
                unlocks: [
                    { name: "Instinct Boost I", description: "+2 Instinct.", statBoosts: { instinct: 2 } },
                    { name: "Quick Reactions", description: "Gain +2 to d20 rolls when reacting to unexpected attacks or sudden dangers.", rollModifier: "Gain +2 to d20 rolls when reacting to unexpected attacks or sudden dangers." },
                    { name: "Instinct Boost II", description: "+2 Instinct.", statBoosts: { instinct: 2 } },
                    { name: "Predatory Awareness", description: "Gain +3 to d20 rolls when detecting incoming threats or anticipating an opponent's movements.", rollModifier: "Gain +3 to d20 rolls when detecting incoming threats or anticipating an opponent's movements." },
                    { name: "Instinct Boost III", description: "+3 Instinct. Gain an additional +3 to d20 rolls involving instinctive reactions.", rollModifier: "Gain an additional +3 to d20 rolls involving instinctive reactions.", statBoosts: { instinct: 3 } }
                ]
            }),
            createSkillWebPath("Creativity", ["Focuses on combining abilities and creating combos."], {
                unlocks: [
                    { name: "Creative Thinking", description: "Gain +2 to d20 rolls when attempting unconventional approaches or creatively using abilities.", rollModifier: "Gain +2 to d20 rolls when attempting unconventional approaches or creatively using abilities." },
                    { name: "Ability Combination", description: "Unlock the ability to combine two compatible copied abilities into a single attack or technique." },
                    { name: "Combo Extension", description: "Improve the ability to chain multiple attacks or abilities together with up to 5 different copies at once." },
                    { name: "Creative Adaptation", description: "Gain +3 to d20 rolls when adapting an ability or technique to an unfamiliar situation.", rollModifier: "Gain +3 to d20 rolls when adapting an ability or technique to an unfamiliar situation." },
                    { name: "Imaginative Mastery", description: "Gain +1d6 damage when successfully combining multiple abilities into a coordinated attack.", rollModifier: "Gain +1d6 damage when successfully combining multiple abilities into a coordinated attack." }
                ]
            })
        ]
    },

    "orion-orvesta": {
        portrait: "images/Player Characters/Orion With Jacket.png",
        logo: "images/Player Characters/Orion Orvesta Logo.svg",
        portraits: [
            { src: "images/Player Characters/Orion With Jacket.png" },
            { src: "images/Player Characters/Orion no Jacket.png", label: "Jacket Off" }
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
            { name: "Comedic Relief", description: "Charisma and Charm." },
            { name: "Parkour", description: "Improves mobility and agility through environments." },
            { name: "Sense", description: "Better perception of surroundings." }
        ],

        abilities: [
            { name: "Energy Control", description: "Higher concentration and power output of energy." },
            { name: "Superpower: Evolution.", description: "Copy and use DNA of other races." }
        ],

        skillTreePaths: [
            createSkillWebPath("Hamon", ["Provides an Energy stat increase."], {
                unlocks: [
                    { name: "Hamon Boost I", description: "+2 Energy stat.", statBoosts: { energy: 2 } },
                    { name: "Hamon Boost II", description: "+2 Energy stat. Energy CN lowered by 2.", statBoosts: { energy: 2 }, cnReductions: { energy: 2 } },
                    { name: "Hamon Boost III", description: "+2 Energy stat. Gain +3 to d20 rolls when attacking with Hamon.", rollModifier: "Gain +3 to d20 rolls when attacking with Hamon.", statBoosts: { energy: 2 } },
                    { name: "Hamon Boost IV", description: "+3 Energy stat. Gain +3 to d20 rolls when manipulating positive and negative Hamon polarity through Current.", rollModifier: "Gain +3 to d20 rolls when manipulating positive and negative Hamon polarity through Current.", statBoosts: { energy: 3 } },
                    { name: "Hamon Mastery", description: "+3 Energy stat. Gain +1d6 damage when attacking with Hamon.", rollModifier: "Gain +1d6 damage when attacking with Hamon.", statBoosts: { energy: 3 } }
                ]
            }),
            createSkillWebPath("Control", ["Provides a Concentration stat increase."], {
                unlocks: [
                    { name: "Control Boost I", description: "+2 Concentration stat.", statBoosts: { concentration: 2 } },
                    { name: "Control Boost II", description: "+2 Concentration stat. Concentration CN lowered by 2.", statBoosts: { concentration: 2 }, cnReductions: { concentration: 2 } },
                    { name: "Control Boost III", description: "+2 Concentration stat. Gain +3 to d20 Concentration rolls.", rollModifier: "Gain +3 to d20 Concentration rolls.", statBoosts: { concentration: 2 } },
                    { name: "Control Boost IV", description: "+3 Concentration stat. Gain +3 to d20 rolls when precisely controlling Hamon, Stand, and vampiric abilities.", rollModifier: "Gain +3 to d20 rolls when precisely controlling Hamon, Stand, and vampiric abilities.", statBoosts: { concentration: 3 } },
                    { name: "Control Mastery", description: "+3 Concentration stat. Gain +3 to d20 rolls when controlling multiple techniques or abilities simultaneously.", rollModifier: "Gain +3 to d20 rolls when controlling multiple techniques or abilities simultaneously.", statBoosts: { concentration: 3 } }
                ]
            }),
            createSkillWebPath("Stand", ["Unlocks Orion's Stand and its capabilities."], {
                unlocks: [
                    { name: "Stand Manifestation", description: "Unlock Orion's red barbed-wire Stand." },
                    { name: "Barbed Wire Manipulation", description: "Improve the ability to attack, restrain, grab, and manipulate objects with the Stand. Gain +2 to relevant d20 rolls.", rollModifier: "+2 on relevant d20 rolls when attacking, restraining, grabbing, or manipulating objects with the Stand." },
                    { name: "Hamon Conduction", description: "Unlock the ability to channel Hamon through the Stand. Stand-based attacks gain +1d6 damage.", rollModifier: "Stand-based attacks gain +1d6 damage." },
                    { name: "Crimson Technique", description: "Unlock the ability to use the Stand for information gathering through objects and electronic devices. Gain +3 to d20 rolls involving investigation and information gathering through the Stand.", rollModifier: "Gain +3 to d20 rolls involving investigation and information gathering through the Stand." },
                    { name: "Stand Mastery", description: "Greatly improve the Stand's precision, reach, and manipulation. Gain an additional +1d6 damage to Stand-based attacks and +3 to d20 rolls involving advanced Stand control.", rollModifier: "Gain an additional +1d6 damage to Stand-based attacks and +3 to d20 rolls involving advanced Stand control." }
                ]
            }),
            createSkillWebPath("Genetics", ["Increases the amount of DNA Orion can copy."], {
                unlocks: [
                    { name: "Genetic Scan", description: "Improve Orion's ability to scan and identify the biological makeup of other races. Gain +2 to d20 rolls involving DNA scanning and identification. Successfully scanned races are permanently added to his genetic arsenal.", rollModifier: "Gain +2 to d20 rolls involving DNA scanning and identification." },
                    { name: "Biological Adaptation I", description: "Improve Orion's ability to access and reproduce the biological characteristics of scanned races. Gain +2 to d20 rolls involving racial adaptation.", rollModifier: "Gain +2 to d20 rolls involving racial adaptation." },
                    { name: "Genetic Understanding", description: "Improve Orion's understanding of unfamiliar biological structures, allowing him to utilize more complex racial characteristics. Gain +3 to d20 rolls involving genetic adaptation and control.", rollModifier: "Gain +3 to d20 rolls involving genetic adaptation and control." },
                    { name: "Genetic Combination I", description: "Unlock the ability to combine two compatible racial traits from different scanned races. Gain +2 to d20 rolls involving genetic combination and integration.", rollModifier: "Gain +2 to d20 rolls involving genetic combination and integration." },
                    { name: "Genetic Combination II", description: "Improve genetic combination, allowing Orion to combine up to three compatible racial traits from his genetic arsenal. Gain +3 to d20 rolls involving genetic combination and integration.", rollModifier: "Gain +3 to d20 rolls involving genetic combination and integration." }
                ]
            }),
            createSkillWebPath("Sunlight", ["Allows Orion to absorb energy from the sun and use it to fuel Hamon."], {
                unlocks: [
                    { name: "Solar Absorption", description: "Unlock the ability to absorb sunlight and convert it into usable energy for Hamon. Gain +2 to d20 rolls when absorbing sunlight.", rollModifier: "Gain +2 to d20 rolls when absorbing sunlight." },
                    { name: "Solar Storage", description: "Improve the ability to retain absorbed sunlight for later use. Gain +2 to d20 rolls involving solar energy storage and channeling.", rollModifier: "Gain +2 to d20 rolls involving solar energy storage and channeling." },
                    { name: "Solar-Fueled Hamon", description: "Gain +1d6 damage when using Hamon attacks fueled by absorbed sunlight.", rollModifier: "Gain +1d6 damage when using Hamon attacks fueled by absorbed sunlight." },
                    { name: "Solar Efficiency", description: "Improve the conversion of sunlight into usable energy. Gain +3 to d20 rolls involving solar absorption, conversion, and storage.", rollModifier: "Gain +3 to d20 rolls involving solar absorption, conversion, and storage." },
                    { name: "Solar Mastery", description: "Reach the full potential of the Yellow Sunstone's residual power. Gain an additional +1d6 damage when using sunlight-fueled Hamon and +3 to d20 rolls when channeling solar energy through Hamon.", rollModifier: "Gain an additional +1d6 damage when using sunlight-fueled Hamon and +3 to d20 rolls when channeling solar energy through Hamon." }
                ]
            }),
            createSkillWebPath("Vampirism", ["Gradually unlocks additional vampire techniques."], {
                unlocks: [
                    { name: "Vampiric Physiology I", description: "+2 Attack stat. Gain +2 to d20 rolls involving vampiric physical abilities.", rollModifier: "Gain +2 to d20 rolls involving vampiric physical abilities.", statBoosts: { attack: 2 } },
                    { name: "Freezing Technique", description: "Unlock the ability to freeze targets using vampiric techniques. Gain +2 to d20 rolls when applying or controlling the freezing effect.", rollModifier: "Gain +2 to d20 rolls when applying or controlling the freezing effect." },
                    { name: "Laser Eyes", description: "Unlock the ability to fire concentrated beams from his eyes. Gain +1d6 damage when using Laser Eyes and +2 to d20 rolls when aiming them.", rollModifier: "Gain +1d6 damage when using Laser Eyes and +2 to d20 rolls when aiming them." },
                    { name: "Vampiric Physiology II", description: "+2 Attack stat. Gain +3 to d20 rolls involving vampiric techniques and physical abilities.", rollModifier: "Gain +3 to d20 rolls involving vampiric techniques and physical abilities.", statBoosts: { attack: 2 } },
                    { name: "Vampiric Mastery", description: "Improve the effectiveness of Orion's vampiric techniques. Gain an additional +1d6 damage when using vampiric attacks and +3 to d20 rolls involving vampiric abilities.", rollModifier: "Gain an additional +1d6 damage when using vampiric attacks and +3 to d20 rolls involving vampiric abilities." }
                ]
            })
        ],

        skillTreeDevelopmentNotes: [
            {
                title: "Current",
                description: "Allows Orion to control the positive and negative aspects of his Hamon energy. Its exact placement within the six paths has not yet been determined."
            }
        ]
    }
};
