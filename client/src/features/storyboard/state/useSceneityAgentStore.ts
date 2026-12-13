import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ControlMode = 'auto' | 'director' | 'expert';

export type PipelineStage =
    | 'idle'
    | 'analyzing'
    | 'writing'
    | 'cinematography'
    | 'routing'
    | 'approval_required'
    | 'generating'
    | 'healing'
    | 'completed';

export type ApiProviderKey = 'openai' | 'google' | 'anthropic' | 'fal' | 'elevenlabs' | 'runway' | 'kling';

export type ProjectMemoryCategory =
    | 'storyRules'
    | 'characterRules'
    | 'directorPreferences'
    | 'approvedReferenceIds'
    | 'rejectedReferenceIds';

export interface ExpertSettings {
    seed: number;
    steps: number;
    guidanceScale: number;
    referenceStrength: number;
    motionStrength: number;
    fps: number;
    sampler: string;
    negativePrompt: string;
}

export type ApiKeysMap = Record<ApiProviderKey, string>;

export interface ProjectMemory {
    storyRules: string[];
    characterRules: string[];
    directorPreferences: string[];
    approvedReferenceIds: string[];
    rejectedReferenceIds: string[];
}

export interface AgentActivity {
    id: string;
    status: 'idle' | 'waiting' | 'active' | 'completed' | 'error' | string;
    message: string;
}

export interface PendingApproval {
    title: string;
    taskCount: number;
    estimatedInr: number;
    estimatedCredits: number;
    breakdown?: string;
    onApprove?: () => void;
    onReject?: () => void;
}

export interface HealingEvent {
    id: string;
    timestamp: string;
    shotNumber: string;
    issue: string;
    action: string;
    result: string;
}

export interface SceneityAgentState {
    controlMode: ControlMode;
    setControlMode: (mode: ControlMode) => void;

    selectedImageModel: string;
    setSelectedImageModel: (id: string) => void;

    selectedVideoModel: string;
    setSelectedVideoModel: (id: string) => void;

    selectedAudioModel: string;
    setSelectedAudioModel: (id: string) => void;

    expertSettings: ExpertSettings;
    updateExpertSettings: (updates: Partial<ExpertSettings>) => void;

    byokEnabled: boolean;
    setByokEnabled: (enabled: boolean) => void;
    apiKeys: ApiKeysMap;
    setApiKey: (provider: ApiProviderKey, key: string) => void;

    projectMemory: ProjectMemory;
    addProjectRule: (category: ProjectMemoryCategory, rule: string) => void;
    removeProjectRule: (category: ProjectMemoryCategory, index: number) => void;

    isPipelineRunning: boolean;
    pipelineStage: PipelineStage;
    pendingApproval: PendingApproval | null;
    agentActivities: AgentActivity[];
    updateAgentActivity: (id: string, updates: Partial<AgentActivity>) => void;

    setPendingApproval: (approval: PendingApproval | null) => void;
    clearPendingApproval: () => void;

    healingEvents: HealingEvent[];
    addHealingEvent: (event: HealingEvent) => void;
}

/**
 * Sceneity Agent, Model Router & BYOK State Store
 * Manages active user control mode ('auto' | 'director' | 'expert'),
 * active agent pipeline logs, execution approvals, BYOK provider API keys,
 * project-level memory, and self-healing metrics.
 */
export const useSceneityAgentStore = create<SceneityAgentState>()(
    persist(
        (set) => ({
            // User Control Mode:
            // - 'auto': Sceneity chooses everything (best for 90% of users)
            // - 'director': User controls high-level models, styles, quality, camera
            // - 'expert': Full raw parameter exposure (seed, steps, guidance, LoRAs, sampling)
            controlMode: 'auto',
            setControlMode: (mode) => set({ controlMode: mode }),

            // Router Model Preferences
            selectedImageModel: 'flux-2-pro',
            setSelectedImageModel: (id) => set({ selectedImageModel: id }),

            selectedVideoModel: 'wan-2.1',
            setSelectedVideoModel: (id) => set({ selectedVideoModel: id }),

            selectedAudioModel: 'elevenlabs-multilingual-v2',
            setSelectedAudioModel: (id) => set({ selectedAudioModel: id }),

            // Expert Settings
            expertSettings: {
                seed: -1,
                steps: 30,
                guidanceScale: 7.5,
                referenceStrength: 0.85,
                motionStrength: 65,
                fps: 24,
                sampler: 'Euler A',
                negativePrompt: 'blurry, bad anatomy, deformed limbs, floating eyes, extra fingers'
            },
            updateExpertSettings: (updates) =>
                set((state) => ({ expertSettings: { ...state.expertSettings, ...updates } })),

            // BYOK (Bring Your Own Key) Settings
            byokEnabled: false,
            setByokEnabled: (enabled) => set({ byokEnabled: enabled }),
            apiKeys: {
                openai: '',
                google: '',
                anthropic: '',
                fal: '',
                elevenlabs: '',
                runway: '',
                kling: ''
            },
            setApiKey: (provider, key) =>
                set((state) => ({ apiKeys: { ...state.apiKeys, [provider]: key } })),

            // Agent System Memory (Project-Level Long-Term Context)
            projectMemory: {
                storyRules: [
                    'Noir rain-drenched aesthetic with sodium vapor streetlights',
                    'Detective Alex Morgan wears a dark charcoal trench coat',
                    'Never break the 180-degree rule across dialogue reversals'
                ],
                characterRules: [
                    'Alex Morgan: 32yo, sharp cheekbones, weary posture',
                    'Maya Lin: Mysterious informant, crimson silk scarf'
                ],
                directorPreferences: [
                    'Prefer slow anamorphic dolly pushes over whip pans',
                    'Color palette: deep teal shadow tones with amber highlights'
                ],
                approvedReferenceIds: [],
                rejectedReferenceIds: []
            },
            addProjectRule: (category, rule) =>
                set((state) => ({
                    projectMemory: {
                        ...state.projectMemory,
                        [category]: [...(state.projectMemory[category] || []), rule]
                    }
                })),
            removeProjectRule: (category, index) =>
                set((state) => ({
                    projectMemory: {
                        ...state.projectMemory,
                        [category]: (state.projectMemory[category] || []).filter((_, idx) => idx !== index)
                    }
                })),

            // Live Agent Execution Pipeline State
            isPipelineRunning: false,
            pipelineStage: 'idle', // 'idle' | 'analyzing' | 'writing' | 'cinematography' | 'routing' | 'approval_required' | 'generating' | 'healing' | 'completed'
            pendingApproval: null, // { title, taskCount, estimatedInr, estimatedCredits, onApprove, onReject }
            agentActivities: [
                { id: 'director', status: 'completed', message: 'Analyzed screenplay & pacing beats' },
                { id: 'screenwriter', status: 'completed', message: 'Created 4 scenes with dramatic arc' },
                { id: 'cinematographer', status: 'completed', message: 'Generated 28 shot parameters & lens specs' },
                { id: 'art_director', status: 'completed', message: 'Locked noir rainfall color palette' },
                { id: 'router', status: 'active', message: 'Selected FLUX.2 Pro + Wan 2.1 Video Model' },
                { id: 'video', status: 'waiting', message: 'Waiting for take dispatch' },
                { id: 'continuity', status: 'waiting', message: 'Ready to check screen direction' },
                { id: 'quality', status: 'idle', message: 'Self-healing sentinel on standby' }
            ],
            updateAgentActivity: (id, updates) =>
                set((state) => ({
                    agentActivities: state.agentActivities.map((act) =>
                        act.id === id ? { ...act, ...updates } : act
                    )
                })),

            setPendingApproval: (approval) => set({ pendingApproval: approval }),
            clearPendingApproval: () => set({ pendingApproval: null }),

            // Self-Healing Log History
            healingEvents: [
                {
                    id: 'heal-1',
                    timestamp: 'Just now',
                    shotNumber: 'Shot 04',
                    issue: 'Character face distortion detected (Fidelity: 68%)',
                    action: 'Boosted reference strength to 0.92 & regenerated with FLUX.2 Pro',
                    result: 'PASSED (Fidelity: 96%)'
                }
            ],
            addHealingEvent: (event) =>
                set((state) => ({
                    healingEvents: [event, ...state.healingEvents]
                }))
        }),
        {
            name: 'sceneity_agent_router_store',
            partialize: (state) => ({
                controlMode: state.controlMode,
                selectedImageModel: state.selectedImageModel,
                selectedVideoModel: state.selectedVideoModel,
                selectedAudioModel: state.selectedAudioModel,
                expertSettings: state.expertSettings,
                byokEnabled: state.byokEnabled,
                apiKeys: state.apiKeys,
                projectMemory: state.projectMemory
            })
        }
    )
);
