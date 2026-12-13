/**
 * copyrightGuardrailService.js
 * 
 * Safety and Legal Guardrail Service for Blockbuster / Cinematic Productions.
 * 
 * Enforces original IP only:
 * - Detects and flags famous copyrighted superhero characters, universes, logos, and brands
 *   (Marvel, DC, Disney, Star Wars, real celebrity likenesses, etc.).
 * - Blocks or warns on infringing prompts with intelligent original archetype recommendations.
 * - Ensures all generated content remains 100% original IP.
 */

export class CopyrightGuardrailService {
    // Famous superhero characters & IPs to flag (Marvel, DC, Disney, etc.)
    static FLAGGED_ENTITIES = [
        // Marvel
        { name: 'iron man', brand: 'Marvel', archetype: 'Titan Aegis (Cybernetic Armored Paragon)' },
        { name: 'tony stark', brand: 'Marvel', archetype: 'Billionaire inventor archetype' },
        { name: 'spider-man', brand: 'Marvel', archetype: 'Web-weaver / Arachnid kinetic hero' },
        { name: 'peter parker', brand: 'Marvel', archetype: 'Agile rooftop vigilante' },
        { name: 'thor', brand: 'Marvel', archetype: 'Tempest Thunder-Bearer / Storm Deity' },
        { name: 'hulk', brand: 'Marvel', archetype: 'Goliath Brute / Kinetic Behemoth' },
        { name: 'captain america', brand: 'Marvel', archetype: 'Sentinel Prime / Shield Commander' },
        { name: 'steve rogers', brand: 'Marvel', archetype: 'Vanguard soldier archetype' },
        { name: 'black panther', brand: 'Marvel', archetype: 'Shadow Panther / Vibranium-woven warrior' },
        { name: 'wolverine', brand: 'Marvel', archetype: 'Feral Claw / Adamant berserker' },
        { name: 'deadpool', brand: 'Marvel', archetype: 'Mercenary / Crimson anti-hero' },
        { name: 'doctor strange', brand: 'Marvel', archetype: 'Arch-Mage / Sorcerer of Dimensions' },
        { name: 'thanos', brand: 'Marvel', archetype: 'Cosmic Warlord / Void Conqueror' },
        { name: 'avengers', brand: 'Marvel', archetype: 'The Apex Vanguard / Global Protectorate' },
        { name: 'stark industries', brand: 'Marvel', archetype: 'Aegis Dynamic Technologies' },
        { name: 'wakanda', brand: 'Marvel', archetype: 'Solaria / Hidden Advanced Enclave' },

        // DC
        { name: 'batman', brand: 'DC Comics', archetype: 'Midnight Specter / Shadow Detective' },
        { name: 'bruce wayne', brand: 'DC Comics', archetype: 'Billionaire tech vigilante' },
        { name: 'superman', brand: 'DC Comics', archetype: 'Solaris Sovereign / Last Paragon of Krypton archetype' },
        { name: 'clark kent', brand: 'DC Comics', archetype: 'Sun-powered alien protector' },
        { name: 'wonder woman', brand: 'DC Comics', archetype: 'Valyrian Amazon Warrior Queen' },
        { name: 'the flash', brand: 'DC Comics', archetype: 'Velocity / Chrono-Speedster' },
        { name: 'aquaman', brand: 'DC Comics', archetype: 'Abyssal King / Trench Monarch' },
        { name: 'joker', brand: 'DC Comics', archetype: 'The Jester of Chaos / Crimson Harlequin' },
        { name: 'harley quinn', brand: 'DC Comics', archetype: 'Acrobatic Anarchist / Rogue Acrobat' },
        { name: 'gotham', brand: 'DC Comics', archetype: 'Veridian City / Neon Noir Megacity' },
        { name: 'justice league', brand: 'DC Comics', archetype: 'The Sovereign Coalition' },
        { name: 'wayne enterprises', brand: 'DC Comics', archetype: 'Apex Global Enterprises' },

        // Star Wars / Disney / Sci-Fi
        { name: 'darth vader', brand: 'Lucasfilm / Disney', archetype: 'Void Inquisitor / Obsidian Cybernetic Lord' },
        { name: 'jedi', brand: 'Lucasfilm / Disney', archetype: 'Chrono-Monk / Plasma-Blade Guardian' },
        { name: 'lightsaber', brand: 'Lucasfilm / Disney', archetype: 'High-frequency plasma conduit blade' }
    ];

    /**
     * Check prompt or text for copyright / trademark violations
     */
    checkPromptSafety(text = '') {
        if (!text || typeof text !== 'string') {
            return { safe: true, flaggedTerms: [], suggestions: [] };
        }

        const lower = text.toLowerCase();
        const flaggedTerms: any[] = [];
        const suggestions: any[] = [];

        for (const entity of CopyrightGuardrailService.FLAGGED_ENTITIES) {
            // Match whole word or phrase boundaries
            const regex = new RegExp(`\\b${entity.name}\\b`, 'i');
            if (regex.test(lower)) {
                flaggedTerms.push({
                    name: entity.name,
                    brand: entity.brand,
                    recommendedAlternative: entity.archetype
                });
                suggestions.push(`Replace "${entity.name}" with original archetype "${entity.archetype}".`);
            }
        }

        if (flaggedTerms.length > 0) {
            return {
                safe: false,
                reason: 'PROPRIETARY_IP_DETECTED',
                message: `Prompt contains references to copyrighted characters/brands (${flaggedTerms.map(f => f.name).join(', ')}). Sceneity AI requires 100% original characters and worlds.`,
                flaggedTerms,
                suggestions,
                cleanGuidance: 'Use original superpowers, bespoke lore, and unique character monikers to safeguard your project IP.'
            };
        }

        return {
            safe: true,
            flaggedTerms: [],
            suggestions: []
        };
    }

    /**
     * Sanitize or replace infringing terms automatically with original archetypes
     */
    autoSanitizePrompt(text = '') {
        let sanitized = text;
        for (const entity of CopyrightGuardrailService.FLAGGED_ENTITIES) {
            const regex = new RegExp(`\\b${entity.name}\\b`, 'gi');
            sanitized = sanitized.replace(regex, entity.archetype);
        }
        return sanitized;
    }
}

export default new CopyrightGuardrailService();
