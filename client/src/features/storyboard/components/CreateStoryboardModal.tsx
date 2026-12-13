import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Film, 
    Sparkles, 
    Plus, 
    Loader2, 
    X, 
    Tv, 
    Palette, 
    Check, 
    Clapperboard,
    SlidersHorizontal
} from 'lucide-react';
import { toast } from 'react-toastify';
import storyboardApi from '../api/storyboardApi';
import { CREATIVE_PRESETS } from '../constants/storyboardConstants';
import './CreateStoryboardModal.css';

// ─── Curated Cinematic Concepts ───
export const CINEMATIC_CONCEPTS = [
    {
        id: 'neon-horizon',
        title: 'Neon Horizon',
        projectTitle: 'Neon Horizon — Episode 1',
        aspect: '16:9',
        preset: 'cinematic',
        prompt: 'A renegade detective navigates rain-slicked cyberpunk alleyways to trace a rogue AI anomaly before dawn.'
    },
    {
        id: 'silent-monolith',
        title: 'The Silent Monolith',
        projectTitle: 'The Silent Monolith',
        aspect: '16:9',
        preset: 'cinematic',
        prompt: 'Astronauts approaching an ancient alien monolith orbiting Europa uncover temporal radio signals echoing from deep within.'
    },
    {
        id: 'midnight-harbor',
        title: 'Midnight Harbor',
        projectTitle: 'Midnight Harbor',
        aspect: '16:9',
        preset: 'noir',
        prompt: 'A tense midnight standoff at a fog-shrouded harbor between two former partners holding a classified dossier.'
    },
    {
        id: 'golden-hour-run',
        title: 'Golden Hour Run',
        projectTitle: 'Golden Hour Run',
        aspect: '16:9',
        preset: 'cinematic',
        prompt: 'Two estranged siblings race across sun-drenched coastal dunes to recover their late father\'s vintage biplane.'
    }
];

export const ASPECT_RATIO_OPTIONS = [
    { value: '16:9', label: '16:9 • Standard Widescreen' },
    { value: '2.39:1', label: '2.39:1 • Anamorphic Scope' },
    { value: '4:3', label: '4:3 • Academy Classic' },
    { value: '9:16', label: '9:16 • Vertical Mobile' },
    { value: '1:1', label: '1:1 • Square Frame' }
];

export default function CreateStoryboardModal({ isOpen, onClose, onCreated }: any) {
    const navigate = useNavigate();

    const [title, setTitle] = useState('');
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [stylePreset, setStylePreset] = useState('cinematic'); // 'cinematic' = Cinematic Modern
    const [prompt, setPrompt] = useState('');
    const [selectedConceptId, setSelectedConceptId] = useState<any>(null);
    const [autoGenerateScenes, setAutoGenerateScenes] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Reset fields when opened
    useEffect(() => {
        if (isOpen) {
            setTitle('');
            setAspectRatio('16:9');
            setStylePreset('cinematic');
            setPrompt('');
            setSelectedConceptId(null);
            setAutoGenerateScenes(true);
            setIsSubmitting(false);
        }
    }, [isOpen]);

    // Handle Escape key
    useEffect(() => {
        const handleKeyDown = (e: any) => {
            if (e.key === 'Escape' && isOpen && !isSubmitting) {
                onClose?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isSubmitting, onClose]);

    if (!isOpen) return null;

    const handleSelectConcept = (concept: any) => {
        if (selectedConceptId === concept.id) {
            // Unselect / reset
            setSelectedConceptId(null);
            setTitle('');
            setPrompt('');
            return;
        }

        setSelectedConceptId(concept.id);
        setTitle(concept.projectTitle);
        setAspectRatio(concept.aspect);
        setStylePreset(concept.preset);
        setPrompt(concept.prompt);
    };

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            toast.warn('Please enter a project title');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await storyboardApi.create({
                title: trimmedTitle,
                projectType: 'film',
                aspectRatio: aspectRatio,
                resolution: '1080p',
                fps: 24,
                stylePreset: stylePreset,
                mood: 'cinematic',
                prompt: prompt.trim()
            });

            const created = res.data?.data || res.data;

            // Trigger AI initial breakdown if user opted in and provided a concept
            if (autoGenerateScenes && prompt.trim() && created?.id) {
                toast.info('Directing initial cinematic scenes & shots...');
                try {
                    await storyboardApi.breakdownScript(created.id, {
                        scriptText: prompt.trim(),
                        style: stylePreset
                    });
                } catch (bErr) {
                    console.warn('Initial script breakdown warning:', bErr);
                }
            }

            toast.success('Storyboard created successfully!');
            onClose?.();

            if (onCreated) {
                onCreated(created);
            } else if (created?.id) {
                navigate(`/storyboard/${created.id}`);
            }
        } catch (err: any) {
            console.error('Failed to create storyboard:', err);
            toast.error(err.response?.data?.error || 'Failed to create storyboard');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="create-storyboard-overlay" onClick={isSubmitting ? undefined : onClose}>
            <div 
                className="create-storyboard-modal" 
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-storyboard-title"
            >
                {/* 1. Clean Modal Header */}
                <div className="create-modal-header">
                    <div className="create-modal-header-left">
                        <div className="create-modal-icon-badge">
                            <Clapperboard size={17} />
                        </div>
                        <div className="create-modal-header-text">
                            <h2 id="create-storyboard-title" className="create-modal-title">
                                Create Storyboard
                            </h2>
                            <p className="create-modal-subtitle">
                                Set up format, visual style, and cinematic concept
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="create-modal-close-btn"
                        title="Close (Esc)"
                        aria-label="Close dialog"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* 2. Modal Form */}
                <form onSubmit={handleSubmit} className="create-modal-form">
                    {/* Project Title Field */}
                    <div className="create-form-field">
                        <label htmlFor="sb-project-title" className="create-form-label">
                            <span>Project Title</span>
                            <span className="create-required-mark">*</span>
                        </label>
                        <input
                            id="sb-project-title"
                            type="text"
                            required
                            autoFocus
                            value={title}
                            onChange={(e) => {
                                setTitle(e.target.value);
                                if (selectedConceptId && e.target.value !== CINEMATIC_CONCEPTS.find(c => c.id === selectedConceptId)?.projectTitle) {
                                    setSelectedConceptId(null);
                                }
                            }}
                            placeholder="e.g. Neon Horizon — Episode 1"
                            className="create-form-input"
                            disabled={isSubmitting}
                        />
                    </div>

                    {/* Dual Selector Row: Format / Aspect + Visual Style */}
                    <div className="create-form-row">
                        {/* Format / Aspect */}
                        <div className="create-form-field">
                            <label htmlFor="sb-aspect-ratio" className="create-form-label">
                                <Tv size={12} className="create-field-icon" />
                                <span>Format / Aspect</span>
                            </label>
                            <div className="create-select-wrap">
                                <select
                                    id="sb-aspect-ratio"
                                    value={aspectRatio}
                                    onChange={(e) => setAspectRatio(e.target.value)}
                                    className="create-form-select"
                                    disabled={isSubmitting}
                                >
                                    {ASPECT_RATIO_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Visual Style */}
                        <div className="create-form-field">
                            <label htmlFor="sb-visual-style" className="create-form-label">
                                <Palette size={12} className="create-field-icon" />
                                <span>Visual Style</span>
                            </label>
                            <div className="create-select-wrap">
                                <select
                                    id="sb-visual-style"
                                    value={stylePreset}
                                    onChange={(e) => setStylePreset(e.target.value)}
                                    className="create-form-select"
                                    disabled={isSubmitting}
                                >
                                    {CREATIVE_PRESETS.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Story Logline / Concept (Optional) */}
                    <div className="create-form-field">
                        <div className="create-concept-header-row">
                            <label htmlFor="sb-logline" className="create-form-label create-no-margin">
                                Story Logline / Concept <span className="create-optional-tag">(Optional)</span>
                            </label>
                            <span className="create-concept-prompt-hint">
                                Try a cinematic concept:
                            </span>
                        </div>

                        {/* Quick-Fill Concept Chips */}
                        <div className="create-concept-chips-grid">
                            {CINEMATIC_CONCEPTS.map((concept) => {
                                const isSelected = selectedConceptId === concept.id;
                                return (
                                    <button
                                        key={concept.id}
                                        type="button"
                                        onClick={() => handleSelectConcept(concept)}
                                        className={`create-concept-chip ${isSelected ? 'active' : ''}`}
                                        title={`Load "${concept.title}" preset`}
                                    >
                                        <Sparkles size={11} className="concept-chip-sparkle" />
                                        <span>{concept.title}</span>
                                        {isSelected && <Check size={11} className="concept-chip-check" />}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Concept Textarea */}
                        <textarea
                            id="sb-logline"
                            rows={3}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Brief story premise, tone, or key visual themes..."
                            className="create-form-textarea"
                            disabled={isSubmitting}
                        />

                        {/* Optional AI Auto-direct checkbox */}
                        {prompt.trim().length > 0 && (
                            <label className="create-autogen-checkbox-wrap">
                                <input
                                    type="checkbox"
                                    checked={autoGenerateScenes}
                                    onChange={(e) => setAutoGenerateScenes(e.target.checked)}
                                    className="create-checkbox-input"
                                    disabled={isSubmitting}
                                />
                                <span className="create-autogen-checkbox-label">
                                    Auto-generate initial cinematic scenes & shots from prompt
                                </span>
                            </label>
                        )}
                    </div>

                    {/* 3. Modal Actions Footer */}
                    <div className="create-modal-footer">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="create-btn-cancel"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !title.trim()}
                            className="create-btn-submit"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>Creating Storyboard...</span>
                                </>
                            ) : (
                                <>
                                    <Plus size={14} strokeWidth={2.5} />
                                    <span>Create Storyboard</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
