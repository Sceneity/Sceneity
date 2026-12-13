import React, { useState } from 'react';
import { 
    Image as ImageIcon, Play, Pause, ChevronDown, Download, 
    Loader2, Volume2, Mic, Sliders 
} from 'lucide-react';
import MenuIcon from '../../../../assets/icons/Menu';
import { useFlowStore } from '../../state/useFlowStore';
import flowService from '../../services/flowService';
import { toast } from 'react-toastify';

// Mention-enabled prompt container that displays highlighted @Image pills matching reference design
function PromptInputWithMentions({ value, onChange, placeholder, isRunning, onRun, rows = 3 }: any) {
    const [isFocused, setIsFocused] = useState(false);
    const textareaRef = React.useRef<any>(null);

    const renderFormatted = (text: any) => {
        if (!text) return <span className="text-slate-400 italic">{placeholder}</span>;
        const parts = text.split(/(@Image \d+)/g);
        return parts.map((part: any, i: any) => {
            if (part.match(/@Image \d+/)) {
                return (
                    <span key={i} className="flow-mention-badge">
                        {part}
                    </span>
                );
            }
            return part;
        });
    };

    return (
        <div 
            className="flow-prompt-container"
            onClick={() => {
                if (!isFocused) {
                    setIsFocused(true);
                    setTimeout(() => textareaRef.current?.focus(), 20);
                }
            }}
        >
            <div className="flow-prompt-input-wrapper">
                {isFocused ? (
                    <textarea
                        ref={textareaRef}
                        rows={rows}
                        className="flow-prompt-input"
                        value={value || ''}
                        placeholder={placeholder}
                        onChange={(e) => onChange(e.target.value)}
                        onBlur={() => setIsFocused(false)}
                        autoFocus
                    />
                ) : (
                    <div className="flow-prompt-formatted-view">
                        {renderFormatted(value)}
                    </div>
                )}
            </div>

            <button
                type="button"
                className="flow-run-btn-black"
                onClick={onRun}
                disabled={isRunning}
                title="Execute Node"
            >
                {isRunning ? <Loader2 size={11} className="animate-spin" /> : <span>Run</span>}
                <ChevronDown size={10} className="ml-0.5" />
            </button>
        </div>
    );
}

export default function AINode({ node, config, state, onConfigChange }: any) {
    const { updateNodeState } = useFlowStore();
    const [isRunning, setIsRunning] = useState(false);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);

    const isTextGen = node.type === 'text.generate' || node.type === 'llm_generate';
    const isImageGen = node.type === 'image.generate' || node.type === 'text_to_image';
    const isVideoGen = node.type === 'video.generate' || node.type === 'image_to_video';
    const isAudioGen = node.type === 'audio.generate' || node.type === 'audio_tts';

    const outputs = state.outputs || {};
    const imgPreview = outputs.image || config.imageUrl;
    const vidPreview = outputs.video || config.videoUrl;
    const references = config.references || []; // array of '1', '2', etc.

    const handleRunSingle = async (e: any) => {
        e?.stopPropagation();
        setIsRunning(true);
        updateNodeState(node.id, { status: 'RUNNING', progress: 30 });
        try {
            const res = await flowService.runSingleNode({
                node,
                resolvedInputs: node.inputs || {},
                variables: {}
            });
            if (res.data?.success) {
                updateNodeState(node.id, {
                    status: 'COMPLETED',
                    progress: 100,
                    outputs: res.data.outputs,
                    isCached: res.data.isCached
                });
                toast.success(`Node executed (${res.data.creditsUsed || 0} credits)`);
            }
        } catch (err: any) {
            updateNodeState(node.id, { status: 'FAILED', error: err.response?.data?.error || err.message });
            toast.error(err.response?.data?.error || 'Execution failed');
        } finally {
            setIsRunning(false);
        }
    };

    return (
        <div className="flow-node-content-body">
            {/* ─── 1. Image Generation Card ─── */}
            {isImageGen && (
                <>
                    {/* Media Preview Frame with Overlaid Reference Badges */}
                    {imgPreview && (
                        <div className="flow-node-preview-box relative group overflow-hidden rounded-lg border border-slate-200">
                            <img 
                                src={imgPreview} 
                                alt="Generated or reference output" 
                                className="w-full h-36 object-cover"
                            />
                            {references.length > 0 && (
                                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 z-10">
                                    {references.map((refNum: any, idx: any) => (
                                        <div key={idx} className="flow-img-ref-badge">
                                            <ImageIcon size={9} />
                                            <span>{refNum}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Prompt Box with Mentions & Run Button */}
                    <PromptInputWithMentions
                        value={config.prompt}
                        onChange={(val: any) => onConfigChange('prompt', val)}
                        placeholder="Enter prompt for image generation..."
                        isRunning={isRunning}
                        onRun={handleRunSingle}
                        rows={3}
                    />
                </>
            )}

            {/* ─── 2. Video Generation Card ─── */}
            {isVideoGen && (
                <>
                    {/* Video Player or Poster Preview Frame */}
                    {(vidPreview || imgPreview) && (
                        <div className="flow-node-preview-box relative group overflow-hidden rounded-lg border border-slate-200">
                            {vidPreview ? (
                                <video 
                                    src={vidPreview} 
                                    controls 
                                    className="w-full h-36 object-cover"
                                />
                            ) : (
                                <>
                                    <img 
                                        src={imgPreview} 
                                        alt="Video Input Frame" 
                                        className="w-full h-36 object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none">
                                        <div className="w-8 h-8 rounded-full bg-white/90 text-slate-800 flex items-center justify-center shadow">
                                            <Play size={14} className="ml-0.5" />
                                        </div>
                                    </div>
                                </>
                            )}

                            {references.length > 0 && (
                                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 z-10">
                                    {references.map((refNum: any, idx: any) => (
                                        <div key={idx} className="flow-img-ref-badge">
                                            <ImageIcon size={9} />
                                            <span>{refNum}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Motion Prompt Box with Run Button */}
                    <PromptInputWithMentions
                        value={config.prompt}
                        onChange={(val: any) => onConfigChange('prompt', val)}
                        placeholder="Describe cinematic camera push-in, motion, lighting..."
                        isRunning={isRunning}
                        onRun={handleRunSingle}
                        rows={3}
                    />
                </>
            )}

            {/* ─── 3. Text to Speech Card (Reference Waveform Player Style) ─── */}
            {isAudioGen && (
                <div className="flow-field-group">
                    {/* Top Audio Waveform Bar */}
                    <div className="flow-audio-player-panel">
                        <div className="flow-audio-player-left">
                            <button
                                type="button"
                                className="flow-audio-play-btn"
                                onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                            >
                                {isPlayingAudio ? <Pause size={10} /> : <Play size={10} className="ml-0.5" />}
                            </button>
                            <span className="flow-audio-timecode">0:05</span>
                            
                            {/* Visual Waveform Bars */}
                            <div className="flow-audio-waveform-container">
                                {[40, 60, 25, 80, 95, 45, 70, 30, 85, 100, 50, 75, 40, 65, 90, 35, 55, 20].map((h, idx) => (
                                    <div
                                        key={idx}
                                        className={`flow-audio-waveform-bar flow-waveform-h-${h}`}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="flow-audio-actions">
                            <button type="button" className="flow-audio-icon-btn" title="Download Audio">
                                <Download size={14} />
                            </button>
                            <button type="button" className="flow-audio-icon-btn" title="Options">
                                <MenuIcon size={14} />
                            </button>
                        </div>
                    </div>

                    {/* Narrator Voice Selector Box */}
                    <div className="flow-audio-voice-row">
                        <div className="flow-node-title-group">
                            <div className="flow-audio-voice-indicator" />
                            <span className="flow-audio-voice-title">
                                {config.voice || 'Alice - Clear, Engaging Educator'}
                            </span>
                        </div>
                        <Sliders size={12} className="text-slate-400" />
                    </div>

                    {/* Script Prompt Box with Run Button */}
                    <PromptInputWithMentions
                        value={config.text || config.prompt}
                        onChange={(val: any) => {
                            onConfigChange('text', val);
                            onConfigChange('prompt', val);
                        }}
                        placeholder="Enter voiceover script text..."
                        isRunning={isRunning}
                        onRun={handleRunSingle}
                        rows={3}
                    />
                </div>
            )}

            {/* ─── 4. LLM / Text Generation Card ─── */}
            {isTextGen && (
                <PromptInputWithMentions
                    value={config.prompt}
                    onChange={(val: any) => onConfigChange('prompt', val)}
                    placeholder="Enter instruction or prompt for LLM..."
                    isRunning={isRunning}
                    onRun={handleRunSingle}
                    rows={3}
                />
            )}
        </div>
    );
}


