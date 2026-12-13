import { useState } from 'react';
import { X, Film, Sparkles, Loader2, Play, Check, Clock, Video, Clapperboard, Trash2, Plus } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateScriptToVideoApi } from '../services/editorApi';
import './ScriptToVideoPanel.css';

const STYLE_PRESETS = [
    { id: 'Cinematic', label: 'Cinematic Movie', desc: '35mm anamorphic, dramatic volumetric lighting' },
    { id: 'Anime', label: 'Anime / Makoto Shinkai', desc: 'Vibrant hand-drawn aesthetic, luminous skies' },
    { id: 'Cyberpunk', label: 'Cyberpunk 2077', desc: 'Neon reflections, rainy futuristic metropolis' },
    { id: '3D Render', label: '3D Unreal Engine 5', desc: 'Hyper-detailed raytracing, photorealistic CGI' },
    { id: 'Documentary', label: 'National Geographic', desc: 'Grounded realism, authentic nature & wildlife' },
];

export default function ScriptToVideoPanel({ onClose }: any) {
    const showToast = useVideoEditorStore((state) => state.showToast);
    const addClip = useVideoEditorStore((state) => state.addClip);
    const projectId = useVideoEditorStore((state) => state.project?.id);

    const [script, setScript] = useState(
        'The deep ocean holds secrets undiscovered for millennia. In the darkest abyss, bioluminescent creatures illuminate the seafloor like living galaxies. Scientists have just discovered a massive underwater portal.'
    );
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [stylePreset, setStylePreset] = useState('Cinematic');
    const [isParsing, setIsParsing] = useState(false);
    const [scenes, setScenes] = useState<any[]>([]);
    const [error, setError] = useState('');

    const handleParseScript = async () => {
        if (!script.trim()) {
            setError('Please enter a script or storyline.');
            return;
        }

        setIsParsing(true);
        setError('');

        try {
            const res = await generateScriptToVideoApi({
                script: script.trim(),
                aspectRatio,
                stylePreset,
                projectId
            });

            if (res?.success && Array.isArray(res.scenes)) {
                setScenes(res.scenes);
                showToast(`Script parsed into ${res.scenes.length} scenes!`);
            } else {
                throw new Error('Failed to parse script.');
            }
        } catch (err: any) {
            setError(err.message || 'Script parsing failed.');
        } finally {
            setIsParsing(false);
        }
    };

    const handleUpdateScene = (index: any, key: any, value: any) => {
        setScenes(prev => {
            const copy = [...prev];
            copy[index] = { ...copy[index], [key]: value };
            return copy;
        });
    };

    const handleDeleteScene = (index: any) => {
        setScenes(prev => prev.filter((_, i) => i !== index));
    };

    const handleAddScene = () => {
        setScenes(prev => [
            ...prev,
            {
                sceneNumber: prev.length + 1,
                prompt: `${stylePreset} visual scene description...`,
                narration: 'New narration sentence...',
                duration: 5,
                cameraMotion: 'pan-right'
            }
        ]);
    };

    const handleBuildStoryboard = () => {
        if (scenes.length === 0) return;

        let accumulatedTime = 0;

        scenes.forEach((scene, index) => {
            const duration = Number(scene.duration) || 5;

            // Video / Visual scene clip
            const videoClip = {
                id: createId(),
                mediaId: null,
                kind: 'video',
                trackId: 'video',
                name: `Scene ${index + 1}: ${scene.prompt.slice(0, 24)}...`,
                prompt: scene.prompt,
                cameraMotion: scene.cameraMotion || 'zoom-in',
                start: accumulatedTime,
                duration,
                x: 0,
                y: 0,
                width: aspectRatio === '9:16' ? 720 : 1280,
                height: aspectRatio === '9:16' ? 1280 : 720,
                opacity: 1,
                volume: 1,
                thumbnails: [],
                animations: { entry: null, exit: null, emphasis: null, continuous: null, text: null, duration: 1 }
            };

            // Voiceover / narration text clip
            if (scene.narration) {
                const textClip = {
                    id: createId(),
                    mediaId: null,
                    kind: 'text',
                    trackId: 'text',
                    name: `Narration S${index + 1}`,
                    text: scene.narration,
                    start: accumulatedTime,
                    duration,
                    x: 0,
                    y: 220,
                    width: 700,
                    height: 80,
                    opacity: 1,
                    color: '#FACC15',
                    fontSize: 28,
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: '800',
                    strokeColor: '#000000',
                    strokeWidth: 3,
                    backgroundColor: 'transparent',
                    animation: 'bounce',
                    isCaption: true
                };
                addClip(textClip);
            }

            addClip(videoClip);
            accumulatedTime += duration;
        });

        showToast(`Built full storyboard (${scenes.length} scenes) on timeline!`);
        if (onClose) onClose();
    };

    const totalCalculatedDuration = scenes.reduce((acc, s) => acc + (Number(s.duration) || 5), 0);

    return (
        <aside className="ve-generate-panel script-video-panel">
            <div className="ve-panel-header">
                <div>
                    <h2>Script-to-Video Storyboard</h2>
                </div>
                {onClose && (
                    <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
                        <X size={18} />
                    </button>
                )}
            </div>

            <div className="ve-generate-form s2v-form">
                {scenes.length === 0 ? (
                    <>
                        <div className="ve-setting-group">
                            <label htmlFor="s2v-script">Input Script or Storyline</label>
                            <textarea
                                id="s2v-script"
                                value={script}
                                onChange={(e) => setScript(e.target.value)}
                                placeholder="Paste your script, article, or topic outline here…"
                                className="ve-textarea"
                                rows={5}
                            />
                        </div>

                        <div className="s2v-row">
                            <div className="ve-setting-group s2v-format-group">
                                <label>Aspect Ratio</label>
                                <div className="s2v-ratio-picker">
                                    <button
                                        type="button"
                                        className={`s2v-ratio-btn ${aspectRatio === '16:9' ? 'active' : ''}`}
                                        onClick={() => setAspectRatio('16:9')}
                                    >
                                        <span>16:9</span>
                                        <small>YouTube</small>
                                    </button>
                                    <button
                                        type="button"
                                        className={`s2v-ratio-btn ${aspectRatio === '9:16' ? 'active' : ''}`}
                                        onClick={() => setAspectRatio('9:16')}
                                    >
                                        <span>9:16</span>
                                        <small>Shorts/Reels</small>
                                    </button>
                                </div>
                            </div>

                            <div className="ve-setting-group s2v-style-group">
                                <label htmlFor="s2v-style">Visual Style</label>
                                <select
                                    id="s2v-style"
                                    className="ve-ai-director-select"
                                    value={stylePreset}
                                    onChange={(e) => setStylePreset(e.target.value)}
                                >
                                    {STYLE_PRESETS.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {error && <div className="ve-generate-error">{error}</div>}

                        <button
                            className="ve-generate-action"
                            type="button"
                            onClick={handleParseScript}
                            disabled={isParsing}
                        >
                            {isParsing ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
                            {isParsing ? 'Directing & Breaking Scenes...' : '✨ Breakdown into Storyboard (15 credits)'}
                        </button>
                    </>
                ) : (
                    <div className="s2v-scenes-container">
                        <div className="s2v-scenes-header">
                            <div>
                                <span className="s2v-scenes-count">{scenes.length} Scenes</span>
                                <span className="s2v-scenes-time">• {totalCalculatedDuration}s total</span>
                            </div>
                            <button
                                type="button"
                                className="s2v-add-scene-btn"
                                onClick={handleAddScene}
                            >
                                <Plus size={12} /> Add Scene
                            </button>
                        </div>

                        <div className="s2v-scenes-list">
                            {scenes.map((scene, i) => (
                                <div key={i} className="s2v-scene-card">
                                    <div className="s2v-scene-top">
                                        <span className="s2v-scene-num">Scene {i + 1}</span>
                                        <div className="s2v-scene-actions">
                                            <span className="s2v-scene-dur">
                                                <Clock size={11} /> {scene.duration}s
                                            </span>
                                            <button
                                                type="button"
                                                className="s2v-scene-del"
                                                onClick={() => handleDeleteScene(i)}
                                                title="Delete Scene"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="s2v-scene-field">
                                        <label>Visual Prompt:</label>
                                        <textarea
                                            className="ve-textarea s2v-scene-input"
                                            value={scene.prompt}
                                            rows={2}
                                            onChange={(e) => handleUpdateScene(i, 'prompt', e.target.value)}
                                        />
                                    </div>

                                    <div className="s2v-scene-field">
                                        <label>Narration:</label>
                                        <input
                                            type="text"
                                            className="s2v-scene-input-single"
                                            value={scene.narration || ''}
                                            onChange={(e) => handleUpdateScene(i, 'narration', e.target.value)}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="s2v-actions-footer">
                            <button
                                type="button"
                                className="s2v-reset-btn"
                                onClick={() => setScenes([])}
                            >
                                Back to Script
                            </button>
                            <button
                                className="ve-generate-action s2v-apply-timeline-btn"
                                type="button"
                                onClick={handleBuildStoryboard}
                            >
                                <Check size={16} />
                                <span>Build Storyboard on Timeline</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
