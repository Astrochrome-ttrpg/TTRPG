window.characterRoster = [
    {
        id: "apollo",
        name: "Apollo",
        player: "Alex",
        accent: "#FF0000",
        temporaryLink: {
            label: "Temporary Apollo Sheet",
            url: "https://docs.google.com/presentation/d/1dvqEAUdZUQQkslpxCu9iCjRraVhQgzu-2BGl2dI8tSA/edit?usp=sharing"
        }
    },

    {
        id: "cadaver",
        name: "Cadaver",
        player: "Brayden",
        accent: "#9D98CF",
        temporaryLink: {
            label: "Temporary Cadaver Sheet",
            url: "https://docs.google.com/presentation/d/1gzRlNgxuLXuXU1WZ7_W0T8TWGVna0auMpX-4gNTBTLM/edit?usp=sharing"
        }
    },

    {
        id: "dakon",
        name: "Dakon",
        player: "Dom",
        accent: "#FFA7FE",
        temporaryLink: {
            label: "Temporary Dakon Sheet",
            url: "https://docs.google.com/presentation/d/1L0jyBm1Rj9YBD7gtcDvV0sbDdU7jgUYj-m3-c4PzqwY/edit?usp=sharing"
        }
    },

    {
        id: "fabian",
        name: "Fabian",
        player: "Ethan",
        accent: "#00FFA6",
        hasTransformations: false,
        temporaryLink: {
            label: "Temporary Fabian Sheet",
            url: "https://docs.google.com/presentation/d/1acyuuqcn-hhHtfSds2mPqBhuZxMZsG15F6zgEKqyprQ/edit?usp=sharing"
        }
    },

    {
        id: "fenix",
        name: "Fenix",
        player: "Tai",
        accent: "#F1C40F",
        temporaryLink: {
            label: "Temporary Fenix Sheet",
            url: "https://docs.google.com/presentation/d/1bWUYrpORNHjOlhwAmmc-S3t-U_pyfVTH-9X6oMew5dk/edit?usp=sharing"
        }
    },

    {
        id: "orion-orvesta",
        name: "Orion Orvesta",
        player: "Liam",
        accent: "#4A7FDA",
        hasTransformations: false,
        temporaryLink: {
            label: "Temporary Orion Orvesta Sheet",
            url: "https://docs.google.com/presentation/d/1z7M0s4fdIqCKDwqr3f9kUCC9qHLpGKq-rTpvzCSNChw/edit?usp=sharing"
        }
    },
    {
        id: "specter",
        name: "Specter",
        player: "Jordan",
        accent: "#8E1CFF",
        temporaryLink: {
            label: "Temporary Specter Sheet",
            url: "https://docs.google.com/presentation/d/1-tRoWOtFv1Z1JwUzGrT3Il4m05mLmSNkFvIpelHiZW4/edit?usp=sharing"
        }
    }
];



window.characterDetails = {
    apollo: {
        portrait: "images/ApolloHeroForge.png",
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

        skillTreePaths: ["Fortitude", "Defense", "Health", "Stamina", "Strength", "Animosity"],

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
                threshold: 50
            },

            hate: {
                level: 0,
                progress: 0,
                threshold: 100
            }
        }
    },

    cadaver: {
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
            stamina: { value: 15, cn: 6 }
        }
    }
};
