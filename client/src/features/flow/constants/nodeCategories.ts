/**
 * Sceneity Flow Studio — Official 8 Master Node Categories Metadata
 * Structured for Hollywood-grade visual AI production pipeline.
 */

export const NODE_CATEGORIES = {
    input: {
        id: 'input',
        label: '1. Input',
        badge: 'Input',
        color: '#06b6d4',
        bgColor: '#ecfeff',
        description: 'Feed text prompts, media assets, character models, scripts, and locations',
        subcategories: ['Prompt', 'Image', 'Video', 'Audio', 'File', 'URL', 'Script', 'Storyboard', 'Character', 'Location']
    },
    ai: {
        id: 'ai',
        label: '2. AI',
        badge: 'AI Gen',
        color: '#106876',
        bgColor: '#eef8f8',
        description: 'State-of-the-art multimodal generative AI models across image, video, audio, and speech',
        subcategories: ['LLM', 'Image Generate', 'Video Generate', 'Image Edit', 'Video Edit', 'TTS', 'Music', 'SFX', 'Upscale', 'Lip Sync']
    },
    cinematic: {
        id: 'cinematic',
        label: '3. Cinematic',
        badge: 'Cinematic',
        color: '#f97316',
        bgColor: '#fff7ed',
        description: 'Cinematography controls: lenses, lighting, framing, camera motion, and visual styles',
        subcategories: ['Director', 'Shot Planner', 'Camera', 'Lighting', 'Lens', 'Composition', 'Motion', 'Style']
    },
    story: {
        id: 'story',
        label: '4. Story',
        badge: 'Story',
        color: '#f59e0b',
        bgColor: '#fffbeb',
        description: 'Narrative structure, screenplays, scene breakdowns, shot lists, and continuity rules',
        subcategories: ['Story', 'Screenplay', 'Scene', 'Shot', 'Dialogue', 'Character', 'Location', 'Prop', 'Continuity']
    },
    agent: {
        id: 'agent',
        label: '5. Agent',
        badge: 'Agents',
        color: '#0284c7',
        bgColor: '#f0f9ff',
        description: 'Autonomous creative agents directing, writing, editing, and quality checking the production',
        subcategories: ['Director Agent', 'Writer Agent', 'Cinematographer Agent', 'Editor Agent', 'Continuity Agent', 'QC Agent', 'Prompt Agent']
    },
    logic: {
        id: 'logic',
        label: '6. Logic',
        badge: 'Logic',
        color: '#e11d48',
        bgColor: '#fff1f2',
        description: 'Flow orchestration: conditional branching, loops, barriers, splits, retries, and approval gates',
        subcategories: ['If', 'Switch', 'Loop', 'Merge', 'Split', 'Parallel', 'Retry', 'Approval', 'Human Input']
    },
    processing: {
        id: 'processing',
        label: '7. Processing',
        badge: 'FX & Edit',
        color: '#8b5cf6',
        bgColor: '#f5f3ff',
        description: 'Post-production operations: FFmpeg transcoding, trim, cut, crop, subtitle, color, and audio DSP',
        subcategories: ['FFmpeg', 'Trim', 'Cut', 'Merge', 'Crop', 'Resize', 'Subtitle', 'Color', 'Audio Mix', 'Format']
    },
    output: {
        id: 'output',
        label: '8. Output',
        badge: 'Output',
        color: '#10b981',
        bgColor: '#ecfdf5',
        description: 'Deliverables: master video rendering, multi-track timeline, storyboard decks, JSON, and social cuts',
        subcategories: ['Image', 'Video', 'Audio', 'Storyboard', 'Timeline', 'PDF', 'JSON', 'Export']
    }
};

export const CATEGORY_ORDER = ['input', 'ai', 'cinematic', 'story', 'agent', 'logic', 'processing', 'output'];
