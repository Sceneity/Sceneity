export const VIEW_MODES = [
    { id: 'grid', label: 'Grid', icon: 'LayoutGrid' },
    { id: 'script', label: 'Script & Story', icon: 'FileText' },
    { id: 'canvas', label: 'Canvas', icon: 'Layers' },
    { id: 'cinema', label: 'Cinema Reel', icon: 'Clapperboard' },
    { id: 'planner', label: 'Scene Planner', icon: 'Compass' },
    { id: 'review', label: 'Review', icon: 'ClipboardCheck' }
];

export const SHOT_STATUSES = [
    { id: 'draft', label: 'Draft', symbol: '○', color: '#94a3b8', bg: '#f1f5f9' },
    { id: 'generating', label: 'Generating', symbol: '◐', color: '#f59e0b', bg: '#fef3c7' },
    { id: 'generated', label: 'Generated', symbol: '✓', color: '#3b82f6', bg: '#eff6ff' },
    { id: 'selected', label: 'Selected', symbol: '★', color: '#8b5cf6', bg: '#f5f3ff' },
    { id: 'approved', label: 'Approved', symbol: '✓', color: '#10b981', bg: '#ecfdf5' },
    { id: 'revision', label: 'Revision', symbol: '↻', color: '#ea580c', bg: '#fff7ed' },
    { id: 'rejected', label: 'Rejected', symbol: '✕', color: '#ef4444', bg: '#fef2f2' }
];

export const PRODUCTION_STATUSES = [
    { id: 'DRAFT', label: 'Draft', color: '#94a3b8' },
    { id: 'SCRIPT_READY', label: 'Script Ready', color: '#8b5cf6' },
    { id: 'SHOT_PLAN_READY', label: 'Shot Plan Ready', color: '#3b82f6' },
    { id: 'STORYBOARD_READY', label: 'Storyboard Ready', color: '#06b6d4' },
    { id: 'GENERATING', label: 'Generating', color: '#f59e0b' },
    { id: 'TAKES_READY', label: 'Takes Ready', color: '#10b981' },
    { id: 'SELECTED', label: 'Takes Selected', color: '#14b8a6' },
    { id: 'CONTINUITY_APPROVED', label: 'Continuity Approved', color: '#059669' },
    { id: 'ANIMATIC_READY', label: 'Animatic Ready', color: '#0d9488' },
    { id: 'EDIT_READY', label: 'Edit Ready', color: '#0891b2' },
    { id: 'FINAL', label: 'Final Master', color: '#106876' }
];

export const SHOT_TYPES_CINEMATIC = [
    { id: 'extreme_wide', label: 'Extreme Wide (EWS)', description: 'Grand landscape establishing geography' },
    { id: 'wide', label: 'Wide Shot (WS)', description: 'Full environment with subject head to toe' },
    { id: 'full', label: 'Full Shot (FS)', description: 'Subject fully visible from head to toe' },
    { id: 'medium_wide', label: 'Medium Wide (Cowboy)', description: 'Knees up, capturing stance and action' },
    { id: 'medium', label: 'Medium Shot (MS)', description: 'Waist up, standard dialogue framing' },
    { id: 'medium_close_up', label: 'Medium Close-Up (MCU)', description: 'Chest/shoulders up, intimate dialogue' },
    { id: 'close_up', label: 'Close-Up (CU)', description: 'Face fills frame, micro-expressions' },
    { id: 'extreme_close_up', label: 'Extreme Close-Up (ECU)', description: 'Intense detail on eyes or key object' },
    { id: 'over_the_shoulder', label: 'Over-the-Shoulder (OTS)', description: 'Framed over subject shoulder' },
    { id: 'two_shot', label: 'Two-Shot', description: 'Two characters framed together' },
    { id: 'pov', label: 'Point of View (POV)', description: 'Subject first-person viewpoint' },
    { id: 'insert', label: 'Insert', description: 'Close-up of significant object or detail' },
    { id: 'cutaway', label: 'Cutaway', description: 'Shot of something outside the scene action' },
    { id: 'establishing', label: 'Establishing', description: 'Opens a scene to show location/context' },
    { id: 'reaction', label: 'Reaction', description: 'Character reacting to off-screen event' },
    { id: 'hero', label: 'Hero Shot', description: 'Dramatic portrayal glorifying the character' },
    { id: 'reveal', label: 'Reveal', description: 'Camera movement reveals hidden element' },
    { id: 'tracking', label: 'Tracking', description: 'Camera follows alongside the subject' },
    { id: 'top', label: 'Top Shot', description: 'Directly overhead bird\'s eye view' }
];

export const CAMERA_MOVEMENTS_CINEMATIC = [
    { id: 'static', label: 'Static (Locked Off)' },
    { id: 'pan_left', label: 'Pan Left' },
    { id: 'pan_right', label: 'Pan Right' },
    { id: 'tilt_up', label: 'Tilt Up' },
    { id: 'tilt_down', label: 'Tilt Down' },
    { id: 'dolly_in', label: 'Dolly / Push-In' },
    { id: 'dolly_out', label: 'Dolly / Pull-Out' },
    { id: 'truck_left', label: 'Truck Left' },
    { id: 'truck_right', label: 'Truck Right' },
    { id: 'tracking', label: 'Tracking Shot' },
    { id: 'crane_up', label: 'Crane Up' },
    { id: 'crane_down', label: 'Crane Down' },
    { id: 'jib', label: 'Jib Arm Movement' },
    { id: 'orbit', label: 'Orbit' },
    { id: 'arc', label: 'Arc Movement' },
    { id: 'handheld', label: 'Handheld (Organic)' },
    { id: 'steadicam', label: 'Steadicam' },
    { id: 'drone', label: 'Drone / Aerial' },
    { id: 'whip_pan', label: 'Whip Pan' },
    { id: 'zoom', label: 'Zoom (Optical)' },
    { id: 'rack_focus', label: 'Rack Focus' }
];

export const ASPECT_RATIOS = [
    { id: '16:9', label: '16:9 Widescreen (YouTube / Film)', width: 1920, height: 1080 },
    { id: '9:16', label: '9:16 Vertical (TikTok / Reels)', width: 1080, height: 1920 },
    { id: '1:1', label: '1:1 Square (Instagram)', width: 1080, height: 1080 },
    { id: '21:9', label: '21:9 Ultrawide Cinema', width: 2560, height: 1080 }
];

export const SHOT_TYPES_BASIC = [
    { id: 'wide', label: 'Wide Shot (WS)' },
    { id: 'medium', label: 'Medium Shot (MS)' },
    { id: 'close_up', label: 'Close-Up (CU)' },
    { id: 'extreme_close_up', label: 'Extreme Close-Up (ECU)' }
];

export const SHOT_TYPES_ALL = [
    { id: 'extreme_wide', label: 'Extreme Wide (EWS)', description: 'Grand landscape establishing geography' },
    { id: 'wide', label: 'Wide Shot (WS)', description: 'Full environment with subject head to toe' },
    { id: 'full', label: 'Full Shot (FS)', description: 'Subject fully visible from head to toe' },
    { id: 'medium_wide', label: 'Medium Wide (Cowboy)', description: 'Knees up, capturing stance and action' },
    { id: 'medium', label: 'Medium Shot (MS)', description: 'Waist up, standard dialogue framing' },
    { id: 'medium_close_up', label: 'Medium Close-Up (MCU)', description: 'Chest/shoulders up, intimate dialogue' },
    { id: 'close_up', label: 'Close-Up (CU)', description: 'Face fills frame, micro-expressions' },
    { id: 'extreme_close_up', label: 'Extreme Close-Up (ECU)', description: 'Intense detail on eyes or key object' },
    { id: 'over_the_shoulder', label: 'Over-the-Shoulder (OTS)', description: 'Framed over subject shoulder' },
    { id: 'two_shot', label: 'Two-Shot', description: 'Two characters framed together' },
    { id: 'pov', label: 'Point of View (POV)', description: 'Subject first-person viewpoint' },
    { id: 'insert', label: 'Insert (Key Detail)', description: 'Close-up of significant object or narrative item' },
    { id: 'cutaway', label: 'Cutaway', description: 'Shot of element outside the main action' },
    { id: 'establishing', label: 'Establishing Shot', description: 'Opens scene to set geography and context' }
];

export const CAMERA_ANGLES_BASIC = [
    { id: 'eye_level', label: 'Eye-Level (Neutral)' },
    { id: 'low_angle', label: 'Low Angle (Heroic)' },
    { id: 'high_angle', label: 'High Angle (Vulnerable)' },
    { id: 'dutch_angle', label: 'Dutch Angle (Tilted / Tension)' }
];

export const CAMERA_MOVEMENTS_BASIC = [
    { id: 'static', label: 'Static (Locked Off)' },
    { id: 'dolly_in', label: 'Dolly In (Push In)' },
    { id: 'dolly_out', label: 'Dolly Out (Pull Back)' },
    { id: 'pan_left', label: 'Pan Left' },
    { id: 'pan_right', label: 'Pan Right' },
    { id: 'tracking', label: 'Tracking Shot' }
];

export const LIGHTING_PRESETS_BASIC = [
    { id: 'natural', label: 'Natural Daylight' },
    { id: 'golden_hour', label: 'Golden Hour (Sunset / Warm)' },
    { id: 'low_key', label: 'Low Key / Chiaroscuro (Moody)' },
    { id: 'neon_noir', label: 'Neon Noir (Cyberpunk Gloom)' },
    { id: 'studio_soft', label: 'Studio Softbox (Clean)' }
];

export const FOCAL_LENGTHS_ADVANCED = [
    { id: '14mm', label: '14mm Ultra-Wide Angle' },
    { id: '18mm', label: '18mm Deep Environment Wide' },
    { id: '24mm', label: '24mm Wide Prime' },
    { id: '35mm', label: '35mm Storyteller Prime' },
    { id: '50mm', label: '50mm Human Eye Standard Prime' },
    { id: '85mm', label: '85mm Portrait Prime (Creamy Bokeh)' },
    { id: '135mm', label: '135mm Telephoto (Compression)' },
    { id: 'macro', label: 'Macro (Extreme Close-Up Insert)' },
    { id: 'anamorphic', label: 'Anamorphic 2x Cinema Lens (Oval Bokeh)' }
];

export const RIG_OPTIONS_ADVANCED = [
    { id: 'tripod', label: 'Tripod (Locked Off)' },
    { id: 'steadicam', label: 'Steadicam Rig' },
    { id: 'handheld', label: 'Handheld (Organic Shakes)' },
    { id: 'dolly_slider', label: 'Dolly Slider Track' },
    { id: 'jib_crane', label: 'Jib / Crane Arm' },
    { id: 'drone', label: 'Drone / Aerial' }
];

export const COMPOSITION_ADVANCED = [
    { id: 'rule_of_thirds', label: 'Rule of Thirds' },
    { id: 'symmetrical', label: 'Symmetrical / Center Frame' },
    { id: 'golden_ratio', label: 'Golden Spiral (Fibonacci)' },
    { id: 'leading_lines', label: 'Leading Lines' },
    { id: 'deep_focus', label: 'Deep Focus (Foreground to Horizon)' },
    { id: 'shallow_dof', label: 'Shallow Depth of Field (Bokeh)' }
];

export const CREATIVE_PRESETS = [
    {
        id: 'cinematic',
        label: 'Cinematic Modern',
        camera: { angle: 'eye_level', movement: 'dolly_in', lens: '35mm', shotType: 'medium' },
        lighting: { setup: 'golden_hour', kelvin: '3200k' },
        composition: 'rule_of_thirds'
    },
    {
        id: 'noir',
        label: 'Film Noir',
        camera: { angle: 'low_angle', movement: 'static', lens: '50mm', shotType: 'close_up' },
        lighting: { setup: 'low_key', kelvin: '5600k' },
        composition: 'deep_focus'
    },
    {
        id: 'commercial',
        label: 'Commercial & High Gloss',
        camera: { angle: 'eye_level', movement: 'tracking', lens: '85mm', shotType: 'medium' },
        lighting: { setup: 'studio_soft', kelvin: '4500k' },
        composition: 'symmetrical'
    },
    {
        id: 'documentary',
        label: 'Documentary / Verité',
        camera: { angle: 'eye_level', movement: 'handheld', lens: '24mm', shotType: 'medium' },
        lighting: { setup: 'natural', kelvin: '5600k' },
        composition: 'leading_lines'
    },
    {
        id: 'music_video',
        label: 'Music Video / Stylized',
        camera: { angle: 'dutch_angle', movement: 'orbit', lens: '18mm', shotType: 'wide' },
        lighting: { setup: 'neon_noir', kelvin: 'neon_cyan_magenta' },
        composition: 'dynamic_diagonal'
    },
    {
        id: 'anime',
        label: 'Anime Cinematic',
        camera: { angle: 'high_angle', movement: 'pan_left', lens: '35mm', shotType: 'medium_close_up' },
        lighting: { setup: 'high_contrast', kelvin: '5600k' },
        composition: 'rule_of_thirds'
    },
    {
        id: 'sci_fi',
        label: 'Sci-Fi Anamorphic',
        camera: { angle: 'eye_level', movement: 'slow_push_in', lens: 'anamorphic', shotType: 'extreme_wide' },
        lighting: { setup: 'rim_light', kelvin: 'cool_6500k' },
        composition: 'golden_ratio'
    }
];

export const PROJECT_STATUSES = [
    { id: 'Draft', label: 'Draft' },
    { id: 'Writing', label: 'Screenplay / Writing' },
    { id: 'Storyboard', label: 'Storyboard Design' },
    { id: 'Review', label: 'In Review' },
    { id: 'Animatic', label: 'Animatic Testing' },
    { id: 'Generation', label: 'AI Generation Queue' },
    { id: 'Final', label: 'Final Master' }
];

export const PROJECT_TYPES = [
    { id: 'film', label: 'Feature Film / Narrative' },
    { id: 'ad', label: 'Commercial / Brand Ad' },
    { id: 'music_video', label: 'Music Video / Stylized' },
    { id: 'short', label: 'Short Film / Pilot' },
    { id: 'youtube', label: 'YouTube / Web Series' },
    { id: 'pitch_deck', label: 'Pitch Deck / Teaser' }
];

export const CINEMA_CAMERAS = [
    { id: 'arri_alexa', label: 'ARRI Alexa 35 (Super 35 / Organic Tone)' },
    { id: 'red_vraptor', label: 'RED V-Raptor 8K (Crisp Hyper-Detail)' },
    { id: 'sony_venice', label: 'Sony Venice 2 (Rich Low-Light Dual ISO)' },
    { id: 'blackmagic_ursa', label: 'Blackmagic URSA 12K (Natural Skin Tones)' },
    { id: 'imax_70mm', label: 'IMAX 15/70mm (Grand Scale Immersion)' },
    { id: 'panavision_35mm', label: 'Panavision 35mm Film (Analog Film Grain)' }
];

export const FOCUS_DEPTH_OPTIONS = [
    { id: 'shallow', label: 'Shallow DOF (Subject isolated, creamy bokeh)' },
    { id: 'deep', label: 'Deep Focus (Foreground to horizon sharp)' },
    { id: 'rack_focus', label: 'Rack Focus (Foreground to background shift)' },
    { id: 'split_diopter', label: 'Split Diopter (Two distinct focal planes)' },
    { id: 'foreground_blur', label: 'Foreground Obscured (Voyeuristic perspective)' }
];

export const WEATHER_PRESETS = [
    { id: 'clear', label: 'Clear Skies' },
    { id: 'heavy_rain', label: 'Heavy Rain / Wet Pavement' },
    { id: 'dense_fog', label: 'Dense Fog / Atmospheric Mist' },
    { id: 'light_snow', label: 'Light Snow / Falling Flakes' },
    { id: 'blizzard', label: 'Blizzard / Storm Haze' },
    { id: 'thunderstorm', label: 'Thunderstorm / Lightning Flashes' },
    { id: 'overcast', label: 'Overcast / Soft Diffused' },
    { id: 'golden_haze', label: 'Golden Haze / Dust Motes' }
];

export const TIME_OF_DAY_PRESETS = [
    { id: 'dawn', label: 'Dawn (First Light)' },
    { id: 'morning', label: 'Morning (Fresh Daylight)' },
    { id: 'midday', label: 'Midday (High Contrast Sun)' },
    { id: 'golden_hour', label: 'Golden Hour (Warm Low Sun)' },
    { id: 'blue_hour', label: 'Blue Hour (Twilight Gloom)' },
    { id: 'dusk', label: 'Dusk (Sunset Afterglow)' },
    { id: 'night', label: 'Night (Deep Shadows)' },
    { id: 'midnight', label: 'Midnight (Stark Moonlight / Practical Neon)' }
];

export const MOOD_PRESETS = [
    { id: 'tense', label: 'Tense Thriller / Suspense' },
    { id: 'romantic', label: 'Romantic / Intimate' },
    { id: 'mysterious', label: 'Mysterious / Noir Enigma' },
    { id: 'epic', label: 'Epic Grandeur / Heroic' },
    { id: 'dreamy', label: 'Dreamy / Ethereal Fantasy' },
    { id: 'cyberpunk', label: 'Cyberpunk Grit / Neon Noir' },
    { id: 'melancholic', label: 'Melancholic / Somber' },
    { id: 'adrenaline', label: 'High Adrenaline / Action' }
];

export const TRANSITION_PRESETS = [
    { id: 'cut', label: 'Hard Cut (Standard)' },
    { id: 'dissolve', label: 'Cross Dissolve (Soft Passage)' },
    { id: 'match_cut', label: 'Match Cut (Graphic Continuity)' },
    { id: 'whip_pan', label: 'Whip Pan Transition' },
    { id: 'morph', label: 'Morph / Seamless Flow' },
    { id: 'fade_black', label: 'Fade to Black' },
    { id: 'light_leak', label: 'Optical Light Leak Flash' }
];

export const CAMERA_ANGLES_FULL = [
    { id: 'eye_level', label: 'Eye-Level (Neutral)' },
    { id: 'low_angle', label: 'Low Angle (Heroic)' },
    { id: 'high_angle', label: 'High Angle (Vulnerable)' },
    { id: 'dutch_angle', label: 'Dutch Angle (Tilted / Tension)' },
    { id: 'birds_eye', label: "Bird's Eye (Directly Above)" },
    { id: 'worms_eye', label: "Worm's Eye (Ground Looking Up)" },
    { id: 'overhead', label: 'Overhead (Elevated Top-Down)' },
    { id: 'ground_level', label: 'Ground Level (Floor Perspective)' }
];

export const FRAMING_RATIOS = [
    { id: '16:9', label: '16:9 Widescreen' },
    { id: '21:9', label: '21:9 Ultrawide Cinema' },
    { id: '2.39:1', label: '2.39:1 Anamorphic Scope' },
    { id: '4:3', label: '4:3 Academy Classic' },
    { id: '9:16', label: '9:16 Vertical' },
    { id: '1:1', label: '1:1 Square' }
];

export const CAMERA_TRAJECTORY_AXES = [
    'cameraX', 'cameraY', 'cameraZ',
    'rotationX', 'rotationY', 'rotationZ',
    'roll', 'pitch', 'yaw',
    'distance', 'focalLength', 'focusDistance',
    'cameraSpeed', 'motionCurve'
];

export const LIGHTING_SETUPS_FULL = [
    { id: 'key_bright', label: 'Key Light - Bright (Main Subject)' },
    { id: 'fill_soft', label: 'Fill Light - Soft (Shadow Reduction)' },
    { id: 'rim', label: 'Rim/Edge Light (Separation)' },
    { id: 'backlight', label: 'Backlight (Silhouette Edge)' },
    { id: 'practical', label: 'Practical Lights (In-Scene Lamps)' },
    { id: 'sun_direct', label: 'Direct Sunlight' },
    { id: 'moonlight', label: 'Moonlight (Cool Blue)' },
    { id: 'neon', label: 'Neon Practicals (Color Accent)' },
    { id: 'candle', label: 'Candlelight (Warm Flicker)' },
    { id: 'hard_light', label: 'Hard Light (Sharp Shadows)' },
    { id: 'soft_light', label: 'Soft Light (Diffused Gentle)' },
    { id: 'high_key', label: 'High-Key (Bright Even)' },
    { id: 'low_key_dramatic', label: 'Low-Key (Dramatic Contrast)' }
];

export const AMBIENCE_PRESETS = [
    'city', 'forest', 'office', 'street', 'ocean', 'night_ambience', 'rain_interior', 'industrial', 'cafe', 'classroom', 'hospital', 'club'
];

export const LENS_APERTURES = [
    'f/1.2', 'f/1.4', 'f/1.8', 'f/2.0', 'f/2.8', 'f/4.0', 'f/5.6', 'f/8.0', 'f/11'
];

export const FOCUS_POINTS = [
    { id: 'subject_eyes', label: 'Subject Eyes (Pinpoint Sharp)' },
    { id: 'foreground', label: 'Foreground Element (Framing)' },
    { id: 'midground', label: 'Midground Action' },
    { id: 'background', label: 'Background Reveal' },
    { id: 'rack_focus', label: 'Rack Focus (Dynamic Pull)' }
];

export const CAMERA_STABILIZATIONS = [
    { id: 'tripod', label: 'Tripod (Locked Off)' },
    { id: 'steadicam', label: 'Steadicam (Fluid Glide)' },
    { id: 'handheld_organic', label: 'Organic Handheld (Subtle Breathing)' },
    { id: 'handheld_shaky', label: 'Kinetic Handheld (Bourne/Action Shake)' },
    { id: 'technocrane', label: 'TechnoCrane / Jib' }
];

export const ACTING_POSES = [
    { id: 'standing', label: 'Standing Alert' },
    { id: 'seated', label: 'Seated at Desk/Table' },
    { id: 'walking', label: 'Walking / Striding' },
    { id: 'leaning', label: 'Leaning Against Wall' },
    { id: 'crouched', label: 'Crouched / Hiding' },
    { id: 'in_motion', label: 'Dynamic Action / Running' },
    { id: 'hero_stance', label: 'Hero Stance' },
    { id: 'turned_away', label: 'Turned Away (Silhouette)' }
];

export const ACTING_EMOTIONS = [
    { id: 'suspicious', label: 'Suspicious / Skeptical' },
    { id: 'intense', label: 'Intense / Focused' },
    { id: 'melancholic', label: 'Melancholic / Somber' },
    { id: 'joyful', label: 'Joyful / Triumphant' },
    { id: 'terrified', label: 'Terrified / Panicked' },
    { id: 'angry', label: 'Angry / Defiant' },
    { id: 'conflicted', label: 'Conflicted / Hesitant' },
    { id: 'resolute', label: 'Resolute / Determined' },
    { id: 'vulnerable', label: 'Vulnerable / Shaken' },
    { id: 'stoic', label: 'Stoic / Emotionless' }
];

export const EYE_DIRECTIONS = [
    { id: 'direct_lens', label: 'Directly into Lens (Breaking 4th Wall)' },
    { id: 'offscreen_left', label: 'Off-Screen Left (Eyeline)' },
    { id: 'offscreen_right', label: 'Off-Screen Right (Eyeline)' },
    { id: 'looking_down', label: 'Looking Down (Contemplative)' },
    { id: 'looking_up', label: 'Looking Up (Awe / Fear)' },
    { id: 'wandering', label: 'Wandering / Scanning' }
];

export const LIGHTING_STYLES_CINEMA = [
    { id: 'low_key', label: 'Low Key Noir (Deep Shadows, High Drama)' },
    { id: 'high_key', label: 'High Key (Even, Bright, Commercial)' },
    { id: 'chiaroscuro', label: 'Chiaroscuro (Extreme Light/Dark Contrast)' },
    { id: 'cyberpunk_neon', label: 'Cyberpunk Neon (Cyan / Magenta Practicals)' },
    { id: 'natural_ambient', label: 'Natural Daylight (Diffused Window Light)' },
    { id: 'golden_hour', label: 'Golden Hour (Warm 3200K Low Sun Flare)' },
    { id: 'moonlight_noir', label: 'Moody Moonlight (Cool Blue & Hard Rim)' },
    { id: 'silhouette', label: 'Silhouette Backlit (Dramatic Edge)' }
];

export const LIGHT_DIRECTIONS = [
    { id: 'frontal_0', label: 'Frontal (0° Beauty/Flat)' },
    { id: 'key_45', label: 'Key Light (45° Dimensional)' },
    { id: 'profile_90', label: 'Profile (90° Split Light)' },
    { id: 'kicker_135', label: 'Kicker / Rim (135° Edge)' },
    { id: 'backlit_180', label: 'Full Backlit (180° Silhouette)' },
    { id: 'top_down', label: 'Top-Down (Interrogation / Dramatic)' },
    { id: 'underlit', label: 'Underlit (Horror / Eerie)' }
];

export const COLOR_TEMPERATURES = [
    { id: '2800k', label: '2800K Warm Tungsten (Incandescent)' },
    { id: '3200k', label: '3200K Studio Warm (Halogen / Golden)' },
    { id: '4500k', label: '4500K Fluorescent Neutral' },
    { id: '5600k', label: '5600K Clean Daylight (Sunlight)' },
    { id: '6500k', label: '6500K Overcast Sky (Cool Blue)' },
    { id: 'neon_cyan_magenta', label: 'Neon Dual-Tone (Cyan & Magenta)' }
];

export const ATMOSPHERE_PRESETS = [
    { id: 'clean', label: 'Clean Air (Sharp Horizon)' },
    { id: 'smoke_haze', label: 'Smoke / Volumetric Haze' },
    { id: 'steam', label: 'Street Steam / Manhole Vapor' },
    { id: 'dense_fog', label: 'Dense Fog / Mist' },
    { id: 'dust_motes', label: 'Floating Dust Motes (Sunbeam)' },
    { id: 'rain_droplets', label: 'Rain Droplets / Wet Lens Reflex' },
    { id: 'neon_reflections', label: 'Wet Asphalt Neon Reflections' }
];

export const GENRE_STYLES = [
    { id: 'neo_noir', label: 'Neo-Noir / Detective Mystery' },
    { id: 'cyberpunk', label: 'Cyberpunk / Dystopian Sci-Fi' },
    { id: 'psychological_thriller', label: 'Psychological Thriller' },
    { id: 'sci_fi_epic', label: 'Hard Sci-Fi / Interstellar Epic' },
    { id: 'period_drama', label: 'Period Drama / 1940s Historical' },
    { id: 'action_heist', label: 'Kinetic Action / Heist Thriller' },
    { id: 'arthouse', label: 'Arthouse Minimalist Cinema' }
];

export const COLOR_PALETTES = [
    { id: 'teal_orange', label: 'Teal & Orange (Blockbuster Grade)' },
    { id: 'bleach_bypass', label: 'Bleach Bypass (Desaturated Grit)' },
    { id: 'monochrome_cyan', label: 'Monochromatic Cold Cyan' },
    { id: 'amber_shadow', label: 'Warm Amber & Deep Shadow' },
    { id: 'technicolor', label: 'Technicolor 3-Strip (Rich Primaries)' },
    { id: 'vintage_kodachrome', label: 'Vintage Kodachrome 64 Warmth' }
];

export const FILM_GRAIN_OPTIONS = [
    { id: 'clean_digital', label: 'None (Clean 8K Digital Sensor)' },
    { id: 'subtle_35mm', label: 'Subtle 35mm Kodak 5219 Grain' },
    { id: 'heavy_16mm', label: 'Gritty 16mm Vision3 Film Grain' },
    { id: 'pristine_70mm', label: 'Pristine 70mm IMAX Organic Texture' }
];

export const COMPOSITION_RULES = [
    { id: 'rule_of_thirds', label: 'Rule of Thirds' },
    { id: 'center_symmetrical', label: 'Center Symmetrical (Kubrick/Anderson)' },
    { id: 'leading_lines', label: 'Leading Lines to Horizon' },
    { id: 'golden_ratio', label: 'Golden Spiral (Fibonacci)' },
    { id: 'negative_space', label: 'Vast Negative Space (Isolation)' },
    { id: 'frame_in_frame', label: 'Frame within a Frame (Door/Window)' }
];

export const AI_IMAGE_MODELS = [
    { id: 'flux_pro', label: 'Flux 1.1 Pro (Cinematic Realism)' },
    { id: 'midjourney_v6', label: 'Midjourney v6.1 (Photographic Lighting)' },
    { id: 'sdxl_cinema', label: 'SDXL Cinema Realism' },
    { id: 'imagen_3', label: 'Imagen 3 Pro (Google)' }
];

export const AI_VIDEO_MODELS = [
    { id: 'kling_15', label: 'Kling 1.5 HD (Physics & Motion)' },
    { id: 'runway_gen3', label: 'Runway Gen-3 Alpha (Camera Control)' },
    { id: 'luma_dream', label: 'Luma Dream Machine 1.5' },
    { id: 'sora_alpha', label: 'OpenAI Sora (Cinematic Fidelity)' }
];

