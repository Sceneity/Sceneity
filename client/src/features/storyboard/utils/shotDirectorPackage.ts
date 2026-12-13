/**
 * Sceneity - Shot Director Package & AI Auto-Director Engine
 * Compiles structured generation packages combining:
 * CHARACTER + CHARACTER BIBLE + LOCATION BIBLE + SHOT PARAMETERS + CAMERA +
 * LIGHTING + ACTION + STYLE + CONTINUITY + PREVIOUS SHOT
 */

/**
 * Automatically calculates all 50+ cinematic parameters from shot action and scene context.
 */
export function autoDirectShot(shot: Record<string, any> = {}, scene: Record<string, any> = {}) {
    const actionText = (shot.action || shot.visual_prompt || shot.title || scene.title || '').toLowerCase();
    const sceneTime = (scene.time_of_day || 'night').toLowerCase();
    const sceneLoc = (scene.location || 'office').toLowerCase();

    // 1. Determine shot type & lens pairing
    let shotType = shot.shot_type || 'medium';
    let lens = '50mm';
    let aperture = 'f/2.0';
    let cameraAngle = 'eye_level';
    let movement = 'dolly_in';
    let cameraOrbit = 'S';
    let distance = 3.5;
    let heightAngle = 0;

    if (actionText.includes('eyes') || actionText.includes('photograph') || actionText.includes('detail') || actionText.includes('watch') || actionText.includes('gun')) {
        shotType = 'close_up';
        lens = '85mm';
        aperture = 'f/1.8';
        distance = 1.2;
        heightAngle = -5;
    } else if (actionText.includes('enters') || actionText.includes('walks into') || actionText.includes('room') || actionText.includes('city') || actionText.includes('street')) {
        shotType = 'wide';
        lens = '24mm';
        aperture = 'f/4.0';
        movement = 'tracking';
        distance = 8.0;
        heightAngle = 10;
    } else if (actionText.includes('looks down') || actionText.includes('studies') || actionText.includes('sits')) {
        shotType = 'medium_close_up';
        lens = '50mm';
        aperture = 'f/2.0';
        cameraAngle = 'high_angle';
        distance = 2.2;
        heightAngle = 20;
    } else if (actionText.includes('stands tall') || actionText.includes('aims') || actionText.includes('hero')) {
        shotType = 'medium_wide';
        lens = '35mm';
        aperture = 'f/2.8';
        cameraAngle = 'low_angle';
        distance = 4.0;
        heightAngle = -20;
    }

    // 2. Performance / Character emotion
    let emotion = 'suspicious';
    let pose = 'standing';
    let eyeDirection = 'looking_down';

    if (actionText.includes('studies') || actionText.includes('investigates') || actionText.includes('examines')) {
        emotion = 'intense';
        eyeDirection = 'looking_down';
        pose = 'leaning';
    } else if (actionText.includes('shouts') || actionText.includes('fights') || actionText.includes('runs')) {
        emotion = 'angry';
        eyeDirection = 'wandering';
        pose = 'in_motion';
    } else if (actionText.includes('alone') || actionText.includes('rain') || actionText.includes('cries')) {
        emotion = 'melancholic';
        eyeDirection = 'offscreen_left';
        pose = 'seated';
    }

    // 3. Lighting & Environment
    const isNight = sceneTime.includes('night') || actionText.includes('night') || actionText.includes('dark');
    const lightingStyle = isNight ? 'low_key' : 'natural_ambient';
    const colorTemp = isNight ? '3200k' : '5600k';
    const weather = scene.weather || (actionText.includes('rain') ? 'heavy_rain' : 'clear');
    const atmosphere = isNight ? 'smoke_haze' : 'clean';

    // 4. Return complete 50+ parameter auto-filled blueprint
    return {
        // Basic Shot
        shot_type: shotType,
        duration: shot.duration || (shotType === 'close_up' ? 4.5 : shotType === 'wide' ? 7.0 : 5.5),
        fps: shot.fps || 24,
        aspect_ratio: shot.aspect_ratio || '16:9',
        resolution: shot.resolution || '4K Cinema',
        start_frame: shot.start_frame || 1,
        end_frame: shot.end_frame || Math.round((shot.duration || 5) * 24),

        // Camera
        camera_body: shot.camera_body || 'ARRI Alexa 35',
        camera_angle: cameraAngle,
        lens: lens,
        aperture: aperture,
        focus_distance: shot.focus_distance || '2.5m',
        depth_of_field: shotType === 'close_up' ? 'shallow' : 'deep',
        focus_point: shotType === 'close_up' ? 'subject_eyes' : 'midground',
        sensor_format: shot.sensor_format || 'Super 35 Cinema',
        camera_orbit_direction: cameraOrbit,
        camera_distance: distance,
        camera_height_angle: heightAngle,

        // Movement
        movement: movement,
        movement_speed: shot.movement_speed || 'Slow Smooth',
        stabilization: shot.stabilization || 'steadicam',

        // Performance
        character: shot.character || scene.characters?.[0]?.name || 'Detective',
        pose: pose,
        emotion: emotion,
        facial_expression: emotion === 'suspicious' ? 'Skeptical furrowed brow' : 'Steely cold focus',
        eye_direction: eyeDirection,
        acting_intensity: shot.acting_intensity || 7,
        action: shot.action || actionText || 'Studies vital evidence in the dimly lit space',

        // Lighting
        lighting_style: lightingStyle,
        key_light: shot.key_light || 'Fresnel 45° Key with honeycomb grid',
        fill_light: shot.fill_light || 'Soft negative fill 8:1 contrast',
        rim_light: shot.rim_light || 'Sharp cool edge separation backlight',
        light_direction: isNight ? 'key_45' : 'frontal_0',
        light_intensity: shot.light_intensity || 80,
        color_temperature: colorTemp,
        hard_soft: isNight ? 'Hard directional shadows' : 'Diffused soft roll-off',
        contrast: isNight ? 'High Contrast 8:1' : 'Medium 4:1',

        // Environment
        location: shot.location || scene.location || 'Office',
        set_type: scene.int_ext || 'INT.',
        weather: weather,
        season: shot.season || 'Autumn',
        time_of_day: scene.time_of_day || (isNight ? 'Night' : 'Day'),
        atmosphere: atmosphere,
        props: shot.props || 'Desk lamp, Manila dossier, Glass tumbler',

        // Look & Visual Style
        genre: shot.genre || 'neo_noir',
        visual_style: shot.visual_style || '35mm Film Grain Cinema',
        color_palette: shot.color_palette || (isNight ? 'teal_orange' : 'amber_shadow'),
        film_grain: shot.film_grain || 'subtle_35mm',
        mood: scene.mood || (isNight ? 'tense' : 'mysterious'),
        realism: 'High photorealism with physical optical lenses',

        // Composition
        composition_rule: shot.composition_rule || 'rule_of_thirds',
        headroom: shot.headroom || 'Tight Cinematic',
        look_room: shot.look_room || 'Look Room Camera Left',
        foreground_depth: 'Soft out-of-focus practical lamp in corner',
        background_depth: 'Deep shadowy office interior with rain on glass',

        // Audio
        dialogue: shot.dialogue || '',
        voice_tone: shot.voice_tone || 'Low gritty whisper',
        music_cue: shot.music_cue || 'Low cello drone and tense upright bass',
        sfx: shot.sfx || 'Rain drumming on glass pane, muffled thunder',
        ambience: isNight ? 'Distant city sirens and radiator hiss' : 'Office murmur',
        lip_sync: shot.lip_sync !== false,

        // AI Package & Routing
        ai_image_model: shot.ai_image_model || 'flux_pro',
        ai_video_model: shot.ai_video_model || 'kling_15',
        seed: shot.seed || Math.floor(Math.random() * 9000000) + 1000000,
        guidance: shot.guidance || 7.5,
        quality_preset: 'Master Cinematic 4K',

        // Continuity QC
        continuity_character: true,
        continuity_hair: true,
        continuity_costume: true,
        continuity_location: true,
        continuity_lighting: true,
        continuity_prop: true,
        screen_direction: shot.screen_direction || 'Left-to-Right',
        eyeline_match: true,
        rule_180_preserved: true
    };
}

/**
 * Compiles a rich, studio-grade AI generation prompt by assembling all 50+ shot fields.
 */
export function compileMasterPrompt(shot: Record<string, any> = {}): string {
    const parts: string[] = [];

    // Camera & Lens spec
    parts.push(`Cinematic movie still shot on ${shot.camera_body || 'ARRI Alexa 35'}`);
    parts.push(`${shot.lens || '50mm'} prime lens at ${shot.aperture || 'f/2.0'}`);
    
    // Framing & Angle
    const shotTypeLabel = shot.shot_type ? shot.shot_type.replace(/_/g, ' ') : 'medium shot';
    const angleLabel = shot.camera_angle ? shot.camera_angle.replace(/_/g, ' ') : 'eye-level';
    parts.push(`${shotTypeLabel}, ${angleLabel}`);

    // Subject, Character & Performance
    if (shot.character) {
        parts.push(`featuring ${shot.character}`);
    }
    if (shot.action) {
        parts.push(`${shot.action}`);
    }
    if (shot.emotion) {
        parts.push(`expression ${shot.emotion}`);
    }
    if (shot.eye_direction) {
        const eyeDesc = shot.eye_direction.replace(/_/g, ' ');
        parts.push(`eyes directed ${eyeDesc}`);
    }

    // Lighting
    if (shot.lighting_style) {
        parts.push(`${shot.lighting_style.replace(/_/g, ' ')} lighting setup`);
    }
    if (shot.color_temperature) {
        parts.push(`${shot.color_temperature} color balance`);
    }

    // Environment & Weather
    if (shot.location) {
        parts.push(`located in ${shot.location}`);
    }
    if (shot.weather && shot.weather !== 'clear') {
        parts.push(`${shot.weather.replace(/_/g, ' ')} atmospheric conditions`);
    }
    if (shot.atmosphere && shot.atmosphere !== 'clean') {
        parts.push(`${shot.atmosphere.replace(/_/g, ' ')} in air`);
    }

    // Visual Palette & Grain
    if (shot.color_palette) {
        parts.push(`${shot.color_palette.replace(/_/g, ' ')} color grade`);
    }
    if (shot.film_grain && shot.film_grain !== 'clean_digital') {
        parts.push(`authentic ${shot.film_grain.replace(/_/g, ' ')}`);
    }

    // Composition
    if (shot.composition_rule) {
        parts.push(`${shot.composition_rule.replace(/_/g, ' ')} framing`);
    }

    // Technical master tags
    parts.push('8k resolution, photorealistic, anamorphic bokeh, master cinematography, 16:9');

    return parts.join(', ');
}

export const MASTER_NEGATIVE_PROMPT = 
    'blurry, distorted face, extra limbs, bad anatomy, deformed eyes, cartoon, low resolution, artifacts, watermarks, oversaturated amateur video, flat lighting, CGI look';
