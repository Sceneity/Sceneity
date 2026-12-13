/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sceneity AI — Blockbuster Screenplay Parser & Generator
 * Supports: .fountain, .fdx (Final Draft XML), Plain Text, and Industry Standard PDF
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export class StoryboardScreenplayParser {
    /**
     * Parse raw Fountain format text into structured screenplay blocks
     * @param {string} fountainText
     * @returns {Array<{ block_type: string, content: string, scene_number?: number }>}
     */
    parseFountain(fountainText: any) {
        if (!fountainText) return [];
        const lines = fountainText.split(/\r?\n/);
        const blocks: any[] = [];
        let sceneCount = 0;
        let prevBlockType = null;

        const sceneHeadingRegex = /^(\.[A-Z0-9]|INT\.|EXT\.|INT\/EXT\.|I\/E\.)\s*(.*)/i;
        const transitionRegex = /^[A-Z\s]+TO:$/;
        const parentheticalRegex = /^\(.*\)$/;
        const sectionRegex = /^#+\s*(.*)/;
        const synopsisRegex = /^=\s*(.*)/;

        for (let i = 0; i < lines.length; i++) {
            const rawLine = lines[i];
            const trimmed = rawLine.trim();

            if (!trimmed) {
                prevBlockType = null;
                continue;
            }

            // 1. Synopsis line
            if (synopsisRegex.test(trimmed)) {
                blocks.push({
                    block_type: 'synopsis',
                    content: trimmed.replace(/^=\s*/, '')
                });
                prevBlockType = 'synopsis';
                continue;
            }

            // 2. Section Heading (# Act I, ## Sequence A)
            if (sectionRegex.test(trimmed)) {
                blocks.push({
                    block_type: 'section',
                    content: trimmed.replace(/^#+\s*/, '')
                });
                prevBlockType = 'section';
                continue;
            }

            // 3. Scene Heading (INT., EXT., or forced with leading dot)
            if (sceneHeadingRegex.test(trimmed)) {
                sceneCount++;
                let headingText = trimmed.startsWith('.') ? trimmed.substring(1).trim() : trimmed;
                blocks.push({
                    block_type: 'scene_heading',
                    content: headingText.toUpperCase(),
                    scene_number: sceneCount
                });
                prevBlockType = 'scene_heading';
                continue;
            }

            // 4. Transitions (CUT TO:, FADE OUT., or forced with leading '>')
            if (transitionRegex.test(trimmed) || (trimmed.startsWith('>') && !trimmed.endsWith('<'))) {
                blocks.push({
                    block_type: 'transition',
                    content: trimmed.replace(/^>\s*/, '').toUpperCase()
                });
                prevBlockType = 'transition';
                continue;
            }

            // 5. Parenthetical: (quietly)
            if (parentheticalRegex.test(trimmed)) {
                blocks.push({
                    block_type: 'parenthetical',
                    content: trimmed
                });
                prevBlockType = 'parenthetical';
                continue;
            }

            // 6. Character Name (UPPERCASE with no lowercase letters, or forced with leading '@')
            const isForcedCharacter = trimmed.startsWith('@');
            const isAllUppercase = /^[A-Z0-9\s\.\-\'\’\(\)]+$/.test(trimmed) && /[A-Z]/.test(trimmed);
            const isReasonableNameLength = trimmed.length <= 40;

            if ((isForcedCharacter || isAllUppercase) && isReasonableNameLength && prevBlockType !== 'character' && i < lines.length - 1 && lines[i + 1].trim()) {
                const charName = isForcedCharacter ? trimmed.substring(1).trim() : trimmed;
                blocks.push({
                    block_type: 'character',
                    content: charName.toUpperCase()
                });
                prevBlockType = 'character';
                continue;
            }

            // 7. Dialogue: directly follows a character or parenthetical block
            if (prevBlockType === 'character' || prevBlockType === 'parenthetical') {
                blocks.push({
                    block_type: 'dialogue',
                    content: trimmed
                });
                prevBlockType = 'dialogue';
                continue;
            }

            // 8. Action (general narrative line)
            blocks.push({
                block_type: 'action',
                content: trimmed.startsWith('!') ? trimmed.substring(1).trim() : trimmed
            });
            prevBlockType = 'action';
        }

        return blocks;
    }

    /**
     * Parse Final Draft (.fdx XML) format into structured screenplay blocks
     * @param {string} fdxXmlText
     * @returns {Array<{ block_type: string, content: string, scene_number?: number }>}
     */
    parseFDX(fdxXmlText: any) {
        if (!fdxXmlText) return [];
        const blocks: any[] = [];
        let sceneCount = 0;

        // Match <Paragraph Type="..."> ... <Text>...</Text> </Paragraph>
        const paragraphRegex = /<Paragraph(?:\s+Number="([^"]*)")?\s+Type="([^"]+)">([\s\S]*?)<\/Paragraph>/gi;
        const textTagRegex = /<Text[^>]*>([\s\S]*?)<\/Text>/gi;

        let pMatch;
        while ((pMatch = paragraphRegex.exec(fdxXmlText)) !== null) {
            const rawType = (pMatch[2] || '').trim().toLowerCase();
            const body = pMatch[3] || '';

            // Extract text contents inside this paragraph
            let fullText = '';
            let tMatch;
            while ((tMatch = textTagRegex.exec(body)) !== null) {
                fullText += tMatch[1];
            }
            fullText = fullText.replace(/&amp;/g, '&')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&apos;/g, "'")
                .trim();

            if (!fullText) continue;

            let blockType = 'action';
            if (rawType.includes('scene heading')) {
                sceneCount++;
                blockType = 'scene_heading';
            } else if (rawType.includes('character')) {
                blockType = 'character';
            } else if (rawType.includes('dialogue')) {
                blockType = 'dialogue';
            } else if (rawType.includes('parenthetical')) {
                blockType = 'parenthetical';
            } else if (rawType.includes('transition')) {
                blockType = 'transition';
            } else if (rawType.includes('action')) {
                blockType = 'action';
            }

            blocks.push({
                block_type: blockType,
                content: fullText,
                ...(blockType === 'scene_heading' ? { scene_number: sceneCount } : {})
            });
        }

        // Fallback: if no XML paragraphs matched, parse as plain text / Fountain
        if (blocks.length === 0) {
            return this.parseFountain(fdxXmlText);
        }

        return blocks;
    }

    /**
     * Export structured screenplay blocks into standard Fountain text
     * @param {Array<{ block_type: string, content: string }>} blocks
     * @returns {string}
     */
    exportToFountain(blocks: any) {
        if (!blocks || blocks.length === 0) return '';
        const lines: any[] = [];

        for (const block of blocks) {
            const type = block.block_type || block.blockType || block.type;
            const content = (block.content || '').trim();

            switch (type) {
                case 'scene_heading':
                    lines.push('');
                    lines.push(content.toUpperCase());
                    lines.push('');
                    break;
                case 'action':
                    lines.push(content);
                    lines.push('');
                    break;
                case 'character':
                    lines.push('');
                    lines.push(content.toUpperCase());
                    break;
                case 'parenthetical':
                    lines.push(content.startsWith('(') ? content : `(${content})`);
                    break;
                case 'dialogue':
                    lines.push(content);
                    lines.push('');
                    break;
                case 'transition':
                    lines.push('');
                    lines.push(`> ${content.toUpperCase()}`);
                    lines.push('');
                    break;
                default:
                    lines.push(content);
                    lines.push('');
            }
        }

        return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    /**
     * Pre-built Heroic & Blockbuster Beat Sheet Structure Templates
     */
    getStructureTemplates() {
        return {
            three_act: [
                { beat: 1, name: 'Act I: Setup & Normal World', description: 'Establish protagonist, flaw, and status quo.' },
                { beat: 2, name: 'Inciting Incident', description: 'A crisis or call that disrupts the equilibrium.' },
                { beat: 3, name: 'Plot Point 1: Crossing the Threshold', description: 'Protagonist commits to the mission; no turning back.' },
                { beat: 4, name: 'Act II: Rising Confrontation & Fun & Games', description: 'New rules, escalating challenges, allies and enemies.' },
                { beat: 5, name: 'Midpoint Shift', description: 'Stakes become personal; victory shifts to peril.' },
                { beat: 6, name: 'All Is Lost / Dark Night of the Soul', description: 'Total defeat, loss of mentor, rock bottom.' },
                { beat: 7, name: 'Plot Point 2: The Breakthrough', description: 'New resolve, finding the hidden truth.' },
                { beat: 8, name: 'Act III: Climax & Final Confrontation', description: 'Highest stakes battle, sacrifice, and climax.' },
                { beat: 9, name: 'Resolution & New Equilibrium', description: 'Aftermath, transformation, and dawn of a new era.' }
            ],
            hero_journey: [
                { beat: 1, name: 'Ordinary World', description: 'The hero in their mundane or restrained reality.' },
                { beat: 2, name: 'Call to Adventure', description: 'Disruption or mission that beckons the hero.' },
                { beat: 3, name: 'Refusal of the Call', description: 'Doubt, hesitation, or fear of the stakes.' },
                { beat: 4, name: 'Meeting the Mentor', description: 'Guidance, secret knowledge, or signature gear received.' },
                { beat: 5, name: 'Crossing the First Threshold', description: 'Leaving the familiar and stepping into the extraordinary.' },
                { beat: 6, name: 'Tests, Allies & Enemies', description: 'Assembling the team, confronting preliminary trials.' },
                { beat: 7, name: 'Approach to the Inmost Cave', description: 'Reaching the heart of darkness / enemy stronghold.' },
                { beat: 8, name: 'The Supreme Ordeal', description: 'Facing death, greatest fear, and darkest test.' },
                { beat: 9, name: 'Seizing the Sword / Reward', description: 'Claiming the object, power, or insight of triumph.' },
                { beat: 10, name: 'The Road Back', description: 'Retaliation, urgency, and race against the clock.' },
                { beat: 11, name: 'Resurrection / Transformation', description: 'Final trial requiring hero to transcend old self.' },
                { beat: 12, name: 'Return with the Elixir', description: 'Returning transformed with power to heal or save the world.' }
            ],
            save_the_cat: [
                { beat: 1, name: 'Opening Image', description: 'Visual snapshot setting tone, world, and flaw (0% - 1%).' },
                { beat: 2, name: 'Theme Stated', description: 'A passing comment stating the spiritual lesson (5%).' },
                { beat: 3, name: 'Set-up', description: 'The stakes, supporting cast, and ordinary world (1% - 10%).' },
                { beat: 4, name: 'Catalyst', description: 'The inciting life-changing event (10%).' },
                { beat: 5, name: 'Debate', description: 'Can I really take this on? What happens if I do? (10% - 20%).' },
                { beat: 6, name: 'Break into Two', description: 'Active choice to enter the upside-down world (20%).' },
                { beat: 7, name: 'B Story', description: 'Love interest, mentor, or friendship representing theme (22%).' },
                { beat: 8, name: 'Fun and Games', description: 'The core promise of the premise / trailer moments (20% - 50%).' },
                { beat: 9, name: 'Midpoint', description: 'False victory or false defeat; ticking clock starts (50%).' },
                { beat: 10, name: 'Bad Guys Close In', description: 'External pressure and internal team friction (50% - 75%).' },
                { beat: 11, name: 'All Is Lost', description: 'Whiff of death; mentor falls or plan shatters (75%).' },
                { beat: 12, name: 'Dark Night of the Soul', description: 'Grief, realization, and discovering the missing truth (75% - 80%).' },
                { beat: 13, name: 'Break into Three', description: 'The synthesis plan: combining flaw lesson with action (80%).' },
                { beat: 14, name: 'Finale', description: 'Five-point storming the castle climax (80% - 99%).' },
                { beat: 15, name: 'Final Image', description: 'Opposite of opening image: proof of total change (100%).' }
            ],
            blockbuster_action_setpiece: [
                { beat: 1, name: 'The Heist / Tactical Breach', description: 'Surprise incursion into secure or hostile zone.' },
                { beat: 2, name: 'The Alarm / Escalation', description: 'Cover blown; overwhelming counter-force deployed.' },
                { beat: 3, name: 'Dynamic High-Speed Pursuit', description: 'Vehicles, aerial dogfights, or rooftop parkour.' },
                { beat: 4, name: 'Superhuman Showdown', description: 'Clash of signature powers, collateral destruction, and martial skill.' },
                { beat: 5, name: 'Structural Collapse / Ticking Clock', description: 'Catastrophic environment failure; split-second escape.' },
                { beat: 6, name: 'The Aftermath / New Asset Secured', description: 'Dust settles; classified Intel or relic in hand.' }
            ]
        };
    }
}

export default new StoryboardScreenplayParser();
