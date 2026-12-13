import { z } from 'zod';

export const createStoryboardSchema = z.object({
    title: z.string().min(1).max(255).default('Untitled Storyboard'),
    prompt: z.string().max(4000).optional().default(''),
    style: z.string().max(50).default('cinematic'),
    aspectRatio: z.string().max(20).default('16:9'),
    metadata: z.record(z.string(), z.any()).default({})
});

export const updateStoryboardSchema = z.object({
    title: z.string().min(1).max(255).optional(),
    prompt: z.string().max(4000).optional(),
    style: z.string().max(50).optional(),
    aspectRatio: z.string().max(20).optional(),
    status: z.string().max(50).optional(),
    fps: z.number().optional(),
    targetRuntime: z.number().optional(),
    genre: z.string().max(100).optional(),
    mood: z.string().max(100).optional(),
    screenplayText: z.string().optional(),
    metadata: z.record(z.string(), z.any()).optional()
});

export const duplicateStoryboardSchema = z.object({
    title: z.string().min(1).max(255).optional().nullable()
});

export const createSceneSchema = z.object({
    sceneNumber: z.number().int().positive().default(1),
    duration: z.number().positive().default(5.0),
    description: z.string().max(2000).optional().default(''),
    visualPrompt: z.string().max(2000).optional().default(''),
    voiceoverText: z.string().max(2000).optional().default(''),
    musicMood: z.string().max(100).optional().default('cinematic'),
    sfxDescription: z.string().max(1000).optional().default(''),
    metadata: z.record(z.string(), z.any()).default({})
});

export const reorderScenesSchema = z.object({
    sceneOrderIds: z.array(z.string()).min(1)
});

export const createShotSchema = z.object({
    shotNumber: z.number().int().positive().default(1),
    title: z.string().max(255).optional().default('Shot'),
    cameraAngle: z.string().default('eye_level'),
    movement: z.string().default('static'),
    duration: z.number().positive().default(3.0),
    visualPrompt: z.string().max(2000).optional().default(''),
    voiceoverText: z.string().max(2000).optional().default(''),
    sfxText: z.string().max(1000).optional().default(''),
    characterIds: z.array(z.string()).default([]),
    locationId: z.string().optional().nullable(),
    props: z.array(z.string()).default([]),
    stylePreset: z.string().default('cinematic'),
    isLocked: z.object({
        character: z.boolean().default(false),
        location: z.boolean().default(false),
        style: z.boolean().default(false)
    }).default({ character: false, location: false, style: false }),
    shotType: z.string().default('medium'),
    focalLength: z.string().default('35mm'),
    lighting: z.string().default('natural'),
    dialogue: z.string().optional().default(''),
    transition: z.string().default('cut'),
    propIds: z.array(z.string()).default([]),
    subtitles: z.array(z.any()).default([]),
    promptComponents: z.record(z.string(), z.any()).default({}),
    activeVersionId: z.string().optional().nullable(),
    orderIndex: z.number().int().min(0).optional().nullable(),
    framing: z.string().optional().nullable(),
    composition: z.string().optional().nullable(),
    mood: z.string().optional().nullable(),
    action: z.string().optional().nullable(),
    negativePrompt: z.string().optional().nullable(),
    music: z.string().optional().nullable(),
    characterId: z.string().optional().nullable(),
    outfitId: z.string().optional().nullable(),
    locationVariantId: z.string().optional().nullable(),
    continuityLock: z.record(z.string(), z.any()).optional().nullable(),
    metadata: z.record(z.string(), z.any()).default({})
});

export const updateShotSchema = createShotSchema.partial().extend({
    imageAssetId: z.string().uuid().optional().nullable(),
    videoAssetId: z.string().uuid().optional().nullable(),
    audioAssetId: z.string().uuid().optional().nullable(),
    status: z.string().optional()
});

export const reorderShotsSchema = z.object({
    shotOrderIds: z.array(z.string()).min(1)
});

export const moveShotSchema = z.object({
    targetSceneId: z.string().min(1),
    targetShotNumber: z.number().int().positive().optional().nullable()
});

export const moveShotCrossSceneSchema = z.object({
    shotId: z.string().min(1),
    sourceSceneId: z.string().min(1),
    targetSceneId: z.string().min(1),
    targetIndex: z.number().int().min(0).default(0)
});

// ─── Character Bible Schemas ───
export const createCharacterSchema = z.object({
    name: z.string().min(1).max(255),
    role: z.string().max(100).default('Protagonist'),
    age: z.string().max(50).optional().default(''),
    gender: z.string().max(50).optional().default(''),
    description: z.string().optional().default(''),
    personality: z.string().optional().default(''),
    voiceId: z.string().optional().nullable(),
    voice_id: z.string().optional().nullable(),
    voiceTimbre: z.string().optional().default('neutral'),
    voice_timbre: z.string().optional().default('neutral'),
    physicalAttributes: z.record(z.string(), z.any()).default({}),
    faceReferences: z.array(z.any()).default([]),
    wardrobe: z.array(z.any()).default([]),
    consistencyLocks: z.record(z.string(), z.boolean()).default({})
});

export const updateCharacterSchema = createCharacterSchema.partial();

export const createCharacterOutfitSchema = z.object({
    name: z.string().min(1).max(150),
    description: z.string().optional().default(''),
    style: z.string().optional().default(''),
    colorPalette: z.string().optional().default(''),
    referenceImageUrl: z.string().optional().default('')
});

// ─── Location Bible Schemas ───
export const createLocationSchema = z.object({
    name: z.string().min(1).max(255),
    type: z.string().max(50).default('INT'),
    timeOfDay: z.string().max(50).default('Day'),
    weather: z.string().max(50).default('Clear'),
    description: z.string().optional().default(''),
    environmentDetails: z.record(z.string(), z.any()).default({}),
    referenceImages: z.array(z.any()).default([])
});

export const updateLocationSchema = createLocationSchema.partial();

export const createLocationVariantSchema = z.object({
    name: z.string().min(1).max(150),
    environmentType: z.string().default('INT'),
    lighting: z.string().optional().default(''),
    description: z.string().optional().default(''),
    referenceImageUrl: z.string().optional().default('')
});

// ─── Prop Bible Schemas ───
export const createPropSchema = z.object({
    name: z.string().min(1).max(255),
    description: z.string().optional().default(''),
    characterOwner: z.string().optional().default(''),
    color: z.string().optional().default(''),
    material: z.string().optional().default(''),
    size: z.string().optional().default(''),
    referenceImages: z.array(z.any()).default([])
});

export const updatePropSchema = createPropSchema.partial();

export const aiBreakdownSchema = z.object({
    prompt: z.string().min(3).max(40000),
    screenplayText: z.string().max(100000).optional(),
    sceneCount: z.number().int().min(1).max(20).default(3),
    shotsPerScene: z.number().int().min(1).max(10).default(2),
    style: z.string().default('cinematic'),
    aspectRatio: z.string().default('16:9'),
    createProject: z.boolean().default(false),
    autoGenerateVisuals: z.boolean().default(false).optional(),
    directorArchetype: z.string().optional()
}).passthrough();

// ─── Structured Screenplay Breakdown Zod Schema ───
export const screenplayBreakdownSchema = z.object({
    project: z.object({
        title: z.string().default('Untitled Screenplay'),
        logline: z.string().optional().default(''),
        genre: z.string().default('Cinematic'),
        visual_style: z.string().default('Cinematic'),
        aspect_ratio: z.string().default('16:9')
    }),
    characters: z.array(z.object({
        name: z.string(),
        role: z.string().default('Protagonist'),
        appearance: z.string().optional().default(''),
        wardrobe: z.string().optional().default(''),
        voice_id: z.string().optional().default('21m00Tcm4TlvDq8ikWAM'), // default Rachel
        voice_timbre: z.string().optional().default('neutral')
    })).default([]),
    locations: z.array(z.object({
        name: z.string(),
        setting_type: z.enum(['INT', 'EXT', 'INT/EXT']).default('INT'),
        time_of_day: z.string().default('DAY'),
        weather: z.string().default('CLEAR'),
        lighting_description: z.string().optional().default(''),
        environment_details: z.string().optional().default('')
    })).default([]),
    props: z.array(z.object({
        name: z.string(),
        category: z.string().default('Key Item'),
        description: z.string().optional().default(''),
        character_owner: z.string().optional().default('')
    })).default([]),
    scenes: z.array(z.object({
        scene_number: z.number().int().positive(),
        heading: z.string().optional().default(''),
        description: z.string().default(''),
        music_mood: z.string().default('cinematic'),
        shots: z.array(z.object({
            shot_number: z.number().int().positive(),
            title: z.string().optional().default('Shot'),
            shot_type: z.string().default('medium'),
            camera_angle: z.string().default('eye_level'),
            camera_movement: z.string().default('static'),
            lens: z.string().default('35mm'),
            lighting: z.string().default('natural'),
            duration: z.number().default(3.0),
            visual_prompt: z.string(),
            voiceover_text: z.string().optional().default(''),
            dialogue: z.string().optional().default(''),
            action: z.string().optional().default('')
        })).default([])
    }))
});

export const generateShotMediaSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    modality: z.enum(['image', 'video', 'voiceover', 'audio', 'voice', 'sfx']).default('image'),
    quality: z.string().default('standard'),
    model: z.string().optional().nullable(),
    duration: z.number().optional().default(3.0),
    voiceId: z.string().optional().nullable(),
    aspectRatio: z.string().optional().nullable()
}).passthrough();

export const generateShotImageSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    prompt: z.string().optional(),
    model: z.string().optional().nullable(),
    quality: z.string().default('standard'),
    aspectRatio: z.string().optional()
}).passthrough();

export const generateShotVideoSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    prompt: z.string().optional(),
    imageUrl: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    duration: z.number().optional().default(5.0),
    aspectRatio: z.string().optional()
}).passthrough();

export const generateShotVoiceSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    text: z.string().optional(),
    voiceId: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    emotion: z.string().optional()
}).passthrough();

export const generateShotSfxSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    prompt: z.string().optional(),
    durationSeconds: z.number().optional().default(3)
}).passthrough();

export const generateSceneMusicSchema = z.object({
    storyboardId: z.string().optional().nullable(),
    prompt: z.string().optional(),
    mood: z.string().optional().default('cinematic'),
    durationSeconds: z.number().optional().default(30)
}).passthrough();

export const generateProjectAllSchema = z.object({
    sceneId: z.string().optional().nullable(),
    modality: z.enum(['image', 'video', 'voiceover', 'audio', 'voice', 'sfx', 'all']).default('image'),
    quality: z.string().default('standard')
});

export const batchGenerateShotsSchema = z.object({
    sceneId: z.string().optional().nullable(),
    modality: z.enum(['image', 'video', 'voiceover', 'audio', 'voice', 'sfx']).default('image'),
    quality: z.string().default('standard')
});

export const setActiveMediaSchema = z.object({
    generationId: z.string().optional().nullable(),
    mediaUrl: z.string().optional().nullable(),
    modality: z.enum(['image', 'video', 'voiceover', 'audio', 'voice', 'sfx']).default('image')
});

export const createVersionSchema = z.object({
    title: z.string().max(255).optional().default('Snapshot')
});

export const addCommentSchema = z.object({
    shotId: z.string().optional().nullable(),
    authorName: z.string().max(100).optional().default('Reviewer'),
    content: z.string().min(1),
    timecode: z.number().optional().default(0)
});

export const addReferenceSchema = z.object({
    shotId: z.string().optional().nullable(),
    type: z.string().max(50).optional().default('style'),
    url: z.string().min(1),
    title: z.string().max(255).optional().default(''),
    notes: z.string().optional().default('')
});

