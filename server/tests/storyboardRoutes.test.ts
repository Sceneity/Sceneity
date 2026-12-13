import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import continuityEngine from '../features/storyboard/services/continuityEngine.js';
import storyboardAiService from '../features/storyboard/services/storyboardAiService.js';

console.log('🧪 Running Storyboard Studio & Continuity Engine Integration Tests...');

async function runTests() {
    let testUserId = null;
    let testStoryboardId = null;
    let duplicateSbId = null;
    let importedSbId = null;

    try {
        // 1. Fetch test user
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping DB test: No users found');
            return;
        }
        testUserId = userRes.rows[0].id;

        // 2. Test Storyboard creation
        const createdSb = await storyboardRepository.createStoryboard({
            userId: testUserId,
            title: 'Neo-Tokyo Cyberpunk Detective',
            prompt: 'A futuristic detective investigates a rogue Android in rain-slicked Neo-Tokyo',
            style: 'cyberpunk',
            aspectRatio: '16:9'
        });
        assert(createdSb.id, 'Storyboard ID must exist');
        assert.strictEqual(createdSb.title, 'Neo-Tokyo Cyberpunk Detective');
        testStoryboardId = createdSb.id;
        console.log(`✅ Created storyboard: ${createdSb.id}`);

        // 3. Test Scene creation
        const scene1 = await storyboardRepository.createScene({
            storyboardId: testStoryboardId,
            sceneNumber: 1,
            duration: 8.0,
            description: 'Neon alley confrontation',
            musicMood: 'Dark synthwave',
            visualPrompt: 'Rain soaked neon alleyway with steam rising'
        });
        assert(scene1.id, 'Scene ID must exist');
        assert.strictEqual(scene1.scene_number, 1);
        console.log(`✅ Created Scene 1: ${scene1.id}`);

        // 4. Test Shot creation with intentional continuity variations
        const shot1 = await storyboardRepository.createShot({
            sceneId: scene1.id,
            shotNumber: 1,
            title: 'Detective intro',
            cameraAngle: 'wide_angle',
            movement: 'pan_right',
            duration: 4.0,
            visualPrompt: 'Detective wearing a black trenchcoat under rainy midnight neon glow',
            stylePreset: 'cyberpunk'
        });

        const shot2 = await storyboardRepository.createShot({
            sceneId: scene1.id,
            shotNumber: 2,
            title: 'Detective close-up',
            cameraAngle: 'close_up',
            movement: 'static',
            duration: 4.0,
            visualPrompt: 'Detective wearing a brown leather jacket in harsh midday sunlight',
            stylePreset: 'anime' // intentional style + wardrobe + lighting mismatch!
        });
        assert(shot1.id && shot2.id, 'Shots must be created');
        console.log(`✅ Created Shot 1 (${shot1.id}) and Shot 2 (${shot2.id})`);

        // 5. Test Shot Duplication & Reordering
        const dupShot = await storyboardRepository.duplicateShot(shot1.id);
        assert(dupShot.id, 'Duplicate shot should have an ID');
        assert.strictEqual(dupShot.shot_number, 2, 'Duplicate shot should be inserted at position 2');
        console.log(`✅ Duplicated shot: ${dupShot.id} at number ${dupShot.shot_number}`);

        await storyboardRepository.reorderShots(scene1.id, [shot2.id, shot1.id, dupShot.id]);
        const reorderedShot2 = await storyboardRepository.getShotById(shot2.id);
        assert.strictEqual(reorderedShot2.shot_number, 1, 'Shot 2 should now be at position 1');
        console.log('✅ Shot reordering verified successfully');

        // 6. Test Scene Duplication & Reordering
        const sbAfterSceneDup = await storyboardRepository.duplicateScene(scene1.id);
        assert.strictEqual(sbAfterSceneDup.scenes.length, 2, 'Storyboard should have 2 scenes after scene duplication');
        console.log(`✅ Scene duplicated: new scene created with ${sbAfterSceneDup.scenes[1].shots.length} cloned shots`);

        const sceneIds = sbAfterSceneDup.scenes.map((s: any) => s.id);
        await storyboardRepository.reorderScenes(testStoryboardId, testUserId, [sceneIds[1], sceneIds[0]]);
        const sbAfterSceneReorder = await storyboardRepository.getStoryboardById(testStoryboardId, testUserId);
        assert.strictEqual(sbAfterSceneReorder.scenes[0].id, sceneIds[1], 'Scene order should be flipped');
        console.log('✅ Scene reordering verified successfully');

        // 7. Test Storyboard Duplication
        const duplicatedSb = await storyboardRepository.duplicateStoryboard(testStoryboardId, testUserId, 'Cloned Project');
        assert(duplicatedSb.id, 'Duplicated storyboard must exist');
        assert.strictEqual(duplicatedSb.title, 'Cloned Project');
        assert.strictEqual(duplicatedSb.scenes.length, 2);
        duplicateSbId = duplicatedSb.id;
        console.log(`✅ Duplicated entire Storyboard project: ${duplicatedSb.id}`);

        // 8. Test Shot Generation History & Active Media
        await pool.query(
            `INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status)
             VALUES ($1, $2, 'image', 'Test prompt', 'https://example.com/take1.jpg', 15, 'completed')`,
            [shot1.id, testUserId]
        );
        const history = await storyboardRepository.getShotGenerations(shot1.id);
        assert(history.length >= 1, 'Should find at least 1 shot generation');
        const updatedShot = await storyboardRepository.setShotActiveMedia(shot1.id, {
            generationId: history[0].id,
            modality: 'image'
        });
        assert.strictEqual(updatedShot.image_url, 'https://example.com/take1.jpg');
        console.log('✅ Shot generation history and active media assignment verified');

        // 9. Test Continuity Engine Detection
        const fullSb = await storyboardRepository.getStoryboardById(testStoryboardId, testUserId);
        const audit = continuityEngine.auditStoryboard(fullSb.scenes);
        assert(!audit.valid, 'Continuity audit should catch intentional discrepancies');
        assert(audit.warningsCount >= 2, `Expected multiple continuity warnings, found ${audit.warningsCount}`);
        const warningTypes = audit.warnings.map(w => w.type);
        assert(warningTypes.includes('wardrobe_mismatch'), 'Should detect wardrobe mismatch');
        assert(warningTypes.includes('style_divergence'), 'Should detect style divergence');
        console.log(`✅ Continuity Engine successfully identified: ${warningTypes.join(', ')}`);

        // 10. Test Storyboard -> Timeline Export
        const timelineExport = await storyboardRepository.exportToTimeline(testStoryboardId, testUserId);
        assert(timelineExport.projectId, 'Timeline export must generate a video_editor_project');
        console.log(`✅ Exported to Video Editor Timeline project: ${timelineExport.projectId}`);

        // 11. Test Storyboard -> Flow DAG Conversion
        const flow = await storyboardAiService.convertStoryboardToFlow(fullSb, fullSb.scenes, testUserId);
        assert(flow.id, 'Converted Flow must be created in database');
        console.log(`✅ Converted Storyboard to Flow DAG: ${flow.id}`);
        await pool.query('DELETE FROM flows WHERE id = $1', [flow.id]);

        // 12. Test Storyboard JSON Export & Import
        const jsonExport = await (storyboardRepository as any).exportStoryboardJson(testStoryboardId, testUserId);
        assert(jsonExport.storyboard.scenes.length >= 2, 'Exported JSON must contain scenes');
        const importedSb = await storyboardRepository.importStoryboardJson(testUserId, jsonExport);
        assert(importedSb.id, 'Imported storyboard must be created');
        importedSbId = importedSb.id;
        console.log(`✅ Storyboard JSON Export & Import verified (created ${importedSb.id})`);

        // 13. Test Storyboard PDF Generation
        const pdfBuffer = await storyboardAiService.generateStoryboardPdf(fullSb);
        assert(Buffer.isBuffer(pdfBuffer), 'PDF result must be a Buffer');
        assert(pdfBuffer.length > 500, 'PDF buffer should be non-trivial size');
        console.log(`✅ Storyboard PDF generated successfully (${pdfBuffer.length} bytes)`);

        // 14. Test Character, Location & Prop Bibles
        const character = await storyboardRepository.createCharacter({
            storyboardId: testStoryboardId,
            userId: testUserId,
            name: 'Kaelen Vance',
            role: 'Protagonist',
            physicalAttributes: { hair: 'Dark silver', eyes: 'Cybernetic blue' }
        });
        assert(character.id, 'Character must be created');
        const characters = await storyboardRepository.getCharacters(testStoryboardId, testUserId);
        assert.strictEqual(characters.length, 1, 'Should have 1 character');

        const location = await storyboardRepository.createLocation({
            storyboardId: testStoryboardId,
            userId: testUserId,
            name: 'Neon Alleyway',
            type: 'EXT',
            weather: 'Rainy'
        });
        assert(location.id, 'Location must be created');

        const prop = await storyboardRepository.createProp({
            storyboardId: testStoryboardId,
            userId: testUserId,
            name: 'Quantum Data Drive',
            color: 'Chrome'
        });
        assert(prop.id, 'Prop must be created');

        // Test Character Outfits
        const outfit = await storyboardRepository.createCharacterOutfit({
            characterId: character.id,
            name: 'Tactical Trenchcoat (Night)',
            description: 'Matte black Kevlar trenchcoat with high collar',
            style: 'Cyberpunk Combat'
        });
        assert(outfit.id, 'Outfit must have an ID');
        const outfitsList = await storyboardRepository.getCharacterOutfits(character.id);
        assert.strictEqual(outfitsList.length, 1, 'Should have 1 outfit');
        console.log(`✅ Character Outfits verified: ${outfit.name}`);

        // Test Location Variants
        const variant = await storyboardRepository.createLocationVariant({
            locationId: location.id,
            name: 'Rooftop Helipad',
            environmentType: 'EXT',
            lighting: 'Cyan and magenta neon'
        });
        assert(variant.id, 'Variant must have an ID');
        const variantsList = await storyboardRepository.getLocationVariants(location.id);
        assert.strictEqual(variantsList.length, 1, 'Should have 1 variant');
        console.log(`✅ Location Variants verified: ${variant.name}`);

        // Verify Continuity 2.0 score structure
        const continuityResult = continuityEngine.auditStoryboard([scene1], {
            characters: [character],
            locations: [location],
            props: [prop]
        });
        assert(typeof continuityResult.overallScore === 'number', 'Overall continuity score must be numeric');
        assert(continuityResult.scores.characters, 'Must have characters category score');
        assert(continuityResult.scores.wardrobe, 'Must have wardrobe category score');
        console.log(`✅ Continuity 2.0 Score verified: ${continuityResult.overallScore}% (Categories: Wardrobe ${continuityResult.scores.wardrobe.status}, Style ${continuityResult.scores.style.status})`);

        // 15. Test Cross-Scene Drag & Drop Movement
        const movedSb = await storyboardRepository.moveShotCrossScene({
            shotId: shot1.id,
            sourceSceneId: scene1.id,
            targetSceneId: sbAfterSceneDup.scenes[1].id,
            targetIndex: 0,
            userId: testUserId
        });
        assert(movedSb, 'Moved storyboard must be returned');
        console.log(`✅ Cross-scene drag-and-drop movement verified successfully`);

        // 16. Test Animatic Timeline
        const animatic = await (storyboardRepository as any).getAnimaticTimeline(testStoryboardId, testUserId);
        assert(animatic.shots.length > 0, 'Animatic must contain shots');
        assert(animatic.totalDuration > 0, 'Total duration must be greater than zero');
        console.log(`✅ Animatic timeline verified (${animatic.shots.length} shots, ${animatic.totalDuration}s total)`);

        // 17. Test Versioning, Comments & Moodboard References
        const version = await storyboardRepository.createVersion(testStoryboardId, testUserId, 'Director Cut Draft');
        assert(version && version.version_number === 1, 'Version must be created');
        const versions = await storyboardRepository.listVersions(testStoryboardId);
        assert(versions.length >= 1, 'Version list must contain created version');
        console.log(`✅ Version history snapshot verified: ${version.title} (v${version.version_number})`);

        const comment = await storyboardRepository.addComment({
            storyboardId: testStoryboardId,
            shotId: shot1.id,
            userId: testUserId,
            authorName: 'Director AI',
            content: 'Check lighting contrast in the foreground',
            timecode: 2.5
        });
        assert(comment && comment.content, 'Comment must be saved');
        const comments = await storyboardRepository.getComments(testStoryboardId);
        assert(comments.length >= 1, 'Comments list must return posted comment');
        console.log(`✅ Review comments & collaboration verified (${comments.length} comment)`);

        const ref = await storyboardRepository.addReference({
            storyboardId: testStoryboardId,
            shotId: shot1.id,
            type: 'style',
            url: 'https://images.unsplash.com/photo-cinematic-cyberpunk.jpg',
            title: 'Blade Runner 2049 lighting mood',
            notes: 'High cyan rim light'
        });
        assert(ref && ref.url, 'Reference moodboard item must be saved');
        const references = await storyboardRepository.getReferences(testStoryboardId);
        assert(references.length >= 1, 'References list must return added reference');
        console.log(`✅ Visual moodboard & reference tracking verified (${references.length} ref)`);

        // 18. Test Cascade Deletion
        await (storyboardRepository as any).deleteStoryboard(testStoryboardId, testUserId);
        const orphanCheck = await pool.query('SELECT * FROM shots WHERE id = $1', [shot1.id]);
        assert.strictEqual(orphanCheck.rows.length, 0, 'Shots must cascade delete with storyboard');
        testStoryboardId = null;

        if (duplicateSbId) {
            await (storyboardRepository as any).deleteStoryboard(duplicateSbId, testUserId);
            duplicateSbId = null;
        }
        if (importedSbId) {
            await (storyboardRepository as any).deleteStoryboard(importedSbId, testUserId);
            importedSbId = null;
        }

        console.log('🎉 All Storyboard, Scenes, Shots, Generations, and Continuity tests passed successfully!');
    } catch (err) {
        console.error('❌ Storyboard test failed:', err);
        throw err;
    } finally {
        if (testStoryboardId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [testStoryboardId]).catch(() => {});
        }
        if (duplicateSbId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [duplicateSbId]).catch(() => {});
        }
        if (importedSbId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [importedSbId]).catch(() => {});
        }
        await pool.end();
    }
}

runTests().catch(() => process.exit(1));
