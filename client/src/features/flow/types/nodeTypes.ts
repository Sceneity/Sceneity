// ═══════════════════════════════════════════════════════════════════════════════
// Sceneity Creative OS — Flow Studio Node Registry & Type Contracts
// ═══════════════════════════════════════════════════════════════════════════════

export interface PortDefinition {
    type: string;
    label: string;
    required?: boolean;
    default?: unknown;
    description?: string;
    multiple?: boolean;
}

export interface NodeCategory {
    id: string;
    label: string;
    icon: string;
}

export interface NodeDefinition {
    type: string;
    label: string;
    category: string;
    icon: string;
    description: string;
    estimatedCredits: number;
    inputs: Record<string, PortDefinition>;
    outputs: Record<string, PortDefinition>;
    defaultConfig: Record<string, any>;
    [key: string]: any;
}

export interface FlowPosition {
    x: number;
    y: number;
}

export interface FlowViewport {
    x: number;
    y: number;
    zoom: number;
}

export interface FlowNodeData {
    label?: string;
    config?: Record<string, any>;
    isCollapsed?: boolean;
    [key: string]: any;
}

export interface FlowNodeUIState {
    collapsed?: boolean;
    selected?: boolean;
    [key: string]: any;
}

export interface FlowNode {
    id: string;
    type: string;
    position: FlowPosition;
    label?: string;
    version?: number;
    config?: Record<string, any>;
    inputs?: Record<string, any>;
    outputs?: Record<string, any>;
    uiState?: FlowNodeUIState;
    data?: FlowNodeData;
    width?: number;
    height?: number;
    [key: string]: any;
}

export interface FlowEdge {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    targetHandle?: string;
    type?: string;
    animated?: boolean;
    data?: Record<string, any>;
    [key: string]: any;
}

export interface FlowCommentReply {
    id: string;
    text: string;
    author: string;
    createdAt: string;
}

export interface FlowComment {
    id: string;
    x: number;
    y: number;
    text: string;
    author: string;
    color: string;
    status: 'ACTIVE' | 'RESOLVED';
    createdAt: string;
    replies: FlowCommentReply[];
}

export interface FlowGroup {
    id: string;
    name: string;
    nodeIds: string[];
    isCollapsed?: boolean;
    color?: string;
}

export interface FlowSnapshot {
    nodes: FlowNode[];
    edges: FlowEdge[];
    variables?: Record<string, any>;
    comments?: FlowComment[];
    groups?: FlowGroup[];
}

export type NodeExecutionStatus =
    | 'IDLE'
    | 'WAITING'
    | 'QUEUED'
    | 'RUNNING'
    | 'COMPLETED'
    | 'FAILED'
    | 'SKIPPED'
    | 'CANCELLED';

export interface NodeExecutionState {
    status: NodeExecutionStatus | string;
    progress?: number;
    outputs?: Record<string, any>;
    error?: string | null;
    startedAt?: string;
    completedAt?: string;
    durationMs?: number;
    [key: string]: any;
}

export interface ExecutionLogEntry {
    id?: string;
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'success' | string;
    message: string;
    nodeId?: string | null;
}

export type RunStatus =
    | 'IDLE'
    | 'QUEUED'
    | 'RUNNING'
    | 'PAUSED'
    | 'COMPLETED'
    | 'FAILED'
    | 'CANCELLED'
    | string;

export interface DraggingEdge {
    source: string;
    sourceHandle: string;
    sourceType: string;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
}

export const SOCKET_COLORS: Record<string, string> = {
    prompt: '#94a3b8',    // Slate grey (T)
    text: '#94a3b8',      // Slate grey (T)
    image: '#60a5fa',     // Sky blue (Image icon)
    'image[]': '#60a5fa', // Sky blue
    video: '#a855f7',     // Purple (Video icon)
    'video[]': '#a855f7', // Purple
    audio: '#e879f9',     // Magenta/Pink (Audio/Voice icon)
    'audio[]': '#e879f9', // Magenta
    voice: '#e879f9',     // Magenta
    file: '#64748b',      // Slate
    model3d: '#ec4899',   // Pink
    condition: '#f43f5e', // Rose
    character: '#f43f5e', // Rose
    location: '#06b6d4',  // Cyan
    product: '#ec4899',   // Pink
    asset: '#60a5fa',     // Blue
    timeline: '#a855f7',  // Purple
    script: '#38bdf8',    // Light Sky Blue
    story: '#f59e0b',     // Amber
    scene: '#10b981',     // Emerald
    shot: '#8b5cf6',      // Violet
    shotlist: '#6366f1',  // Indigo
    storyboard: '#ec4899',// Pink
    control: '#14b8a6',   // Teal
    grading: '#f97316',   // Orange
    agent: '#106876',     // Deep Teal
    any: '#94a3b8'        // Slate
};


export const NODE_CATEGORIES: NodeCategory[] = [
    { id: 'input', label: '1. Input', icon: 'FileInput' },
    { id: 'ai', label: '2. AI', icon: 'Sparkles' },
    { id: 'cinematic', label: '3. Cinematic', icon: 'Sliders' },
    { id: 'story', label: '4. Story', icon: 'Film' },
    { id: 'agent', label: '5. Agent', icon: 'Brain' },
    { id: 'logic', label: '6. Logic', icon: 'GitPullRequest' },
    { id: 'processing', label: '7. Processing', icon: 'Scissors' },
    { id: 'output', label: '8. Output', icon: 'Save' }
];

export const NODE_REGISTRY: Record<string, NodeDefinition> = {
    // ═══════════════════════════════════════════════════════════════════════════
    // 1. INPUT NODES
    // ═══════════════════════════════════════════════════════════════════════════
    'text.input': {
        type: 'text.input',
        label: 'Text Input',
        category: 'input',
        icon: 'Type',
        description: 'Provide raw text or use {variables} for dynamic workflow parameters',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            text: { type: 'text', label: 'Text' },
            prompt: { type: 'prompt', label: 'Prompt' }
        },
        defaultConfig: {
            text: 'A cinematic wide-angle shot of futuristic city in neon rain'
        }
    },
    'prompt_input': {
        type: 'prompt_input',
        label: 'Prompt Input',
        category: 'input',
        icon: 'Type',
        description: 'Raw text prompt with dynamic {variable} substitution',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            prompt: { type: 'prompt', label: 'Prompt' },
            text: { type: 'text', label: 'Text' }
        },
        defaultConfig: {
            prompt: 'A cinematic wide-angle shot of futuristic city in neon rain'
        }
    },
    'image.input': {
        type: 'image.input',
        label: 'Image Input',
        category: 'input',
        icon: 'Image',
        description: 'Upload an image file or provide a media URL',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            image: { type: 'image', label: 'Image' }
        },
        defaultConfig: {
            url: ''
        }
    },
    'image_input': {
        type: 'image_input',
        label: 'Image Input',
        category: 'input',
        icon: 'Image',
        description: 'Upload an image file or provide a media URL',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            image: { type: 'image', label: 'Image' }
        },
        defaultConfig: {
            url: ''
        }
    },
    'video.input': {
        type: 'video.input',
        label: 'Video Input',
        category: 'input',
        icon: 'Video',
        description: 'Feed an existing MP4/WebM video asset into the pipeline',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            video: { type: 'video', label: 'Video' }
        },
        defaultConfig: {
            url: '',
            duration: 5
        }
    },
    'audio.input': {
        type: 'audio.input',
        label: 'Audio Input',
        category: 'input',
        icon: 'Volume2',
        description: 'Feed background music, SFX, or voice track into the pipeline',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            audio: { type: 'audio', label: 'Audio' }
        },
        defaultConfig: {
            url: ''
        }
    },
    'file.input': {
        type: 'file.input',
        label: 'File Input',
        category: 'input',
        icon: 'FileText',
        description: 'Import document, script, or JSON payload file',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            file: { type: 'file', label: 'File' },
            text: { type: 'text', label: 'Content' }
        },
        defaultConfig: {
            url: '',
            filename: 'document.txt'
        }
    },
    'character_input': {
        type: 'character_input',
        label: 'Character Seed',
        category: 'input',
        icon: 'UserCheck',
        description: 'Inject a persistent character from your Sceneity Character Studio',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            character: { type: 'character', label: 'Character' },
            image: { type: 'image', label: 'Avatar' },
            prompt: { type: 'prompt', label: 'Character Prompt' }
        },
        defaultConfig: {
            characterId: null,
            name: 'Hero Character'
        }
    },
    'character.input': {
        type: 'character.input',
        label: 'Character',
        category: 'input',
        icon: 'UserCheck',
        description: 'Persistent character reference with identity preservation',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            character: { type: 'character', label: 'Character' },
            image: { type: 'image', label: 'Avatar' },
            prompt: { type: 'prompt', label: 'Character Prompt' }
        },
        defaultConfig: {
            characterId: null,
            name: 'Protagonist'
        }
    },
    'reference_image.input': {
        type: 'reference_image.input',
        label: 'Reference Image',
        category: 'input',
        icon: 'Image',
        description: 'Visual reference image for style, composition, or IP-Adapter guidance',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            image: { type: 'image', label: 'Reference Image' }
        },
        defaultConfig: {
            url: '',
            influenceStrength: 0.85
        }
    },
    'reference_video.input': {
        type: 'reference_video.input',
        label: 'Reference Video',
        category: 'input',
        icon: 'Video',
        description: 'Motion reference video for camera trajectory and pose animation',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            video: { type: 'video', label: 'Reference Video' }
        },
        defaultConfig: {
            url: '',
            motionInfluence: 0.9
        }
    },
    'product.input': {
        type: 'product.input',
        label: 'Product',
        category: 'input',
        icon: 'Box',
        description: 'Product asset feed with 3D angles and brand guidelines',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            product: { type: 'product', label: 'Product Data' },
            image: { type: 'image', label: 'Product Photo' }
        },
        defaultConfig: {
            productName: 'Signature Watch',
            category: 'Luxury'
        }
    },
    'location.input': {
        type: 'location.input',
        label: 'Location',
        category: 'input',
        icon: 'Compass',
        description: 'Scene location, environment blueprint, and set architecture',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            location: { type: 'location', label: 'Location' },
            prompt: { type: 'prompt', label: 'Set Prompt' }
        },
        defaultConfig: {
            name: 'Neon Cyberpunk Alleyway',
            timeOfDay: 'Night',
            weather: 'Rainy'
        }
    },
    'style.input': {
        type: 'style.input',
        label: 'Visual Style',
        category: 'input',
        icon: 'Palette',
        description: 'Aesthetic moodboard, artistic medium, and color palette preset',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            prompt: { type: 'prompt', label: 'Style Modifiers' },
            control: { type: 'control', label: 'Style Settings' }
        },
        defaultConfig: {
            style: 'Cinematic 35mm Film',
            lighting: 'Volumetric Moody'
        }
    },
    'script.input': {
        type: 'script.input',
        label: 'Script',
        category: 'input',
        icon: 'FileCode',
        description: 'Full screenplay or formatted script text file/paste',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            script: { type: 'script', label: 'Screenplay Script' },
            text: { type: 'text', label: 'Raw Script' }
        },
        defaultConfig: {
            script: 'INT. CONTROL ROOM - NIGHT\nRain drums against reinforced glass.'
        }
    },
    'storyboard.input': {
        type: 'storyboard.input',
        label: 'Storyboard',
        category: 'input',
        icon: 'Layers',
        description: 'Sequential panel storyboards or animatic frame deck',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            storyboard: { type: 'storyboard', label: 'Storyboard Deck' },
            shotlist: { type: 'shotlist', label: 'Shot List' }
        },
        defaultConfig: {
            framesCount: 6
        }
    },
    'project.input': {
        type: 'project.input',
        label: 'Existing Project',
        category: 'input',
        icon: 'Folder',
        description: 'Import existing Sceneity project assets and timelines',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            timeline: { type: 'timeline', label: 'Timeline Project' },
            asset: { type: 'asset', label: 'Project Assets' }
        },
        defaultConfig: {
            projectId: null
        }
    },
    'api.input': {
        type: 'api.input',
        label: 'URL / API Input',
        category: 'input',
        icon: 'Globe',
        description: 'Dynamic webhook, REST API endpoint, or live media URL feed',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            text: { type: 'text', label: 'Response Body' },
            image: { type: 'image', label: 'Media URL' }
        },
        defaultConfig: {
            endpoint: 'https://api.example.com/feed',
            method: 'GET'
        }
    },
    'camera.input': {
        type: 'camera.input',
        label: 'Live Camera Feed',
        category: 'input',
        icon: 'Camera',
        description: 'Capture webcam, live studio camera, or video stream for real-time generative pipeline',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            image: { type: 'image', label: 'Camera Snapshot' },
            video: { type: 'video', label: 'Live Stream' }
        },
        defaultConfig: {
            deviceId: 'default',
            resolution: '1080p'
        }
    },
    'mic.input': {
        type: 'mic.input',
        label: 'Microphone / Voice Feed',
        category: 'input',
        icon: 'Mic',
        description: 'Record live voice narration or stream microphone audio directly into TTS/speech nodes',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            audio: { type: 'audio', label: 'Recorded Voice' }
        },
        defaultConfig: {
            deviceId: 'default',
            sampleRate: 48000
        }
    },
    'asset.input': {
        type: 'asset.input',
        label: 'Asset Vault Item',
        category: 'input',
        icon: 'Box',
        description: 'Select existing media from your persistent Sceneity Asset Library',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            asset: { type: 'asset', label: 'Selected Asset' },
            image: { type: 'image', label: 'Asset Image' },
            video: { type: 'video', label: 'Asset Video' },
            audio: { type: 'audio', label: 'Asset Audio' }
        },
        defaultConfig: {
            assetId: null,
            name: 'Sceneity Vault Asset'
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 2. AI GENERATION NODES
    // ═══════════════════════════════════════════════════════════════════════════
    'text.generate': {
        type: 'text.generate',
        label: 'Text Generation (LLM)',
        category: 'ai',
        icon: 'Brain',
        description: 'Generate scripts, prompts, or ideas using GPT-4o, Claude, or Gemini',
        estimatedCredits: 2,
        inputs: {
            prompt: { type: 'prompt', label: 'User Prompt', required: true }
        },
        outputs: {
            text: { type: 'text', label: 'Generated Text' },
            prompt: { type: 'prompt', label: 'As Prompt' }
        },
        defaultConfig: {
            model: 'auto',
            temperature: 0.7,
            systemPrompt: 'You are a master cinematic director and creative scriptwriter.'
        }
    },
    'llm_generate': {
        type: 'llm_generate',
        label: 'LLM Reasoning & Script',
        category: 'ai',
        icon: 'Brain',
        description: 'Generate scripts, prompts, or ideas using GPT-4o, Claude, or Gemini',
        estimatedCredits: 2,
        inputs: {
            prompt: { type: 'prompt', label: 'User Prompt', required: true }
        },
        outputs: {
            text: { type: 'text', label: 'Generated Text' },
            prompt: { type: 'prompt', label: 'As Prompt' }
        },
        defaultConfig: {
            model: 'auto',
            temperature: 0.7,
            systemPrompt: 'You are a master cinematic director and creative scriptwriter.'
        }
    },
    'image.generate': {
        type: 'image.generate',
        label: 'Image',
        category: 'ai',
        icon: 'Image',
        description: 'Create photorealistic artwork using Nano Banana 2, Flux 2 Pro, Dev, or SDXL',
        estimatedCredits: 15,
        inputs: {
            image: { type: 'image', label: 'Image Reference', required: false },
            prompt: { type: 'prompt', label: 'Prompt', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Generated Image' }
        },
        defaultConfig: {
            model: 'Nano Banana 2',
            aspectRatio: '16:9',
            quality: '1K',
            negativePrompt: 'low quality, blurry, distorted artifacts'
        }
    },
    'text_to_image': {
        type: 'text_to_image',
        label: 'Image',
        category: 'ai',
        icon: 'Image',
        description: 'Create photorealistic artwork using Nano Banana 2, Flux 2 Pro, Dev, or SDXL',
        estimatedCredits: 15,
        inputs: {
            image: { type: 'image', label: 'Image Reference', required: false },
            prompt: { type: 'prompt', label: 'Prompt', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Generated Image' }
        },
        defaultConfig: {
            model: 'Nano Banana 2',
            aspectRatio: '16:9',
            quality: '1K',
            negativePrompt: 'low quality, blurry, distorted artifacts'
        }
    },
    'video.generate': {
        type: 'video.generate',
        label: 'Video',
        category: 'ai',
        icon: 'Video',
        description: 'Animate images or text into fluid cinematic video with camera motion',
        estimatedCredits: 25,
        inputs: {
            image: { type: 'image', label: 'Image Input', required: false },
            prompt: { type: 'prompt', label: 'Motion Prompt', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Generated Video' }
        },
        defaultConfig: {
            model: 'Veo 3.1 Fast',
            duration: 8,
            cameraMotion: 'auto',
            motionStrength: 1.0,
            aspectRatio: '16:9',
            resolution: '720p'
        }
    },
    'image_to_video': {
        type: 'image_to_video',
        label: 'Video',
        category: 'ai',
        icon: 'Video',
        description: 'Animate static frames into fluid cinematic video with camera motion',
        estimatedCredits: 25,
        inputs: {
            image: { type: 'image', label: 'Image Input', required: false },
            prompt: { type: 'prompt', label: 'Motion Prompt', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Generated Video' }
        },
        defaultConfig: {
            model: 'Veo 3.1 Fast',
            duration: 8,
            cameraMotion: 'auto',
            motionStrength: 1.0,
            aspectRatio: '16:9',
            resolution: '720p'
        }
    },
    'audio.generate': {
        type: 'audio.generate',
        label: 'Text to Speech',
        category: 'ai',
        icon: 'Mic',
        description: 'Lifelike speech narration via ElevenLabs multilingual voice synthesizer',
        estimatedCredits: 5,
        inputs: {
            prompt: { type: 'prompt', label: 'Script Text', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Voiceover Audio' }
        },
        defaultConfig: {
            voice: 'Alice - Clear, Engaging Educator',
            model: 'Eleven Multilingual v2'
        }
    },
    'audio_tts': {
        type: 'audio_tts',
        label: 'Text to Speech',
        category: 'ai',
        icon: 'Mic',
        description: 'Lifelike speech narration via ElevenLabs multilingual voice synthesizer',
        estimatedCredits: 5,
        inputs: {
            prompt: { type: 'prompt', label: 'Script Text', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Voiceover Audio' }
        },
        defaultConfig: {
            voice: 'Alice - Clear, Engaging Educator',
            model: 'Eleven Multilingual v2'
        }
    },
    'music.generate': {
        type: 'music.generate',
        label: 'AI Music & Song',
        category: 'ai',
        icon: 'Music',
        description: 'Generate studio-grade soundtrack and BGM across 30s and 60s',
        estimatedCredits: 40,
        inputs: {
            prompt: { type: 'prompt', label: 'Music Mood / Genre', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Music Audio' }
        },
        defaultConfig: {
            duration: 30,
            genre: 'cinematic'
        }
    },
    'music_generate': {
        type: 'music_generate',
        label: 'AI Music & Song',
        category: 'ai',
        icon: 'Music',
        description: 'Generate studio-grade soundtrack and BGM across 30s and 60s',
        estimatedCredits: 40,
        inputs: {
            prompt: { type: 'prompt', label: 'Music Mood / Genre', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Music Audio' }
        },
        defaultConfig: {
            duration: 30,
            genre: 'cinematic'
        }
    },
    'threed.generate': {
        type: 'threed.generate',
        label: '3D Mesh Generator',
        category: 'ai',
        icon: 'Box',
        description: 'Generate textured 3D GLB/OBJ models from text or reference imagery',
        estimatedCredits: 35,
        inputs: {
            prompt: { type: 'prompt', label: 'Prompt', required: false },
            image: { type: 'image', label: 'Reference Image', required: false }
        },
        outputs: {
            model3d: { type: 'model3d', label: '3D Mesh' }
        },
        defaultConfig: {
            format: 'glb'
        }
    },

    // ─── AI Image Generation Suite ───
    'ai.character_gen': {
        type: 'ai.character_gen',
        label: 'Character Generation',
        category: 'ai',
        icon: 'UserCheck',
        description: 'Generate turnkey character sheets with multi-angle turnaround views',
        estimatedCredits: 20,
        inputs: {
            prompt: { type: 'prompt', label: 'Character Bio/Prompt', required: true },
            character: { type: 'character', label: 'Character Identity', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Character Sheet' },
            character: { type: 'character', label: 'Character Data' }
        },
        defaultConfig: {
            model: 'Flux 2 Pro',
            views: 'Turnaround (Front/Side/Back)',
            aspectRatio: '16:9'
        }
    },
    'ai.product_gen': {
        type: 'ai.product_gen',
        label: 'Product Generation',
        category: 'ai',
        icon: 'Box',
        description: 'Generate photorealistic studio product photos with commercial lighting',
        estimatedCredits: 18,
        inputs: {
            prompt: { type: 'prompt', label: 'Product Prompt', required: true },
            product: { type: 'product', label: 'Product Seed', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Product Image' }
        },
        defaultConfig: {
            lighting: 'Studio Softbox',
            surface: 'Reflective Dark Marble',
            aspectRatio: '1:1'
        }
    },
    'ai.background_gen': {
        type: 'ai.background_gen',
        label: 'Background Generation',
        category: 'ai',
        icon: 'Image',
        description: 'Synthesize wide matte paintings and cinematic environmental plates',
        estimatedCredits: 15,
        inputs: {
            prompt: { type: 'prompt', label: 'Environment Prompt', required: true },
            location: { type: 'location', label: 'Location Specs', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Background Plate' }
        },
        defaultConfig: {
            aspectRatio: '21:9',
            mood: 'Moody Atmospheric'
        }
    },
    'ai.concept_art': {
        type: 'ai.concept_art',
        label: 'Concept Art',
        category: 'ai',
        icon: 'Palette',
        description: 'High-concept visual development, keyframes, and production illustrations',
        estimatedCredits: 16,
        inputs: {
            prompt: { type: 'prompt', label: 'Concept Idea', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Concept Art Keyframe' }
        },
        defaultConfig: {
            style: 'Digital Matte Painting',
            lighting: 'Volumetric Golden Hour'
        }
    },
    'ai.poster_keyart': {
        type: 'ai.poster_keyart',
        label: 'Poster & Key Art',
        category: 'ai',
        icon: 'Image',
        description: 'Theatrical poster art, hero marketing banners, and billboard layouts',
        estimatedCredits: 18,
        inputs: {
            prompt: { type: 'prompt', label: 'Poster Title/Mood', required: true },
            image: { type: 'image', label: 'Hero Subject', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Poster Key Art' }
        },
        defaultConfig: {
            aspectRatio: '2:3',
            typographyStyle: 'Cinematic Title Block'
        }
    },
    'ai.inpainting': {
        type: 'ai.inpainting',
        label: 'Inpainting',
        category: 'ai',
        icon: 'Sliders',
        description: 'Selectively regenerate and replace specific masked areas in an image',
        estimatedCredits: 12,
        inputs: {
            image: { type: 'image', label: 'Source Image', required: true },
            prompt: { type: 'prompt', label: 'Replacement Prompt', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Inpainted Image' }
        },
        defaultConfig: {
            feather: 8,
            model: 'Flux Inpainting'
        }
    },
    'ai.outpainting': {
        type: 'ai.outpainting',
        label: 'Outpainting',
        category: 'ai',
        icon: 'Maximize2',
        description: 'Expand image borders and canvas dimensions with seamless generative fill',
        estimatedCredits: 15,
        inputs: {
            image: { type: 'image', label: 'Source Image', required: true },
            prompt: { type: 'prompt', label: 'Extension Prompt', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Expanded Image' }
        },
        defaultConfig: {
            direction: 'all',
            aspectRatio: '16:9'
        }
    },
    'ai.sketch_to_image': {
        type: 'ai.sketch_to_image',
        label: 'Sketch → Image',
        category: 'ai',
        icon: 'Image',
        description: 'Transform line drawings, sketches, or wireframes into photorealistic cinematic renders',
        estimatedCredits: 14,
        inputs: {
            sketch: { type: 'image', label: 'Sketch / Drawing', required: true },
            prompt: { type: 'prompt', label: 'Style Prompt', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Rendered Image' }
        },
        defaultConfig: {
            fidelity: 0.8,
            style: 'Cinematic Photorealism',
            engine: 'ControlNet Scribble / SDXL'
        }
    },
    'ai.relighting': {
        type: 'ai.relighting',
        label: 'Relighting',
        category: 'ai',
        icon: 'Sun',
        description: 'Re-illuminate scenes with dynamic directional key, rim, and fill light sources',
        estimatedCredits: 12,
        inputs: {
            image: { type: 'image', label: 'Base Image', required: true },
            lightPrompt: { type: 'prompt', label: 'Light Setup', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Relit Image' }
        },
        defaultConfig: {
            lightDirection: 'Left Rim & Top Softbox',
            intensity: 1.2,
            colorTemperature: 5600
        }
    },
    'ai.face_enhancement': {
        type: 'ai.face_enhancement',
        label: 'Face Enhancement',
        category: 'ai',
        icon: 'Smile',
        description: 'Enhance portrait resolution, facial skin textures, eye reflections, and expression clarity',
        estimatedCredits: 8,
        inputs: {
            image: { type: 'image', label: 'Portrait Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Enhanced Image' }
        },
        defaultConfig: {
            algorithm: 'CodeFormer / GFPGAN v1.4',
            fidelityWeight: 0.85
        }
    },
    'ai.bg_replacement': {
        type: 'ai.bg_replacement',
        label: 'Background Replacement',
        category: 'ai',
        icon: 'Image',
        description: 'Seamlessly place subject cutout into a new environment with cast shadow harmonization',
        estimatedCredits: 14,
        inputs: {
            foreground: { type: 'image', label: 'Subject / Cutout', required: true },
            background: { type: 'image', label: 'New Background', required: false },
            prompt: { type: 'prompt', label: 'Scene Prompt', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Composited Image' }
        },
        defaultConfig: {
            blendMode: 'Seamless Shadow Matting',
            colorHarmonization: true
        }
    },
    'ai.object_removal': {
        type: 'ai.object_removal',
        label: 'Object Removal',
        category: 'ai',
        icon: 'Scissors',
        description: 'Clean-plate AI inpainting to remove boom mics, rigs, logos, or background extras',
        estimatedCredits: 10,
        inputs: {
            image: { type: 'image', label: 'Source Image', required: true },
            mask: { type: 'image', label: 'Target Mask', required: false }
        },
        outputs: {
            image: { type: 'image', label: 'Clean Plate' }
        },
        defaultConfig: {
            objectLabel: 'microphone, watermark, background passerby'
        }
    },
    'ai.object_replacement': {
        type: 'ai.object_replacement',
        label: 'Object Replacement',
        category: 'ai',
        icon: 'Box',
        description: 'Swap out props or wardrobe items with designated generated replacements',
        estimatedCredits: 12,
        inputs: {
            image: { type: 'image', label: 'Base Plate', required: true },
            replacementPrompt: { type: 'prompt', label: 'Replacement Prompt', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Replaced Plate' }
        },
        defaultConfig: {
            targetObject: 'wristwatch',
            replacement: 'futuristic cybernetic watch'
        }
    },

    // ─── AI Video Generation Suite ───
    'ai.motion_gen': {
        type: 'ai.motion_gen',
        label: 'Motion Generation',
        category: 'ai',
        icon: 'Move',
        description: 'Transform still compositions into high-energy motion dynamics',
        estimatedCredits: 25,
        inputs: {
            image: { type: 'image', label: 'Starting Frame', required: true },
            prompt: { type: 'prompt', label: 'Motion Description', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Motion Video' }
        },
        defaultConfig: {
            motionBucket: 127,
            fps: 24
        }
    },
    'ai.camera_movement': {
        type: 'ai.camera_movement',
        label: 'Camera Movement',
        category: 'ai',
        icon: 'Camera',
        description: 'Execute camera tracks: Pan, Tilt, Dolly Zoom, Truck, Orbit, Crane',
        estimatedCredits: 25,
        inputs: {
            image: { type: 'image', label: 'Initial Frame', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Camera Motion Video' }
        },
        defaultConfig: {
            movement: 'Dolly Forward Slow',
            speed: 'Medium'
        }
    },
    'ai.character_animation': {
        type: 'ai.character_animation',
        label: 'Character Animation',
        category: 'ai',
        icon: 'UserCheck',
        description: 'Bring characters to life with skeletal retargeting and expressive gestures',
        estimatedCredits: 30,
        inputs: {
            character: { type: 'character', label: 'Character', required: false },
            image: { type: 'image', label: 'Character Image', required: true },
            prompt: { type: 'prompt', label: 'Action Prompt', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Animated Clip' }
        },
        defaultConfig: {
            action: 'Talking & Expressive Hand Gestures',
            duration: 5
        }
    },
    'ai.lip_sync': {
        type: 'ai.lip_sync',
        label: 'Lip Sync',
        category: 'ai',
        icon: 'Mic',
        description: 'Synchronize realistic lip kinematics of video actor to target dialogue audio',
        estimatedCredits: 20,
        inputs: {
            video: { type: 'video', label: 'Face / Actor Video', required: true },
            audio: { type: 'audio', label: 'Speech Audio', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Lip Synced Video' }
        },
        defaultConfig: {
            model: 'SyncNet Pro',
            expressionStrength: 1.0
        }
    },
    'ai.video_extension': {
        type: 'ai.video_extension',
        label: 'Video Extension',
        category: 'ai',
        icon: 'Video',
        description: 'Extend video duration forwards or backwards maintaining narrative coherence',
        estimatedCredits: 25,
        inputs: {
            video: { type: 'video', label: 'Source Video', required: true },
            prompt: { type: 'prompt', label: 'Continuity Prompt', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Extended Video' }
        },
        defaultConfig: {
            extendSeconds: 4,
            direction: 'forward'
        }
    },
    'ai.video_interpolation': {
        type: 'ai.video_interpolation',
        label: 'Video Interpolation',
        category: 'ai',
        icon: 'Film',
        description: 'Generate intermediate slow-motion frames and increase framerate to 60/120 FPS',
        estimatedCredits: 15,
        inputs: {
            video: { type: 'video', label: 'Source Video', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Smooth 60fps Video' }
        },
        defaultConfig: {
            targetFps: 60,
            slowMotionFactor: '2x'
        }
    },
    'ai.video_style_transform': {
        type: 'ai.video_style_transform',
        label: 'Video Style Transform',
        category: 'ai',
        icon: 'Palette',
        description: 'Video-to-Video neural style transfer (Anime, Claymation, Cyberpunk, 35mm Noir)',
        estimatedCredits: 35,
        inputs: {
            video: { type: 'video', label: 'Source Video', required: true },
            prompt: { type: 'prompt', label: 'Target Aesthetic', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Stylized Video' }
        },
        defaultConfig: {
            stylePreset: '35mm Film Grain Vintage',
            consistencyWeight: 0.85
        }
    },
    'ai.video_first_last_frame': {
        type: 'ai.video_first_last_frame',
        label: 'First + Last Frame → Video',
        category: 'ai',
        icon: 'Video',
        description: 'Interpolate seamless cinematic motion between defined opening and closing keyframes',
        estimatedCredits: 28,
        inputs: {
            firstFrame: { type: 'image', label: 'Opening Keyframe', required: true },
            lastFrame: { type: 'image', label: 'Closing Keyframe', required: true },
            prompt: { type: 'prompt', label: 'Motion Cue', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Interpolated Video' }
        },
        defaultConfig: {
            duration: 5,
            motionBucket: 127,
            engine: 'Kling 1.5 / Runway Gen-3'
        }
    },
    'ai.video_stabilization': {
        type: 'ai.video_stabilization',
        label: 'Video Stabilization',
        category: 'ai',
        icon: 'Move',
        description: 'Smooth out handheld camera jitter with virtual gimbal and optical flow stabilization',
        estimatedCredits: 10,
        inputs: {
            video: { type: 'video', label: 'Raw Footage', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Stabilized Video' }
        },
        defaultConfig: {
            smoothness: 'Smooth Steadicam (60%)',
            cropFactor: 'Minimal 1.05x'
        }
    },
    'ai.scene_detection': {
        type: 'ai.scene_detection',
        label: 'Scene Detection',
        category: 'ai',
        icon: 'Film',
        description: 'Analyze master footage and automatically cut into discrete scenes, shots, and angles',
        estimatedCredits: 8,
        inputs: {
            video: { type: 'video', label: 'Master Video', required: true }
        },
        outputs: {
            shotlist: { type: 'shotlist', label: 'Shot List' },
            video: { type: 'video', label: 'First Scene Clip' }
        },
        defaultConfig: {
            threshold: 27,
            minSceneDuration: 1.5
        }
    },
    'ai.object_tracking': {
        type: 'ai.object_tracking',
        label: 'Object Tracking',
        category: 'ai',
        icon: 'Sliders',
        description: 'Track actors, vehicles, or moving props across video frames for VFX composite anchoring',
        estimatedCredits: 12,
        inputs: {
            video: { type: 'video', label: 'Source Video', required: true }
        },
        outputs: {
            control: { type: 'control', label: 'Tracking Trajectory' }
        },
        defaultConfig: {
            trackerType: 'ByteTrack / SAM 2',
            target: 'Lead Subject'
        }
    },

    // ─── AI Audio Suite ───
    'ai.voice_cloning': {
        type: 'ai.voice_cloning',
        label: 'Voice Cloning',
        category: 'ai',
        icon: 'Mic',
        description: 'Clone voice profile from sample audio for personalized speech synthesis',
        estimatedCredits: 30,
        inputs: {
            audio: { type: 'audio', label: 'Sample Audio (10s+)', required: true },
            prompt: { type: 'prompt', label: 'Script Text', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Cloned Voice Audio' },
            voice: { type: 'voice', label: 'Voice Model' }
        },
        defaultConfig: {
            voiceName: 'Cloned Hero Voice',
            stability: 0.75
        }
    },
    'ai.sound_effects': {
        type: 'ai.sound_effects',
        label: 'Sound Effects (SFX)',
        category: 'ai',
        icon: 'Volume2',
        description: 'High-impact Foley and cinematic SFX synthesis (explosions, lasers, whooshes)',
        estimatedCredits: 8,
        inputs: {
            prompt: { type: 'prompt', label: 'SFX Description', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'SFX Audio' }
        },
        defaultConfig: {
            duration: 5,
            prompt: 'Sci-fi cinematic energy beam charge and explosion impact'
        }
    },
    'ai.dialogue': {
        type: 'ai.dialogue',
        label: 'Dialogue Generation',
        category: 'ai',
        icon: 'MessageSquare',
        description: 'Multi-speaker conversation generator with dramatic pacing and pauses',
        estimatedCredits: 12,
        inputs: {
            script: { type: 'script', label: 'Script / Lines', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Dialogue Track' }
        },
        defaultConfig: {
            speakers: 'Character A & B',
            pace: 'Dramatic'
        }
    },
    'ai.ambient_sound': {
        type: 'ai.ambient_sound',
        label: 'Ambient Sound',
        category: 'ai',
        icon: 'Volume2',
        description: 'Atmospheric room tones, nature soundscapes, weather, and background chatter',
        estimatedCredits: 8,
        inputs: {
            prompt: { type: 'prompt', label: 'Environment Vibe', required: true },
            location: { type: 'location', label: 'Location Specs', required: false }
        },
        outputs: {
            audio: { type: 'audio', label: 'Ambient Audio Loop' }
        },
        defaultConfig: {
            environment: 'Rain on windshield in deserted cyber city',
            duration: 30
        }
    },
    'ai.audio_cleanup': {
        type: 'ai.audio_cleanup',
        label: 'Audio Cleanup',
        category: 'ai',
        icon: 'Sliders',
        description: 'Neural vocal isolation, echo cancellation, hum removal, and room reverb wipe',
        estimatedCredits: 6,
        inputs: {
            audio: { type: 'audio', label: 'Raw Audio', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Cleaned Studio Audio' }
        },
        defaultConfig: {
            mode: 'Studio Vocal Isolation',
            dereverb: true
        }
    },
    'ai.audio_transcribe': {
        type: 'ai.audio_transcribe',
        label: 'Audio Transcribe & Translate',
        category: 'ai',
        icon: 'FileText',
        description: 'Whisper-based timestamped speech-to-text, speaker diarization, and multilingual translation',
        estimatedCredits: 5,
        inputs: {
            audio: { type: 'audio', label: 'Audio Track', required: true }
        },
        outputs: {
            text: { type: 'text', label: 'Transcript' },
            script: { type: 'script', label: 'SRT Subtitles' }
        },
        defaultConfig: {
            engine: 'Whisper Large v3',
            targetLanguage: 'Original (Auto-detect)',
            timestamps: true
        }
    },
    'ai.voice_isolation': {
        type: 'ai.voice_isolation',
        label: 'Voice Isolation',
        category: 'ai',
        icon: 'Volume2',
        description: 'Separate dialogue vocals from background score, Foley sound effects, and room noise',
        estimatedCredits: 6,
        inputs: {
            audio: { type: 'audio', label: 'Audio Mix', required: true }
        },
        outputs: {
            voice: { type: 'voice', label: 'Isolated Vocal' },
            audio: { type: 'audio', label: 'Instrumental Bed' }
        },
        defaultConfig: {
            separationModel: 'Demucs v4 / MDX-Net',
            aggressiveness: 'Cinema Clean (80%)'
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 3. CREATIVE CONTROL NODES (Cinematography, Framing, Lighting & Style)
    // ═══════════════════════════════════════════════════════════════════════════
    'creative.camera_control': {
        type: 'creative.camera_control',
        label: 'Camera Angle & Motion',
        category: 'creative',
        icon: 'Camera',
        description: 'Set camera angles, motion trajectories, tracking speed, and crane elevation',
        estimatedCredits: 0,
        inputs: {
            control: { type: 'control', label: 'Preset Overrides', required: false }
        },
        outputs: {
            control: { type: 'control', label: 'Camera Parameters' },
            prompt: { type: 'prompt', label: 'Camera Prompt Modifier' }
        },
        defaultConfig: {
            angle: 'Low Angle Hero Shot',
            movement: 'Slow Orbiting Push-In',
            speed: 'Cinematic Smooth',
            lens: 'Anamorphic 35mm'
        }
    },
    'creative.lens_dof': {
        type: 'creative.lens_dof',
        label: 'Lens & Depth of Field',
        category: 'creative',
        icon: 'Eye',
        description: 'Configure focal length (24mm, 50mm, 85mm), aperture (f/1.4), and bokeh',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            control: { type: 'control', label: 'Lens Specs' },
            prompt: { type: 'prompt', label: 'Lens Modifiers' }
        },
        defaultConfig: {
            focalLength: '50mm Prime',
            aperture: 'f/1.8 Shallow Bokeh',
            distortion: 'Subtle Vignette'
        }
    },
    'creative.lighting_environment': {
        type: 'creative.lighting_environment',
        label: 'Lighting & Environment',
        category: 'creative',
        icon: 'Sun',
        description: 'Set volumetric lighting, time of day, weather atmosphere, and haze',
        estimatedCredits: 0,
        inputs: {
            location: { type: 'location', label: 'Location Specs', required: false }
        },
        outputs: {
            control: { type: 'control', label: 'Lighting Specs' },
            prompt: { type: 'prompt', label: 'Lighting Prompt' }
        },
        defaultConfig: {
            timeOfDay: 'Blue Hour Dusk',
            lightingScheme: 'Neon Rim Volumetric Haze',
            weather: 'Light Rain / Wet Streets'
        }
    },
    'creative.color_grading': {
        type: 'creative.color_grading',
        label: 'Color Grading & LUT',
        category: 'creative',
        icon: 'Palette',
        description: 'Apply professional cinematic LUTs, contrast curves, and color gamuts',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            grading: { type: 'grading', label: 'Grading Profile' },
            prompt: { type: 'prompt', label: 'Color Grade Prompt' }
        },
        defaultConfig: {
            lutPreset: 'Teal & Orange Blockbuster',
            contrast: 'Kodak 5219 Film Stock',
            saturation: 1.05
        }
    },
    'creative.composition_framing': {
        type: 'creative.composition_framing',
        label: 'Composition & Framing',
        category: 'creative',
        icon: 'Maximize2',
        description: 'Set rule-of-thirds, center symmetry, Dutch angle, and framing distance',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            control: { type: 'control', label: 'Framing Specs' },
            prompt: { type: 'prompt', label: 'Framing Prompt' }
        },
        defaultConfig: {
            framing: 'Rule of Thirds Cinematic',
            distance: 'Medium Close-Up',
            aspectRatio: '2.39:1 Anamorphic'
        }
    },
    'creative.acting_emotion': {
        type: 'creative.acting_emotion',
        label: 'Acting & Emotion Direction',
        category: 'creative',
        icon: 'Smile',
        description: 'Direct character emotional intensity, micro-expressions, and performance tone',
        estimatedCredits: 0,
        inputs: {
            character: { type: 'character', label: 'Character', required: false }
        },
        outputs: {
            prompt: { type: 'prompt', label: 'Acting Directives' }
        },
        defaultConfig: {
            emotion: 'Intense Resolute Focus',
            subtext: 'Holding back vulnerability',
            intensity: 0.85
        }
    },
    'creative.format_specs': {
        type: 'creative.format_specs',
        label: 'Format, Resolution & FPS',
        category: 'creative',
        icon: 'Sliders',
        description: 'Master canvas resolution, aspect ratio (16:9, 9:16, 21:9), and framerate (24/60fps)',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            control: { type: 'control', label: 'Render Profile' }
        },
        defaultConfig: {
            aspectRatio: '16:9',
            resolution: '4K UHD (3840x2160)',
            fps: 24
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 4. STORY / FILM PRODUCTION NODES
    // ═══════════════════════════════════════════════════════════════════════════
    'story.idea_to_story': {
        type: 'story.idea_to_story',
        label: 'Idea → Story',
        category: 'story',
        icon: 'Sparkles',
        description: 'Flesh out raw one-sentence premise into structured 3-act narrative logline and synopsis',
        estimatedCredits: 4,
        inputs: {
            prompt: { type: 'prompt', label: 'Premise / Concept', required: true }
        },
        outputs: {
            story: { type: 'story', label: 'Story Arc & Synopsis' },
            text: { type: 'text', label: 'Narrative Outline' }
        },
        defaultConfig: {
            structure: '3-Act Hero Journey',
            tone: 'Cinematic Thriller'
        }
    },
    'story.story_to_screenplay': {
        type: 'story.story_to_screenplay',
        label: 'Story → Screenplay',
        category: 'story',
        icon: 'FileCode',
        description: 'Convert narrative synopsis into industry-standard Hollywood screenplay script format',
        estimatedCredits: 6,
        inputs: {
            story: { type: 'story', label: 'Story Arc', required: true }
        },
        outputs: {
            script: { type: 'script', label: 'Screenplay' },
            text: { type: 'text', label: 'Formatted Script' }
        },
        defaultConfig: {
            pagesEstimate: 3,
            format: 'Fountain / Industry Standard'
        }
    },
    'story.screenplay_to_scenes': {
        type: 'story.screenplay_to_scenes',
        label: 'Screenplay → Scenes',
        category: 'story',
        icon: 'Layers',
        description: 'Parse screenplay script into discrete scenes with sluglines and beats',
        estimatedCredits: 4,
        inputs: {
            script: { type: 'script', label: 'Screenplay Script', required: true }
        },
        outputs: {
            scene: { type: 'scene', label: 'Parsed Scenes' },
            text: { type: 'text', label: 'Scene Beats JSON' }
        },
        defaultConfig: {
            granularity: 'Full Scenes with Sluglines'
        }
    },
    'story.scene_to_shots': {
        type: 'story.scene_to_shots',
        label: 'Scene → Shots',
        category: 'story',
        icon: 'Film',
        description: 'Decompose scene into sequential camera shot lists (Master, Coverage, Close-up)',
        estimatedCredits: 5,
        inputs: {
            scene: { type: 'scene', label: 'Scene Definition', required: true }
        },
        outputs: {
            shotlist: { type: 'shotlist', label: 'Shot List' },
            shot: { type: 'shot', label: 'Active Shot' }
        },
        defaultConfig: {
            shotCount: 5,
            pacing: 'Dynamic Cinematic'
        }
    },
    'story.shot_to_prompt': {
        type: 'story.shot_to_prompt',
        label: 'Shot → Prompt',
        category: 'story',
        icon: 'Wand2',
        description: 'Synthesize optimal generative image & motion prompts from shot directives',
        estimatedCredits: 2,
        inputs: {
            shot: { type: 'shot', label: 'Shot Directives', required: true },
            character: { type: 'character', label: 'Character Bible', required: false },
            location: { type: 'location', label: 'Location Specs', required: false },
            control: { type: 'control', label: 'Creative Controls', required: false }
        },
        outputs: {
            prompt: { type: 'prompt', label: 'Engineered Prompt' },
            text: { type: 'text', label: 'Negative Prompt' }
        },
        defaultConfig: {
            targetModel: 'Flux / Veo 3.1',
            detailLevel: 'Photorealistic Masterpiece'
        }
    },
    'story.character_bible': {
        type: 'story.character_bible',
        label: 'Character Bible',
        category: 'story',
        icon: 'UserCheck',
        description: 'Persistent cast repository with character arcs, traits, costume, and wardrobe notes',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            character: { type: 'character', label: 'Cast Bible' }
        },
        defaultConfig: {
            castMembers: 'Protagonist, Antagonist, Supporting'
        }
    },
    'story.location_bible': {
        type: 'story.location_bible',
        label: 'Location Bible',
        category: 'story',
        icon: 'Compass',
        description: 'Repository of story locations with environmental details and lighting rules',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            location: { type: 'location', label: 'Location Specs' }
        },
        defaultConfig: {
            locationName: 'Neo Tokyo Rooftop Sanctuary'
        }
    },
    'story.prop_bible': {
        type: 'story.prop_bible',
        label: 'Prop & Asset Bible',
        category: 'story',
        icon: 'Box',
        description: 'Consistent hero props, vehicles, weapons, and signature artifacts catalog',
        estimatedCredits: 0,
        inputs: {},
        outputs: {
            product: { type: 'product', label: 'Prop Specifications' }
        },
        defaultConfig: {
            propName: 'Neural Cyberdeck Implant'
        }
    },
    'story.continuity_rules': {
        type: 'story.continuity_rules',
        label: 'Continuity Rules',
        category: 'story',
        icon: 'ShieldCheck',
        description: 'Maintain strict visual continuity: costume color, eye-lines, lighting, and timeline',
        estimatedCredits: 0,
        inputs: {
            character: { type: 'character', label: 'Character Bible', required: false },
            location: { type: 'location', label: 'Location Specs', required: false }
        },
        outputs: {
            control: { type: 'control', label: 'Continuity Enforcement' }
        },
        defaultConfig: {
            enforceCostume: true,
            enforceEyelineMatch: true,
            enforceLightingPalette: true
        }
    },
    'story.shot_list': {
        type: 'story.shot_list',
        label: 'Shot List',
        category: 'story',
        icon: 'ListFilter',
        description: 'Production call sheet and organized shot list breakdown ready for generation',
        estimatedCredits: 0,
        inputs: {
            shotlist: { type: 'shotlist', label: 'Input Shots', required: false }
        },
        outputs: {
            shotlist: { type: 'shotlist', label: 'Final Shot List' }
        },
        defaultConfig: {
            shotsTotal: 6
        }
    },
    'story.storyboard_generator': {
        type: 'story.storyboard_generator',
        label: 'Storyboard Generator',
        category: 'story',
        icon: 'Layers',
        description: 'Generate multi-panel sequential storyboard animatics across all shots',
        estimatedCredits: 15,
        inputs: {
            shotlist: { type: 'shotlist', label: 'Shot List', required: true }
        },
        outputs: {
            storyboard: { type: 'storyboard', label: 'Storyboard Deck' },
            image: { type: 'image', label: 'Overview Grid' }
        },
        defaultConfig: {
            layout: '2x3 Storyboard Grid',
            sketchStyle: 'Cinematic Concept Board'
        }
    },
    'story.scene_generation': {
        type: 'story.scene_generation',
        label: 'Scene Generation Master',
        category: 'story',
        icon: 'Clapperboard',
        description: 'Coordinate complete scene assembly: shots, audio, and pacing into a rough-cut',
        estimatedCredits: 35,
        inputs: {
            scene: { type: 'scene', label: 'Scene Specs', required: true },
            video: { type: 'video', label: 'Rendered Shots', required: false },
            audio: { type: 'audio', label: 'Audio / Dialogue', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Scene Master Video' },
            timeline: { type: 'timeline', label: 'Scene Timeline' }
        },
        defaultConfig: {
            autoPacing: true
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 5. PROCESSING NODES
    'image.resize': {
        type: 'image.resize',
        label: 'Image Resize',
        category: 'processing',
        icon: 'Scaling',
        description: 'Transform canvas dimensions, padding, or crop ratios',
        estimatedCredits: 1,
        inputs: {
            image: { type: 'image', label: 'Input Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Resized Image' }
        },
        defaultConfig: {
            width: 1920,
            height: 1080,
            aspectRatio: '16:9'
        }
    },
    'image.upscale': {
        type: 'image.upscale',
        label: 'Image Upscale',
        category: 'processing',
        icon: 'Maximize2',
        description: 'Neural super-resolution upscale by 2x or 4x preserving crisp detail',
        estimatedCredits: 15,
        inputs: {
            image: { type: 'image', label: 'Input Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Upscaled Image' }
        },
        defaultConfig: {
            factor: 2
        }
    },
    'image_upscale': {
        type: 'image_upscale',
        label: 'AI Upscaler',
        category: 'processing',
        icon: 'Maximize2',
        description: 'Neural super-resolution upscale by 2x or 4x preserving crisp detail',
        estimatedCredits: 15,
        inputs: {
            image: { type: 'image', label: 'Input Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Upscaled Image' }
        },
        defaultConfig: {
            factor: 2
        }
    },
    'image.remove_bg': {
        type: 'image.remove_bg',
        label: 'Remove Background',
        category: 'processing',
        icon: 'Scissors',
        description: 'Crisp subject isolation and transparent alpha clipping',
        estimatedCredits: 8,
        inputs: {
            image: { type: 'image', label: 'Input Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Isolated Image' }
        },
        defaultConfig: {}
    },
    'image_remove_bg': {
        type: 'image_remove_bg',
        label: 'Remove Background',
        category: 'processing',
        icon: 'Scissors',
        description: 'Crisp subject isolation and transparent alpha clipping',
        estimatedCredits: 8,
        inputs: {
            image: { type: 'image', label: 'Input Image', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Isolated Image' }
        },
        defaultConfig: {}
    },
    'video.trim': {
        type: 'video.trim',
        label: 'Video Trim & Cut',
        category: 'processing',
        icon: 'Film',
        description: 'Cut start and end timestamps from a video clip',
        estimatedCredits: 2,
        inputs: {
            video: { type: 'video', label: 'Input Video', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Trimmed Video' }
        },
        defaultConfig: {
            startTime: 0,
            endTime: 5
        }
    },
    'video.upscale': {
        type: 'video.upscale',
        label: 'Video Upscale (4K)',
        category: 'processing',
        icon: 'Tv',
        description: 'Neural video super-resolution to 2K/4K with temporal coherence',
        estimatedCredits: 40,
        inputs: {
            video: { type: 'video', label: 'Input Video', required: true }
        },
        outputs: {
            video: { type: 'video', label: '4K Video' }
        },
        defaultConfig: {
            resolution: '4k'
        }
    },
    'audio.dsp': {
        type: 'audio.dsp',
        label: 'Audio DSP / Filter',
        category: 'processing',
        icon: 'Sliders',
        description: 'Normalize loudness, volume gain, fade-in, and fade-out',
        estimatedCredits: 1,
        inputs: {
            audio: { type: 'audio', label: 'Input Audio', required: true }
        },
        outputs: {
            audio: { type: 'audio', label: 'Processed Audio' }
        },
        defaultConfig: {
            volume: 1.0,
            normalize: true,
            fadeIn: 0.5,
            fadeOut: 0.5
        }
    },
    'ffmpeg.transform': {
        type: 'ffmpeg.transform',
        label: 'FFmpeg Transform',
        category: 'processing',
        icon: 'Terminal',
        description: 'Direct filtergraph processing for audio/video muxing and encoding',
        estimatedCredits: 2,
        inputs: {
            video: { type: 'video', label: 'Video Source', required: false },
            audio: { type: 'audio', label: 'Audio Source', required: false },
            image: { type: 'image', label: 'Image Source', required: false }
        },
        outputs: {
            media: { type: 'any', label: 'Transformed Media' }
        },
        defaultConfig: {
            filterArgs: '-c:v copy -c:a copy'
        }
    },

    // ─── Extended Processing Nodes (Editing, Audio Mixing, Subtitles) ───
    'processing.crop': {
        type: 'processing.crop',
        label: 'Video / Image Crop',
        category: 'processing',
        icon: 'Scissors',
        description: 'Crop bounding box or enforce aspect ratios (9:16 vertical, 1:1 square, 16:9)',
        estimatedCredits: 1,
        inputs: {
            media: { type: 'any', label: 'Media Source', required: true }
        },
        outputs: {
            media: { type: 'any', label: 'Cropped Media' }
        },
        defaultConfig: {
            aspectRatio: '9:16',
            fit: 'cover'
        }
    },
    'processing.merge_clips': {
        type: 'processing.merge_clips',
        label: 'Merge & Concatenate',
        category: 'processing',
        icon: 'Film',
        description: 'Concatenate multiple sequential video clips seamlessly into one master reel',
        estimatedCredits: 3,
        inputs: {
            clip1: { type: 'video', label: 'Clip 1', required: true },
            clip2: { type: 'video', label: 'Clip 2', required: false },
            clip3: { type: 'video', label: 'Clip 3', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Merged Video' }
        },
        defaultConfig: {
            transition: 'Crossfade 0.5s'
        }
    },
    'processing.transitions': {
        type: 'processing.transitions',
        label: 'Video Transitions',
        category: 'processing',
        icon: 'Sliders',
        description: 'Apply dissolve, wipe, whip-pan, light leak, or glitch cut between scenes',
        estimatedCredits: 2,
        inputs: {
            video: { type: 'video', label: 'Input Video', required: true }
        },
        outputs: {
            video: { type: 'video', label: 'Transitioned Video' }
        },
        defaultConfig: {
            effect: 'Cross Dissolve',
            duration: 0.75
        }
    },
    'processing.frame_extraction': {
        type: 'processing.frame_extraction',
        label: 'Frame Extraction',
        category: 'processing',
        icon: 'Image',
        description: 'Extract crisp still PNG frames at specific timestamp or interval',
        estimatedCredits: 1,
        inputs: {
            video: { type: 'video', label: 'Source Video', required: true }
        },
        outputs: {
            image: { type: 'image', label: 'Extracted Frame' }
        },
        defaultConfig: {
            timestamp: 0.0
        }
    },
    'processing.subtitle_generator': {
        type: 'processing.subtitle_generator',
        label: 'Subtitle & Captions',
        category: 'processing',
        icon: 'Type',
        description: 'AI Whisper transcription to burnt-in karaoke or exportable SRT/VTT captions',
        estimatedCredits: 3,
        inputs: {
            video: { type: 'video', label: 'Video Clip', required: false },
            audio: { type: 'audio', label: 'Audio Track', required: false }
        },
        outputs: {
            video: { type: 'video', label: 'Video with Captions' },
            text: { type: 'text', label: 'SRT Subtitles' }
        },
        defaultConfig: {
            style: 'Viral Bold Highlighter',
            burnIn: true
        }
    },
    'processing.audio_mixing': {
        type: 'processing.audio_mixing',
        label: 'Audio Mixing & Ducking',
        category: 'processing',
        icon: 'Volume2',
        description: 'Mix voiceover, background music, and SFX with automatic speech sidechain ducking',
        estimatedCredits: 2,
        inputs: {
            voice: { type: 'audio', label: 'Voiceover', required: true },
            music: { type: 'audio', label: 'Music BGM', required: false },
            sfx: { type: 'audio', label: 'SFX Track', required: false }
        },
        outputs: {
            audio: { type: 'audio', label: 'Master Mixed Audio' }
        },
        defaultConfig: {
            duckingAmount: -14,
            voiceGain: 1.0,
            musicGain: 0.35
        }
    },
    'processing.color_correction': {
        type: 'processing.color_correction',
        label: 'Color Correction FX',
        category: 'processing',
        icon: 'Palette',
        description: 'Hardware-accelerated exposure, contrast, temperature, and tint balancing',
        estimatedCredits: 2,
        inputs: {
            media: { type: 'any', label: 'Media Source', required: true },
            grading: { type: 'grading', label: 'Grading Profile', required: false }
        },
        outputs: {
            media: { type: 'any', label: 'Graded Output' }
        },
        defaultConfig: {
            temperature: 0,
            tint: 0,
            exposure: 0
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 6. LOGIC & AUTONOMOUS AGENT NODES
    // ═══════════════════════════════════════════════════════════════════════════
    'agent.ai_director': {
        type: 'agent.ai_director',
        label: 'Director Agent',
        category: 'agent',
        icon: 'Clapperboard',
        description: 'Autonomous creative director orchestrating tone, pacing, story coherence, and shot vision',
        estimatedCredits: 6,
        inputs: {
            story: { type: 'story', label: 'Story Arc', required: false },
            script: { type: 'script', label: 'Screenplay', required: false }
        },
        outputs: {
            agent: { type: 'agent', label: 'Director Directives' },
            control: { type: 'control', label: 'Creative Vision' }
        },
        defaultConfig: {
            style: 'Denis Villeneuve Atmospheric',
            goal: 'Maximize tension and visual poetry'
        }
    },
    'agent.screenwriter': {
        type: 'agent.screenwriter',
        label: 'Screenwriter Agent',
        category: 'agent',
        icon: 'Brain',
        description: 'Autonomous script doctor generating dialogue, punch-ups, and dramatic character beats',
        estimatedCredits: 5,
        inputs: {
            story: { type: 'story', label: 'Story Synopsis', required: true }
        },
        outputs: {
            script: { type: 'script', label: 'Polished Screenplay' }
        },
        defaultConfig: {
            focus: 'Subtext and naturalistic dialogue'
        }
    },
    'agent.cinematographer': {
        type: 'agent.cinematographer',
        label: 'Cinematographer Agent',
        category: 'agent',
        icon: 'Camera',
        description: 'Lighting, lens selection, composition, and visual language specialist',
        estimatedCredits: 4,
        inputs: {
            shotlist: { type: 'shotlist', label: 'Shot List', required: true }
        },
        outputs: {
            control: { type: 'control', label: 'Cinematography Specs' }
        },
        defaultConfig: {
            cameraPackage: 'ARRI Alexa 65 + Cooke Anamorphic'
        }
    },
    'agent.editor': {
        type: 'agent.editor',
        label: 'Editor Agent',
        category: 'agent',
        icon: 'Film',
        description: 'Analyzes visual pacing, rhythm, eye-trace, and cuts assembly into engaging edits',
        estimatedCredits: 5,
        inputs: {
            video: { type: 'video', label: 'Rough Footage', required: false },
            audio: { type: 'audio', label: 'Pacing Audio', required: false }
        },
        outputs: {
            timeline: { type: 'timeline', label: 'Edit Decision List (EDL)' }
        },
        defaultConfig: {
            rhythm: 'Fast-paced Kinetic Action'
        }
    },
    'agent.continuity_checker': {
        type: 'agent.continuity_checker',
        label: 'Continuity Agent',
        category: 'agent',
        icon: 'ShieldCheck',
        description: 'Scans shot outputs to guarantee character wardrobe, hair, props, and lighting coherence',
        estimatedCredits: 3,
        inputs: {
            image: { type: 'image', label: 'Generated Frame', required: true },
            character: { type: 'character', label: 'Character Bible', required: false }
        },
        outputs: {
            condition: { type: 'condition', label: 'Pass / Fail' },
            text: { type: 'text', label: 'Audit Report' }
        },
        defaultConfig: {
            threshold: 0.88
        }
    },
    'agent.quality_check': {
        type: 'agent.quality_check',
        label: 'Quality-Check Agent',
        category: 'agent',
        icon: 'CheckCircle2',
        description: 'VQA inspects artifacts, uncanny faces, anatomical anomalies, and hallucinated limbs',
        estimatedCredits: 2,
        inputs: {
            media: { type: 'any', label: 'Rendered Media', required: true }
        },
        outputs: {
            condition: { type: 'condition', label: 'Quality Pass' },
            text: { type: 'text', label: 'Critique & Score' }
        },
        defaultConfig: {
            minScore: 85,
            autoRejectHallucinations: true
        }
    },
    'agent.producer': {
        type: 'agent.producer',
        label: 'Producer Agent',
        category: 'agent',
        icon: 'Clapperboard',
        description: 'Autonomous creative producer tracking scene budgets, credit quotas, shot status, and milestones',
        estimatedCredits: 1,
        inputs: {
            script: { type: 'script', label: 'Screenplay Script', required: false },
            shotlist: { type: 'shotlist', label: 'Shot List', required: false }
        },
        outputs: {
            text: { type: 'text', label: 'Production Summary' },
            control: { type: 'control', label: 'Budget Allocations' }
        },
        defaultConfig: {
            maxCreditBudget: 500,
            qualityTier: 'Cinematic High',
            deadlineMode: 'Fast Turnaround'
        }
    },
    'agent.prompt_optimizer': {
        type: 'agent.prompt_optimizer',
        label: 'Prompt Optimizer',
        category: 'agent',
        icon: 'Wand2',
        description: 'Auto-enhances raw prompts with negative tokens, camera terminology, and style weights',
        estimatedCredits: 1,
        inputs: {
            prompt: { type: 'prompt', label: 'Raw Prompt', required: true }
        },
        outputs: {
            prompt: { type: 'prompt', label: 'Optimized Prompt' }
        },
        defaultConfig: {
            targetEngine: 'Flux & Midjourney v6'
        }
    },
    'agent.model_router': {
        type: 'agent.model_router',
        label: 'Model Router & BYOK',
        category: 'agent',
        icon: 'GitBranch',
        description: 'Dynamically routes prompts to optimal model based on quality, latency, credit caps, or BYOK keys',
        estimatedCredits: 1,
        inputs: {
            prompt: { type: 'prompt', label: 'User Request', required: true }
        },
        outputs: {
            routeA: { type: 'prompt', label: 'Route A (Veo / Kling)' },
            routeB: { type: 'prompt', label: 'Route B (Flux / Midjourney)' },
            routeC: { type: 'prompt', label: 'Route C (Fast / Budget)' }
        },
        defaultConfig: {
            strategy: 'Best cinematic video under 50 credits',
            maxCreditsThreshold: 50,
            providerMode: 'Sceneity Managed Credits',
            fallbackPolicy: 'Auto-Downgrade on Rate Limit'
        }
    },
    'logic.condition': {
        type: 'logic.condition',
        label: 'Condition (If/Else)',
        category: 'agent',
        icon: 'HelpCircle',
        description: 'Evaluate input against operand and route to True or False branch',
        estimatedCredits: 0,
        inputs: {
            input: { type: 'any', label: 'Input Value', required: true }
        },
        outputs: {
            trueOutput: { type: 'any', label: 'True Branch' },
            falseOutput: { type: 'any', label: 'False Branch' },
            condition: { type: 'condition', label: 'Result (Bool)' }
        },
        defaultConfig: {
            operator: 'is_not_empty',
            operand: ''
        }
    },
    'logic.router': {
        type: 'logic.router',
        label: 'Router (Switch)',
        category: 'agent',
        icon: 'GitPullRequest',
        description: 'Direct data flow dynamically between branch A, B, or C',
        estimatedCredits: 0,
        inputs: {
            input: { type: 'any', label: 'Input', required: true }
        },
        outputs: {
            routeA: { type: 'any', label: 'Route A' },
            routeB: { type: 'any', label: 'Route B' },
            routeC: { type: 'any', label: 'Route C' }
        },
        defaultConfig: {
            route: 'routeA'
        }
    },
    'logic.loop': {
        type: 'logic.loop',
        label: 'Loop (Iterate)',
        category: 'agent',
        icon: 'Repeat',
        description: 'Repeat execution for a fixed number of iterations',
        estimatedCredits: 0,
        inputs: {
            item: { type: 'any', label: 'Input Item', required: true }
        },
        outputs: {
            item: { type: 'any', label: 'Iteration Item' }
        },
        defaultConfig: {
            iterations: 3
        }
    },
    'logic.merge': {
        type: 'logic.merge',
        label: 'Merge (Combine)',
        category: 'agent',
        icon: 'GitMerge',
        description: 'Combine up to 4 parallel branch outputs into a unified payload',
        estimatedCredits: 0,
        inputs: {
            item1: { type: 'any', label: 'Input 1', required: false },
            item2: { type: 'any', label: 'Input 2', required: false },
            item3: { type: 'any', label: 'Input 3', required: false },
            item4: { type: 'any', label: 'Input 4', required: false }
        },
        outputs: {
            merged: { type: 'any', label: 'Merged Array' },
            text: { type: 'text', label: 'Joined Text' }
        },
        defaultConfig: {
            separator: '\n'
        }
    },
    'logic.delay': {
        type: 'logic.delay',
        label: 'Delay / Pause',
        category: 'agent',
        icon: 'Clock',
        description: 'Introduce a timed delay before executing downstream nodes',
        estimatedCredits: 0,
        inputs: {
            input: { type: 'any', label: 'Input', required: false }
        },
        outputs: {
            output: { type: 'any', label: 'Output' }
        },
        defaultConfig: {
            seconds: 2
        }
    },
    'logic.retry': {
        type: 'logic.retry',
        label: 'Retry & Fallback',
        category: 'agent',
        icon: 'RotateCcw',
        description: 'Retry upstream node up to N times on error or quality failure',
        estimatedCredits: 0,
        inputs: {
            input: { type: 'any', label: 'Input', required: true }
        },
        outputs: {
            output: { type: 'any', label: 'Passed Output' }
        },
        defaultConfig: {
            maxRetries: 3
        }
    },
    'logic.human_approval': {
        type: 'logic.human_approval',
        label: 'Human Approval Gate',
        category: 'agent',
        icon: 'UserCheck',
        description: 'Pause flow execution for user inspection and manual click to approve or reject',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Candidate Asset', required: true }
        },
        outputs: {
            approved: { type: 'any', label: 'Approved Output' }
        },
        defaultConfig: {
            promptMessage: 'Please inspect the rendered candidate before finalizing.'
        }
    },
    'logic.split': {
        type: 'logic.split',
        label: 'Split (Distribute)',
        category: 'agent',
        icon: 'GitBranch',
        description: 'Distribute incoming payload or prompt to multiple parallel downstream branches',
        estimatedCredits: 0,
        inputs: {
            input: { type: 'any', label: 'Input Payload', required: true }
        },
        outputs: {
            out1: { type: 'any', label: 'Branch 1' },
            out2: { type: 'any', label: 'Branch 2' },
            out3: { type: 'any', label: 'Branch 3' }
        },
        defaultConfig: {
            splitMode: 'Broadcast Duplication'
        }
    },
    'logic.parallel': {
        type: 'logic.parallel',
        label: 'Parallel Orchestrator',
        category: 'agent',
        icon: 'GitMerge',
        description: 'Execute multiple downstream branches concurrently with rate-limiting and barrier join',
        estimatedCredits: 0,
        inputs: {
            branch1: { type: 'any', label: 'Task 1', required: false },
            branch2: { type: 'any', label: 'Task 2', required: false },
            branch3: { type: 'any', label: 'Task 3', required: false }
        },
        outputs: {
            results: { type: 'any', label: 'Aggregated Results' }
        },
        defaultConfig: {
            concurrency: 4,
            timeoutSeconds: 60
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 5. OUTPUT NODES
    // ═══════════════════════════════════════════════════════════════════════════
    'output.save_asset': {
        type: 'output.save_asset',
        label: 'Save to Asset Library',
        category: 'output',
        icon: 'Save',
        description: 'Persist generated output to your persistent Sceneity Asset Vault',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Asset Payload', required: true }
        },
        outputs: {
            asset: { type: 'asset', label: 'Saved Asset' }
        },
        defaultConfig: {
            assetName: 'Generated Flow Asset'
        }
    },
    'output.export': {
        type: 'output.export',
        label: 'Export Asset',
        category: 'output',
        icon: 'Share2',
        description: 'Format output for production delivery (MP4 / WebP / WAV)',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Media Source', required: true }
        },
        outputs: {},
        defaultConfig: {
            format: 'mp4',
            resolution: '1080p'
        }
    },
    'output.download': {
        type: 'output.download',
        label: 'Direct Download',
        category: 'output',
        icon: 'Download',
        description: 'Provide an instant download button for the final rendered media',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Media Source', required: true }
        },
        outputs: {},
        defaultConfig: {
            filename: 'flow_output'
        }
    },
    'output.send_to_project': {
        type: 'output.send_to_project',
        label: 'Composition',
        category: 'output',
        icon: 'Film',
        description: 'Multi-track timeline composition and master video monitor',
        estimatedCredits: 0,
        inputs: {
            video: { type: 'video', label: 'Video Track', required: false },
            audio: { type: 'audio', label: 'Text to Speech Track', required: false }
        },
        outputs: {},
        defaultConfig: {
            label: 'Composition'
        }
    },
    'media_preview': {
        type: 'media_preview',
        label: 'Media Preview',
        category: 'output',
        icon: 'Eye',
        description: 'Interactive canvas preview player for images, video, and audio',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Media Source', required: true }
        },
        outputs: {},
        defaultConfig: {}
    },
    'timeline_output': {
        type: 'timeline_output',
        label: 'Send to Video Timeline',
        category: 'output',
        icon: 'Film',
        description: 'Export clips directly to Sceneity Video Editor (/video-editor)',
        estimatedCredits: 0,
        inputs: {
            video: { type: 'video', label: 'Video Clip', required: false },
            audio: { type: 'audio', label: 'Audio Track', required: false },
            image: { type: 'image', label: 'Image Card', required: false }
        },
        outputs: {
            timeline: { type: 'timeline', label: 'Timeline Clip' }
        },
        defaultConfig: {
            label: 'Master Composition'
        }
    },
    'output.gif': {
        type: 'output.gif',
        label: 'Animated GIF',
        category: 'output',
        icon: 'Image',
        description: 'Export animated GIF with palette optimization and looping controls',
        estimatedCredits: 0,
        inputs: {
            video: { type: 'video', label: 'Video Source', required: true }
        },
        outputs: {},
        defaultConfig: {
            fps: 15,
            loop: true
        }
    },
    'output.pdf_storyboard': {
        type: 'output.pdf_storyboard',
        label: 'PDF Storyboard Deck',
        category: 'output',
        icon: 'FileText',
        description: 'Compile and download printable, presentation-ready PDF storyboard deck',
        estimatedCredits: 0,
        inputs: {
            storyboard: { type: 'storyboard', label: 'Storyboard Deck', required: true }
        },
        outputs: {},
        defaultConfig: {
            pageOrientation: 'Landscape A4',
            includeDirectorNotes: true
        }
    },
    'output.shot_list': {
        type: 'output.shot_list',
        label: 'Shot List / Call Sheet',
        category: 'output',
        icon: 'ListFilter',
        description: 'Export industry-standard CSV, PDF, or Markdown production shot list',
        estimatedCredits: 0,
        inputs: {
            shotlist: { type: 'shotlist', label: 'Shot List', required: true }
        },
        outputs: {},
        defaultConfig: {
            format: 'CSV / PDF'
        }
    },
    'output.script': {
        type: 'output.script',
        label: 'Final Screenplay Script',
        category: 'output',
        icon: 'FileCode',
        description: 'Export Hollywood-standard Fountain or PDF screenplay script document',
        estimatedCredits: 0,
        inputs: {
            script: { type: 'script', label: 'Screenplay Script', required: true }
        },
        outputs: {},
        defaultConfig: {
            format: 'Fountain / PDF'
        }
    },
    'output.final_film': {
        type: 'output.final_film',
        label: 'Final Film Master',
        category: 'output',
        icon: 'Film',
        description: 'Render master cinematic film (ProRes / 4K H.265 / 5.1 surround sound)',
        estimatedCredits: 0,
        inputs: {
            video: { type: 'video', label: 'Master Video', required: true },
            audio: { type: 'audio', label: 'Master Audio', required: false }
        },
        outputs: {},
        defaultConfig: {
            codec: 'ProRes 422 HQ / H.265 Master',
            colorSpace: 'Rec.709 / Rec.2020 HDR'
        }
    },
    'output.social_media': {
        type: 'output.social_media',
        label: 'Social Media Versions',
        category: 'output',
        icon: 'Share2',
        description: 'Auto-format video deliverables for TikTok (9:16), Reels, YouTube (16:9), and X',
        estimatedCredits: 0,
        inputs: {
            video: { type: 'video', label: 'Master Video', required: true }
        },
        outputs: {},
        defaultConfig: {
            channels: ['TikTok 9:16', 'Instagram Reels', 'YouTube 16:9']
        }
    },
    'output.api_response': {
        type: 'output.api_response',
        label: 'API / Webhook Response',
        category: 'output',
        icon: 'Globe',
        description: 'Deliver generated assets directly as JSON payloads to upstream webhooks or microservices',
        estimatedCredits: 0,
        inputs: {
            media: { type: 'any', label: 'Asset Payload', required: true }
        },
        outputs: {},
        defaultConfig: {
            webhookUrl: '',
            payloadKey: 'assetUrl'
        }
    },
    'output.json': {
        type: 'output.json',
        label: 'JSON Metadata Export',
        category: 'output',
        icon: 'FileCode',
        description: 'Export structured workflow artifacts, lineage trees, and node payloads as formatted JSON',
        estimatedCredits: 0,
        inputs: {
            data: { type: 'any', label: 'Payload Data', required: true }
        },
        outputs: {},
        defaultConfig: {
            prettyPrint: true,
            includeTimestamps: true
        }
    },
    'output.send_to_storyboard': {
        type: 'output.send_to_storyboard',
        label: 'Send to Storyboard',
        category: 'output',
        icon: 'Film',
        description: 'Directly send generated keyframes, shots, and scene prompts to Sceneity Storyboard Studio',
        estimatedCredits: 0,
        inputs: {
            storyboard: { type: 'storyboard', label: 'Storyboard Deck', required: false },
            images: { type: 'image[]', label: 'Shot Panels', required: false }
        },
        outputs: {},
        defaultConfig: {
            targetBoard: 'Active Storyboard Project',
            autoOrder: true
        }
    }
};

