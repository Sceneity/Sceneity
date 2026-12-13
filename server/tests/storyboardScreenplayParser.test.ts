import assert from 'assert';
import storyboardScreenplayParser from '../features/storyboard/services/storyboardScreenplayParser.js';

console.log('Testing StoryboardScreenplayParser...');

// Test 1: Fountain parsing
const sampleFountain = `
# ACT I

INT. CRYPTIC ARCHIVE - NIGHT

Rain drums heavily against the glass. MARCUS (30s) checks his weapons.

MARCUS
(whispering)
The seal has been breached.

ELENA
We have less than three minutes.

> SMASH CUT TO:
`;

const blocks = storyboardScreenplayParser.parseFountain(sampleFountain);
console.log(`Parsed ${blocks.length} blocks from sample Fountain.`);
assert(blocks.length >= 6, 'Should parse at least 6 blocks');
assert.strictEqual(blocks.find(b => b.block_type === 'scene_heading')?.content, 'INT. CRYPTIC ARCHIVE - NIGHT');
assert.strictEqual(blocks.find(b => b.block_type === 'character')?.content, 'MARCUS');
assert.strictEqual(blocks.find(b => b.block_type === 'parenthetical')?.content, '(whispering)');
assert.strictEqual(blocks.find(b => b.block_type === 'dialogue')?.content, 'The seal has been breached.');
assert.strictEqual(blocks.find(b => b.block_type === 'transition')?.content, 'SMASH CUT TO:');
console.log('✓ Fountain parsing test passed.');

// Test 2: FDX parsing
const sampleFdx = `
<FinalDraft DocumentType="Script" Template="No" Version="4">
  <Content>
    <Paragraph Type="Scene Heading">
      <Text>EXT. ORBITAL PLATFORM - SUNSET</Text>
    </Paragraph>
    <Paragraph Type="Action">
      <Text>Solar flares illuminate the titanium hull.</Text>
    </Paragraph>
    <Paragraph Type="Character">
      <Text>COMMANDER VANCE</Text>
    </Paragraph>
    <Paragraph Type="Dialogue">
      <Text>Engage defensive shields.</Text>
    </Paragraph>
  </Content>
</FinalDraft>
`;

const fdxBlocks = storyboardScreenplayParser.parseFDX(sampleFdx);
console.log(`Parsed ${fdxBlocks.length} blocks from sample FDX.`);
assert.strictEqual(fdxBlocks.length, 4, 'Should parse exactly 4 blocks from FDX');
assert.strictEqual(fdxBlocks[0].block_type, 'scene_heading');
assert.strictEqual(fdxBlocks[0].content, 'EXT. ORBITAL PLATFORM - SUNSET');
assert.strictEqual(fdxBlocks[2].block_type, 'character');
assert.strictEqual(fdxBlocks[2].content, 'COMMANDER VANCE');
console.log('✓ FDX parsing test passed.');

// Test 3: Structure Templates
const templates = storyboardScreenplayParser.getStructureTemplates();
assert(templates.three_act.length === 9, 'Three-act should have 9 beats');
assert(templates.hero_journey.length === 12, "Hero's journey should have 12 stages");
assert(templates.save_the_cat.length === 15, 'Save the cat should have 15 beats');
assert(templates.blockbuster_action_setpiece.length === 6, 'Action setpiece should have 6 beats');
console.log('✓ Narrative structure templates test passed.');

// Test 4: Export to Fountain
const exportedFountain = storyboardScreenplayParser.exportToFountain(blocks);
assert(exportedFountain.includes('INT. CRYPTIC ARCHIVE - NIGHT'), 'Exported Fountain should include scene heading');
assert(exportedFountain.includes('MARCUS'), 'Exported Fountain should include character');
console.log('✓ Export to Fountain test passed.');

console.log('ALL SCREENPLAY TESTS PASSED SUCCESSFULLY! 🎉');
