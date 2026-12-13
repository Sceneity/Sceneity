/**
 * Sceneity Flow Studio — Curated Built-in Starter Templates
 * Production-ready blueprints across commercial, social, cinematic, and audio workflows.
 */

export const BUILT_IN_TEMPLATES = [
    {
        id: 'tpl_master_ai_film_pipeline',
        title: 'Master AI Film Production Pipeline (End-to-End)',
        category: 'film',
        difficulty: 'advanced',
        estimatedCredits: 95,
        thumbnailUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80',
        description: 'Complete 12-stage autonomous film pipeline: INPUT → SCRIPT / IDEA → AI DIRECTOR → STORY → SCENES → STORYBOARD → SHOT GENERATION → VIDEO GENERATION → AUDIO → EDIT → QUALITY CHECK → FINAL VIDEO.',
        nodes: [
            // Stage 1: INPUT
            {
                id: 'node_input',
                type: 'text.input',
                label: '1. Master Input & Logline',
                position: { x: 50, y: 220 },
                config: { text: 'In 2099 Neo-Kyoto, a memory archaeologist uncovers an encrypted emotional resonance that proves human consciousness was duplicated.' }
            },
            // Stage 2: SCRIPT / IDEA
            {
                id: 'node_script_idea',
                type: 'story.idea_to_story',
                label: '2. Script & Narrative Arc',
                position: { x: 440, y: 220 },
                config: { structure: '3-Act Hero Journey', tone: 'Cinematic Cyberpunk Neo-Noir' }
            },
            // Stage 3: AI DIRECTOR
            {
                id: 'node_director',
                type: 'agent.ai_director',
                label: '3. AI Director Agent',
                position: { x: 830, y: 220 },
                config: { style: 'Denis Villeneuve Atmospheric', goal: 'Maximize emotional suspense, dramatic shadows, and sensory realism' }
            },
            // Stage 4: STORY
            {
                id: 'node_story',
                type: 'story.story_to_screenplay',
                label: '4. Story & Screenplay',
                position: { x: 1220, y: 220 },
                config: { format: 'Fountain / Industry Standard', pagesEstimate: 3 }
            },
            // Stage 5: SCENES
            {
                id: 'node_scenes',
                type: 'story.screenplay_to_scenes',
                label: '5. Scene Breakdown',
                position: { x: 1610, y: 220 },
                config: { granularity: 'Full Scenes with Sluglines' }
            },
            // Stage 6: STORYBOARD
            {
                id: 'node_storyboard',
                type: 'story.storyboard_generator',
                label: '6. Storyboard & Shot Deck',
                position: { x: 2000, y: 220 },
                config: { layout: '2x3 Storyboard Grid', sketchStyle: 'Cinematic Concept Board' }
            },
            // Stage 7: SHOT GENERATION (Image Keyframe)
            {
                id: 'node_shot_gen',
                type: 'image.generate',
                label: '7. Shot Generation (Keyframes)',
                position: { x: 2390, y: 150 },
                config: { model: 'Flux 2 Pro', aspectRatio: '16:9', quality: '2K' }
            },
            // Stage 8: VIDEO GENERATION (Motion / Video)
            {
                id: 'node_video_gen',
                type: 'video.generate',
                label: '8. Video Generation (Motion)',
                position: { x: 2780, y: 150 },
                config: { model: 'Veo 3.1 Fast', duration: 8, resolution: '1080p', cameraMotion: 'auto' }
            },
            // Stage 9: AUDIO (Dialogue, Score & SFX)
            {
                id: 'node_audio',
                type: 'audio.generate',
                label: '9. Voiceover & Dialogue Audio',
                position: { x: 2780, y: 480 },
                config: { voice: 'Alice - Clear, Engaging Educator', model: 'Eleven Multilingual v2' }
            },
            // Stage 10: EDIT (Timeline & Concatenation)
            {
                id: 'node_edit',
                type: 'processing.merge_clips',
                label: '10. Edit & Montage Assembly',
                position: { x: 3170, y: 240 },
                config: { transition: 'Crossfade 0.5s' }
            },
            // Stage 11: QUALITY CHECK
            {
                id: 'node_qc',
                type: 'agent.quality_check',
                label: '11. Quality-Check Agent (VQA)',
                position: { x: 3560, y: 240 },
                config: { minScore: 90, autoRejectHallucinations: true }
            },
            // Stage 12: FINAL VIDEO
            {
                id: 'node_final_video',
                type: 'output.final_film',
                label: '12. Final Film Master',
                position: { x: 3950, y: 240 },
                config: { codec: 'ProRes 422 HQ / H.265 Master', colorSpace: 'Rec.709 / Rec.2020 HDR' }
            }
        ],
        edges: [
            { id: 'edge_1_2', source: 'node_input', sourceHandle: 'prompt', target: 'node_script_idea', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
            { id: 'edge_2_3', source: 'node_script_idea', sourceHandle: 'story', target: 'node_director', targetHandle: 'story', sourceType: 'story', targetType: 'story' },
            { id: 'edge_3_4', source: 'node_script_idea', sourceHandle: 'story', target: 'node_story', targetHandle: 'story', sourceType: 'story', targetType: 'story' },
            { id: 'edge_4_5', source: 'node_story', sourceHandle: 'script', target: 'node_scenes', targetHandle: 'script', sourceType: 'script', targetType: 'script' },
            { id: 'edge_5_6', source: 'node_scenes', sourceHandle: 'scene', target: 'node_storyboard', targetHandle: 'shotlist', sourceType: 'scene', targetType: 'shotlist' },
            { id: 'edge_6_7', source: 'node_storyboard', sourceHandle: 'image', target: 'node_shot_gen', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'edge_7_8', source: 'node_shot_gen', sourceHandle: 'image', target: 'node_video_gen', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'edge_4_9', source: 'node_story', sourceHandle: 'text', target: 'node_audio', targetHandle: 'prompt', sourceType: 'text', targetType: 'prompt' },
            { id: 'edge_8_10', source: 'node_video_gen', sourceHandle: 'video', target: 'node_edit', targetHandle: 'clip1', sourceType: 'video', targetType: 'video' },
            { id: 'edge_10_11', source: 'node_edit', sourceHandle: 'video', target: 'node_qc', targetHandle: 'media', sourceType: 'video', targetType: 'any' },
            { id: 'edge_11_12', source: 'node_edit', sourceHandle: 'video', target: 'node_final_video', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'edge_9_12', source: 'node_audio', sourceHandle: 'audio', target: 'node_final_video', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
        ]
    },
    {
        id: 'tpl_storyboard_shot_multi_take',
        title: 'Storyboard Shot 08 Multi-Take & Timeline Handoff',
        category: 'film',
        difficulty: 'intermediate',
        estimatedCredits: 45,
        thumbnailUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80',
        description: 'Storyboard Shot 08 → Character + Location Bibles → Camera & Lens → Prompt Optimizer → Multi-Take Video Generation (Take 01 / 02 / 03) → QC Agent Best Take → Storyboard & Timeline Editor Handoff.',
        nodes: [
            {
                id: 'node_sb_shot_08',
                type: 'storyboard.input',
                label: 'Storyboard Shot 08',
                position: { x: 60, y: 320 },
                config: {
                    shotNumber: 'Shot 08',
                    scene: 'Scene 02: Neon Alley Encounter',
                    visual_prompt: 'Medium close-up of protagonist Maya turning toward camera in neon rain as blue drone sweeps overhead',
                    duration: 5,
                    camera_angle: 'Low Angle Hero',
                    focal_length: '50mm Anamorphic'
                }
            },
            {
                id: 'node_char_bible',
                type: 'story.character_bible',
                label: 'Character Bible (Maya)',
                position: { x: 480, y: 120 },
                config: {
                    castMembers: 'Protagonist: Maya Lin',
                    wardrobe: 'Matte black tactical trenchcoat, glowing teal cybernetic collar',
                    facialFeatures: 'Sharp cheekbones, amber synthetic eyes, short asymmetric dark hair'
                }
            },
            {
                id: 'node_loc_bible',
                type: 'story.location_bible',
                label: 'Location Bible (Neo-Kyoto)',
                position: { x: 480, y: 520 },
                config: {
                    locationName: 'Neo-Kyoto Sector 4 Alleyway',
                    weather: 'Heavy neon rain, wet asphalt reflections, steam vents',
                    lighting: 'Teal & magenta volumetric street signs'
                }
            },
            {
                id: 'node_cam_lens',
                type: 'creative.camera_control',
                label: 'Cinematic Camera & Lens',
                position: { x: 920, y: 320 },
                config: {
                    angle: 'Low Angle Hero Shot',
                    movement: 'Dolly In Push-Through',
                    lens: '50mm Anamorphic T1.9',
                    speed: 'Cinematic Smooth'
                }
            },
            {
                id: 'node_prompt_agent',
                type: 'agent.prompt_optimizer',
                label: 'Prompt Optimizer Agent',
                position: { x: 1340, y: 320 },
                config: {
                    targetEngine: 'Veo 3.1 Fast / Flux Cinematic',
                    promptTemplate: '{{shot.visual_prompt}} featuring {{character.castMembers}} at {{location.locationName}}, shot with {{camera.angle}} and {{camera.movement}}'
                }
            },
            {
                id: 'node_video_take_01',
                type: 'video.generate',
                label: 'Video Model — Take 01',
                position: { x: 1780, y: 120 },
                config: {
                    model: 'Auto',
                    prompt: '{{shot_prompt}}',
                    duration: '5 sec',
                    resolution: '1080p',
                    aspectRatio: '16:9',
                    motion: 'Medium',
                    camera: 'Dolly In',
                    credits: 35,
                    seed: 1042
                }
            },
            {
                id: 'node_video_take_02',
                type: 'video.generate',
                label: 'Video Model — Take 02',
                position: { x: 1780, y: 320 },
                config: {
                    model: 'Auto',
                    prompt: '{{shot_prompt}}',
                    duration: '5 sec',
                    resolution: '1080p',
                    aspectRatio: '16:9',
                    motion: 'Medium',
                    camera: 'Dolly In',
                    credits: 35,
                    seed: 5821
                }
            },
            {
                id: 'node_video_take_03',
                type: 'video.generate',
                label: 'Video Model — Take 03',
                position: { x: 1780, y: 520 },
                config: {
                    model: 'Auto',
                    prompt: '{{shot_prompt}}',
                    duration: '5 sec',
                    resolution: '1080p',
                    aspectRatio: '16:9',
                    motion: 'Medium',
                    camera: 'Dolly In',
                    credits: 35,
                    seed: 9134
                }
            },
            {
                id: 'node_qc_best_take',
                type: 'agent.quality_check',
                label: 'QC Agent — Select Best Take',
                position: { x: 2220, y: 320 },
                config: {
                    minScore: 88,
                    criteria: 'Evaluate facial consistency, motion stability, lighting realism, select Take 02 as primary candidate',
                    autoSelectBestTake: true
                }
            },
            {
                id: 'node_send_storyboard',
                type: 'output.send_to_storyboard',
                label: 'Update Storyboard Shot 08',
                position: { x: 2660, y: 200 },
                config: {
                    targetBoard: 'Active Storyboard Project',
                    shotNumber: 'Shot 08',
                    slot: 'Primary Video Asset'
                }
            },
            {
                id: 'node_send_timeline',
                type: 'output.timeline',
                label: 'Send to Timeline Editor',
                position: { x: 2660, y: 440 },
                config: {
                    targetTrack: 'V1 - Master Cuts',
                    insertMode: 'Append to Scene Sequence',
                    routeEditor: '/video-editor'
                }
            }
        ],
        edges: [
            { id: 'sb_e1', source: 'node_sb_shot_08', sourceHandle: 'storyboard', target: 'node_char_bible', targetHandle: 'character', sourceType: 'storyboard', targetType: 'character' },
            { id: 'sb_e2', source: 'node_sb_shot_08', sourceHandle: 'storyboard', target: 'node_loc_bible', targetHandle: 'location', sourceType: 'storyboard', targetType: 'location' },
            { id: 'sb_e3', source: 'node_sb_shot_08', sourceHandle: 'shotlist', target: 'node_cam_lens', targetHandle: 'control', sourceType: 'shotlist', targetType: 'control' },
            { id: 'sb_e4', source: 'node_char_bible', sourceHandle: 'character', target: 'node_prompt_agent', targetHandle: 'prompt', sourceType: 'character', targetType: 'prompt' },
            { id: 'sb_e5', source: 'node_loc_bible', sourceHandle: 'location', target: 'node_prompt_agent', targetHandle: 'prompt', sourceType: 'location', targetType: 'prompt' },
            { id: 'sb_e6', source: 'node_cam_lens', sourceHandle: 'prompt', target: 'node_prompt_agent', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
            { id: 'sb_e7', source: 'node_prompt_agent', sourceHandle: 'prompt', target: 'node_video_take_01', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
            { id: 'sb_e8', source: 'node_prompt_agent', sourceHandle: 'prompt', target: 'node_video_take_02', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
            { id: 'sb_e9', source: 'node_prompt_agent', sourceHandle: 'prompt', target: 'node_video_take_03', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
            { id: 'sb_e10', source: 'node_video_take_01', sourceHandle: 'video', target: 'node_qc_best_take', targetHandle: 'media', sourceType: 'video', targetType: 'any' },
            { id: 'sb_e11', source: 'node_video_take_02', sourceHandle: 'video', target: 'node_qc_best_take', targetHandle: 'media', sourceType: 'video', targetType: 'any' },
            { id: 'sb_e12', source: 'node_video_take_03', sourceHandle: 'video', target: 'node_qc_best_take', targetHandle: 'media', sourceType: 'video', targetType: 'any' },
            { id: 'sb_e13', source: 'node_qc_best_take', sourceHandle: 'condition', target: 'node_send_storyboard', targetHandle: 'storyboard', sourceType: 'condition', targetType: 'storyboard' },
            { id: 'sb_e14', source: 'node_qc_best_take', sourceHandle: 'condition', target: 'node_send_timeline', targetHandle: 'video', sourceType: 'condition', targetType: 'video' }
        ]
    },
    {
        id: 'tpl_ai_image_pipeline',
        title: 'AI Image Upscale & Enhancement Pipeline',
        category: 'general',
        difficulty: 'beginner',
        estimatedCredits: 12,
        thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
        description: 'Generate high-fidelity concept art with Flux Schnell, remove background, and apply 4x AI upscaling.',
        nodes: [
            {
                id: 'node_prompt',
                type: 'input.text',
                title: 'Subject & Style Prompt',
                position: { x: 100, y: 150 },
                config: { text: 'A cyberpunk street samurai standing in the rain, neon volumetric lighting, hyperdetailed 8k' }
            },
            {
                id: 'node_img_gen',
                type: 'ai.image_gen',
                title: 'Flux Image Generator',
                position: { x: 480, y: 150 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '16:9' }
            },
            {
                id: 'node_bg_remove',
                type: 'processing.background_remove',
                title: 'Background Remover',
                position: { x: 860, y: 150 },
                config: {}
            },
            {
                id: 'node_upscale',
                type: 'processing.image_upscale',
                title: '4x AI Super-Resolution',
                position: { x: 1240, y: 150 },
                config: { scale: 4 }
            }
        ],
        edges: [
            { id: 'e1', source: 'node_prompt', sourceHandle: 'text', target: 'node_img_gen', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_img_gen', sourceHandle: 'image', target: 'node_bg_remove', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'e3', source: 'node_bg_remove', sourceHandle: 'image', target: 'node_upscale', targetHandle: 'image', sourceType: 'image', targetType: 'image' }
        ]
    },
    {
        id: 'tpl_product_ad',
        title: 'Ecommerce 3D Product Advertisement',
        category: 'marketing',
        difficulty: 'intermediate',
        estimatedCredits: 28,
        thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
        description: 'Create studio product photography, generate marketing voiceover with ElevenLabs, and render motion video.',
        nodes: [
            {
                id: 'node_prod_title',
                type: 'input.text',
                title: 'Product Description',
                position: { x: 100, y: 120 },
                config: { text: 'Luxury minimalist matte black chronograph watch floating on marble pedestal' }
            },
            {
                id: 'node_copywriter',
                type: 'ai.text_gen',
                title: 'Marketing Copywriter (GPT-4o)',
                position: { x: 480, y: 300 },
                config: { model: 'gpt-4o', prompt: 'Write an intense, premium 15-second commercial script for: {{text}}' }
            },
            {
                id: 'node_prod_shot',
                type: 'ai.image_gen',
                title: 'Commercial Product Shot',
                position: { x: 480, y: 100 },
                config: { model: 'fal-ai/flux/dev', aspectRatio: '16:9' }
            },
            {
                id: 'node_motion',
                type: 'ai.video_gen',
                title: 'Cinematic Camera Orbit',
                position: { x: 880, y: 100 },
                config: { model: 'kling/v1.5/pro', duration: 5 }
            },
            {
                id: 'node_voiceover',
                type: 'ai.audio_gen',
                title: 'Studio Voiceover (ElevenLabs)',
                position: { x: 880, y: 320 },
                config: { voice: 'Adam', provider: 'elevenlabs' }
            },
            {
                id: 'node_comp',
                type: 'output.send_to_project',
                title: 'Ad Master Timeline',
                position: { x: 1280, y: 180 },
                config: {}
            }
        ],
        edges: [
            { id: 'e1', source: 'node_prod_title', sourceHandle: 'text', target: 'node_prod_shot', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_prod_title', sourceHandle: 'text', target: 'node_copywriter', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e3', source: 'node_prod_shot', sourceHandle: 'image', target: 'node_motion', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'e4', source: 'node_copywriter', sourceHandle: 'text', target: 'node_voiceover', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e5', source: 'node_motion', sourceHandle: 'video', target: 'node_comp', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'e6', source: 'node_voiceover', sourceHandle: 'audio', target: 'node_comp', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
        ]
    },
    {
        id: 'tpl_youtube_shorts',
        title: 'Viral YouTube Shorts Auto-Pipeline',
        category: 'marketing',
        difficulty: 'intermediate',
        estimatedCredits: 22,
        thumbnailUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&auto=format&fit=crop&q=80',
        description: 'Generate vertical 9:16 viral hooks, AI motion scenes, voice narration, and background track.',
        nodes: [
            {
                id: 'node_topic',
                type: 'input.text',
                title: 'Shorts Hook & Topic',
                position: { x: 100, y: 180 },
                config: { text: 'Top 3 ancient mysteries that scientists still cannot explain' }
            },
            {
                id: 'node_script',
                type: 'ai.text_gen',
                title: 'Viral Script Generator',
                position: { x: 480, y: 100 },
                config: { model: 'gpt-4o', systemPrompt: 'Write an engaging 30s TikTok/Shorts hook.' }
            },
            {
                id: 'node_visual',
                type: 'ai.image_gen',
                title: 'Vertical Scene Keyframe',
                position: { x: 480, y: 320 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '9:16' }
            },
            {
                id: 'node_anim',
                type: 'ai.video_gen',
                title: 'Vertical Motion Video',
                position: { x: 880, y: 320 },
                config: { model: 'wan-ai/wan-2.1', aspectRatio: '9:16' }
            },
            {
                id: 'node_audio',
                type: 'ai.audio_gen',
                title: 'Dynamic Narrator',
                position: { x: 880, y: 100 },
                config: { voice: 'Rachel', provider: 'elevenlabs' }
            },
            {
                id: 'node_master',
                type: 'output.send_to_project',
                title: '9:16 Video Master',
                position: { x: 1260, y: 200 },
                config: {}
            }
        ],
        edges: [
            { id: 'e1', source: 'node_topic', sourceHandle: 'text', target: 'node_script', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_topic', sourceHandle: 'text', target: 'node_visual', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e3', source: 'node_script', sourceHandle: 'text', target: 'node_audio', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e4', source: 'node_visual', sourceHandle: 'image', target: 'node_anim', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'e5', source: 'node_anim', sourceHandle: 'video', target: 'node_master', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'e6', source: 'node_audio', sourceHandle: 'audio', target: 'node_master', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
        ]
    },
    {
        id: 'tpl_instagram_reel',
        title: 'Fashion & Aesthetic Instagram Reel',
        category: 'marketing',
        difficulty: 'intermediate',
        estimatedCredits: 20,
        thumbnailUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&auto=format&fit=crop&q=80',
        description: 'Aesthetic high-fashion portrait generation, subtle wind movement, and rhythmic beat generation.',
        nodes: [
            {
                id: 'node_look',
                type: 'input.text',
                title: 'Aesthetic Moodboard',
                position: { x: 100, y: 160 },
                config: { text: 'Editorial haute couture portrait, flowing silk veil, sunset golden hour backlight, film grain' }
            },
            {
                id: 'node_shot',
                type: 'ai.image_gen',
                title: 'Editorial Portrait',
                position: { x: 480, y: 120 },
                config: { model: 'fal-ai/flux/dev', aspectRatio: '9:16' }
            },
            {
                id: 'node_music',
                type: 'ai.music_gen',
                title: 'Lo-Fi Chill Beats',
                position: { x: 480, y: 340 },
                config: { prompt: 'ambient melodic deep house chill synthwave loop', duration: 15 }
            },
            {
                id: 'node_video',
                type: 'ai.video_gen',
                title: 'Fluid Motion',
                position: { x: 880, y: 120 },
                config: { model: 'kling/v1.5/pro', duration: 5 }
            },
            {
                id: 'node_export',
                type: 'output.send_to_project',
                title: 'Reel Master',
                position: { x: 1260, y: 220 },
                config: {}
            }
        ],
        edges: [
            { id: 'e1', source: 'node_look', sourceHandle: 'text', target: 'node_shot', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_shot', sourceHandle: 'image', target: 'node_video', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'e3', source: 'node_video', sourceHandle: 'video', target: 'node_export', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'e4', source: 'node_music', sourceHandle: 'audio', target: 'node_export', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
        ]
    },
    {
        id: 'tpl_social_media_pack',
        title: 'Multi-Format Social Media Creative Pack',
        category: 'marketing',
        difficulty: 'advanced',
        estimatedCredits: 16,
        thumbnailUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&auto=format&fit=crop&q=80',
        description: 'Single prompt automatically generated across 1:1, 16:9, and 9:16 aspect ratios with brand overlay.',
        nodes: [
            {
                id: 'node_theme',
                type: 'input.text',
                title: 'Campaign Visual Theme',
                position: { x: 100, y: 250 },
                config: { text: 'Futuristic electric vehicle charging in serene Nordic alpine landscape' }
            },
            {
                id: 'node_sq',
                type: 'ai.image_gen',
                title: 'Instagram Post (1:1)',
                position: { x: 500, y: 80 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '1:1' }
            },
            {
                id: 'node_wide',
                type: 'ai.image_gen',
                title: 'Twitter / Web Banner (16:9)',
                position: { x: 500, y: 280 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '16:9' }
            },
            {
                id: 'node_story',
                type: 'ai.image_gen',
                title: 'Story / TikTok (9:16)',
                position: { x: 500, y: 480 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '9:16' }
            },
            {
                id: 'node_vault_1',
                type: 'output.save_asset',
                title: 'Save Feed Asset',
                position: { x: 920, y: 80 },
                config: { title: 'Social Feed 1:1' }
            },
            {
                id: 'node_vault_2',
                type: 'output.save_asset',
                title: 'Save Banner Asset',
                position: { x: 920, y: 280 },
                config: { title: 'Social Banner 16:9' }
            },
            {
                id: 'node_vault_3',
                type: 'output.save_asset',
                title: 'Save Story Asset',
                position: { x: 920, y: 480 },
                config: { title: 'Social Story 9:16' }
            }
        ],
        edges: [
            { id: 'e1', source: 'node_theme', sourceHandle: 'text', target: 'node_sq', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_theme', sourceHandle: 'text', target: 'node_wide', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e3', source: 'node_theme', sourceHandle: 'text', target: 'node_story', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e4', source: 'node_sq', sourceHandle: 'image', target: 'node_vault_1', targetHandle: 'asset', sourceType: 'image', targetType: 'asset' },
            { id: 'e5', source: 'node_wide', sourceHandle: 'image', target: 'node_vault_2', targetHandle: 'asset', sourceType: 'image', targetType: 'asset' },
            { id: 'e6', source: 'node_story', sourceHandle: 'image', target: 'node_vault_3', targetHandle: 'asset', sourceType: 'image', targetType: 'asset' }
        ]
    },
    {
        id: 'tpl_video_enhancement',
        title: 'Video Trim, Upscale & Master Enhancement',
        category: 'general',
        difficulty: 'intermediate',
        estimatedCredits: 18,
        thumbnailUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=600&auto=format&fit=crop&q=80',
        description: 'Input raw footage, trim precise start/end markers, and apply AI video upscaler to 4K resolution.',
        nodes: [
            {
                id: 'node_vid_in',
                type: 'input.video',
                title: 'Raw Video Footage',
                position: { x: 100, y: 150 },
                config: { url: '' }
            },
            {
                id: 'node_trim',
                type: 'processing.video_trim',
                title: 'Trim 5-Second Highlight',
                position: { x: 480, y: 150 },
                config: { startSeconds: 0, durationSeconds: 5 }
            },
            {
                id: 'node_vid_upscale',
                type: 'processing.video_upscale',
                title: 'AI 4K Video Upscale',
                position: { x: 880, y: 150 },
                config: { scale: 2 }
            },
            {
                id: 'node_out',
                type: 'output.export',
                title: 'High-Res Video Master',
                position: { x: 1260, y: 150 },
                config: { format: 'mp4' }
            }
        ],
        edges: [
            { id: 'e1', source: 'node_vid_in', sourceHandle: 'video', target: 'node_trim', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'e2', source: 'node_trim', sourceHandle: 'video', target: 'node_vid_upscale', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
            { id: 'e3', source: 'node_vid_upscale', sourceHandle: 'video', target: 'node_out', targetHandle: 'video', sourceType: 'video', targetType: 'video' }
        ]
    },
    {
        id: 'tpl_podcast_generator',
        title: 'Automated Dialogue & Podcast Scene',
        category: 'audio',
        difficulty: 'intermediate',
        estimatedCredits: 15,
        thumbnailUrl: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=600&auto=format&fit=crop&q=80',
        description: 'Generate multi-host conversation scripts, dual voice synthesis, and dynamic podcast backdrop.',
        nodes: [
            {
                id: 'node_topic',
                type: 'input.text',
                title: 'Episode Debate Topic',
                position: { x: 100, y: 180 },
                config: { text: 'Will artificial intelligence replace human screenwriters in Hollywood?' }
            },
            {
                id: 'node_script',
                type: 'ai.text_gen',
                title: 'Dialogue Scriptwriter',
                position: { x: 480, y: 100 },
                config: { prompt: 'Write a two-person debate between Host A and Host B about: {{text}}' }
            },
            {
                id: 'node_studio_img',
                type: 'ai.image_gen',
                title: 'Neon Podcast Studio',
                position: { x: 480, y: 320 },
                config: { model: 'fal-ai/flux/schnell', prompt: 'Modern dimly lit recording podcast studio with Shure microphones' }
            },
            {
                id: 'node_voice',
                type: 'ai.audio_gen',
                title: 'ElevenLabs Voice Engine',
                position: { x: 880, y: 100 },
                config: { voice: 'Adam', provider: 'elevenlabs' }
            },
            {
                id: 'node_comp',
                type: 'output.send_to_project',
                title: 'Podcast Episode Master',
                position: { x: 1260, y: 200 },
                config: {}
            }
        ],
        edges: [
            { id: 'e1', source: 'node_topic', sourceHandle: 'text', target: 'node_script', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_script', sourceHandle: 'text', target: 'node_voice', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e3', source: 'node_studio_img', sourceHandle: 'image', target: 'node_comp', targetHandle: 'video', sourceType: 'image', targetType: 'video' },
            { id: 'e4', source: 'node_voice', sourceHandle: 'audio', target: 'node_comp', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
        ]
    },
    {
        id: 'tpl_thumbnail_generator',
        title: 'Click-Worthy YouTube Thumbnail Creator',
        category: 'marketing',
        difficulty: 'beginner',
        estimatedCredits: 8,
        thumbnailUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80',
        description: 'Generate high-contrast, emotive facial expressions and vibrant backgrounds tailored for YouTube CTR.',
        nodes: [
            {
                id: 'node_thumb_idea',
                type: 'input.text',
                title: 'Video Title & Emotion',
                position: { x: 100, y: 150 },
                config: { text: 'I Tested the Top 5 AI Video Models — Shoked Reaction with Glowing Neon Hologram' }
            },
            {
                id: 'node_thumb_render',
                type: 'ai.image_gen',
                title: 'High CTR Thumbnail Generator',
                position: { x: 480, y: 150 },
                config: { model: 'fal-ai/flux/schnell', aspectRatio: '16:9' }
            },
            {
                id: 'node_upscale',
                type: 'processing.image_upscale',
                title: 'Sharpen & Upscale 2x',
                position: { x: 880, y: 150 },
                config: { scale: 2 }
            },
            {
                id: 'node_save',
                type: 'output.save_asset',
                title: 'Save to Vault',
                position: { x: 1260, y: 150 },
                config: { title: 'YouTube Thumbnail Final' }
            }
        ],
        edges: [
            { id: 'e1', source: 'node_thumb_idea', sourceHandle: 'text', target: 'node_thumb_render', targetHandle: 'prompt', sourceType: 'text', targetType: 'text' },
            { id: 'e2', source: 'node_thumb_render', sourceHandle: 'image', target: 'node_upscale', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
            { id: 'e3', source: 'node_upscale', sourceHandle: 'image', target: 'node_save', targetHandle: 'asset', sourceType: 'image', targetType: 'asset' }
        ]
    }
];

export default BUILT_IN_TEMPLATES;
