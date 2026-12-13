import { useState } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import { audioService } from '../../../services/audioService';
import type { AudioItem, UseVoiceGenerationReturn } from '../types';
import { getAudioErrorMessage } from '../utils/audioHelpers';
import { useVoices } from './useVoices';

export function useVoiceGeneration({ addGeneratedItem }: { addGeneratedItem: (result: Partial<AudioItem> & { id: string | number }) => AudioItem }): UseVoiceGenerationReturn {
    const [provider, setProviderState] = useState('openai');
    const [title, setTitle] = useState('');
    const [text, setText] = useState('');
    const [voice, setVoice] = useState('alloy');
    const [stability, setStability] = useState(0.5);
    const [similarity, setSimilarity] = useState(0.75);
    const [model, setModel] = useState('tts-1');
    const [style, setStyle] = useState(0);
    const [speakerBoost, setSpeakerBoost] = useState(true);
    const [outputFormat, setOutputFormat] = useState('mp3_44100_128');
    const [selectorOpen, setSelectorOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const { voices, isLoadingVoices } = useVoices(provider);

    const [mode, setMode] = useState('tts');
    const [sourceFile, setSourceFile] = useState<File | null>(null);
    const [emotion, setEmotion] = useState('Default');

    const selectedVoice = voices.find((item) => item.id === voice) || voices[0] || null;

    const setProvider = (nextProvider: string) => {
        setProviderState(nextProvider);
        setVoice(nextProvider === 'openai' ? 'alloy' : 'rachel');
        setModel(nextProvider === 'openai' ? 'tts-1' : 'eleven_multilingual_v2');
    };

    const applyPreset = (preset: { text: string }) => {
        setText((previous) => previous ? `${previous}\n\n${preset.text}` : preset.text);
    };

    const generateVoice = async () => {
        if (mode === 'tts' && !text.trim()) return;
        if (mode === 'sts' && !sourceFile) return;
        if (loading) return;
        
        setLoading(true);
        try {
            let result;
            if (mode === 'sts') {
                if (!sourceFile) return;
                const formData = new FormData();
                formData.append('file', sourceFile);
                formData.append('voiceId', voice);
                formData.append('title', title.trim() || 'STS Voiceover');
                
                // Assuming audioService.generateSpeechToSpeech uses axios or fetch with FormData
                result = await audioService.generateSpeechToSpeech(formData);
            } else {
                result = await audioService.generateTextToSpeech({
                    text: text.trim(),
                    provider,
                    voice,
                    stability,
                    similarity,
                    modelId: model,
                    voiceStyle: style,
                    speakerBoost,
                    outputFormat,
                    emotion
                });
            }

            if (result.success) {
                addGeneratedItem({
                    ...result,
                    title: title.trim() || result.title || (mode === 'sts' ? 'STS Voiceover' : 'AI Speech Voiceover')
                });
                setTitle('');
                setText('');
                setSourceFile(null);
                toast.success('Voice generated successfully', DEFAULT_TOAST_OPTIONS);
            }
        } catch (error) {
            toast.error(getAudioErrorMessage(error, 'Voice generation failed.'), DEFAULT_TOAST_OPTIONS);
        } finally {
            setLoading(false);
        }
    };

    return {
        mode, setMode,
        sourceFile, setSourceFile,
        emotion, setEmotion,
        provider, setProvider,
        title, setTitle,
        text, setText,
        voice, setVoice,
        stability, setStability,
        similarity, setSimilarity,
        model, setModel,
        style, setStyle,
        speakerBoost, setSpeakerBoost,
        outputFormat, setOutputFormat,
        selectorOpen, setSelectorOpen,
        voices,
        selectedVoice,
        isLoadingVoices,
        loading,
        applyPreset,
        generateVoice
    };
}
