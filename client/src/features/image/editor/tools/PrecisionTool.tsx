import React from 'react';
import { Shuffle } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { fetchSurprisePrompt } from '../services/imageEditorService';
import GeneratorIcon from '../../../../assets/icons/GeneratorIcon';
import './ToolsLayout.css';
import './PrecisionTool.css';

const PROMPT_PLACEHOLDER = "Describe what you want to create or edit, like 'winter snow', 'oil painting', or 'studio lighting'";

const PROMPT_PRESETS = [
  { label: 'Golden hour', prompt: 'golden hour' },
  { label: 'Dramatic shadow', prompt: 'dramatic shadow' },
  { label: 'Neon glow', prompt: 'neon glow' },
  { label: 'Studio lighting', prompt: 'studio lighting' },
  { label: 'Winter snow', prompt: 'winter snow' },
  { label: 'Oil painting', prompt: 'oil painting' },
];

const SURPRISE_ADJECTIVES = [
  'golden', 'neon', 'vintage', 'dramatic', 'winter', 'warm', 'cinematic', 'dark', 'studio', 'soft',
  'moody', 'retro', 'glowing', 'pastel', 'monochrome', 'ethereal', 'vibrant', 'crystal', 'cyberpunk', 'mystic',
  'bold', 'silky', 'autumn', 'cosmic', 'crimson', 'emerald', 'sapphire', 'velvet', 'misty', 'radiant'
];

const SURPRISE_NOUNS = [
  'hour', 'cyberpunk', 'film', 'shadow', 'snow', 'sunset', 'bloom', 'fantasy', 'lighting', 'bokeh',
  'fog', 'synthwave', 'aurora', 'dream', 'noir', 'mist', 'colors', 'detail', 'rain', 'glow',
  'sketch', 'watercolor', 'breeze', 'horizon', 'skyline', 'portrait', 'texture', 'contrast', 'aura', 'sparkle'
];

const SURPRISE_MODIFIERS = [
  'style', 'effect', 'tone', 'light', 'vibe', 'mood', 'look', 'art', 'filter', 'finish'
];

function generateDynamicClientPrompt() {
  const adj = SURPRISE_ADJECTIVES[Math.floor(Math.random() * SURPRISE_ADJECTIVES.length)];
  const noun = SURPRISE_NOUNS[Math.floor(Math.random() * SURPRISE_NOUNS.length)];
  const includeMod = Math.random() < 0.35;
  const mod = includeMod ? SURPRISE_MODIFIERS[Math.floor(Math.random() * SURPRISE_MODIFIERS.length)] : null;
  return [adj, noun, mod].filter(Boolean).join(' ');
}

function appendPrompt(currentPrompt: any, nextPrompt: any) {
  const current = currentPrompt.trim();
  const next = nextPrompt.trim();
  if (!current) return next;
  return `${current}, ${next}`;
}

export default function PrecisionTool({ onApply }: any) {
  const precisionPrompt = useEditorStore((state) => state.precisionPrompt);
  const setPrecisionPrompt = useEditorStore((state) => state.setPrecisionPrompt);
  const loading = useEditorStore((state) => state.loading);

  const hasPrompt = Boolean(precisionPrompt.trim());

  const applyPreset = (presetPrompt: any) => {
    setPrecisionPrompt(appendPrompt(precisionPrompt, presetPrompt));
  };

  const surpriseMe = async () => {
    const localRandom = generateDynamicClientPrompt();
    setPrecisionPrompt(localRandom);
    try {
      const serverPrompt = await fetchSurprisePrompt();
      if (serverPrompt) {
        setPrecisionPrompt(serverPrompt);
      }
    } catch {
      // Keep client-generated dynamic prompt
    }
  };

  const submitPrecisionEdit = () => {
    if (!hasPrompt || loading) return;
    onApply();
  };

  return (
    <div className="precision-tool-wrapper">
      <div className="precision-chip-row" aria-label="Precision prompt presets">
        <button type="button" className="precision-chip surprise" onClick={surpriseMe} disabled={loading}>
          <Shuffle size={16} />
          <span>Surprise me</span>
        </button>

        <div className="precision-chip-scroll">
          {PROMPT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="precision-chip"
              onClick={() => applyPreset(preset.prompt)}
              disabled={loading}
            >
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="prompt-tool" aria-label="Precision edit tool">
        <textarea
          value={precisionPrompt}
          onChange={(event) => setPrecisionPrompt(event.target.value)}
          placeholder={PROMPT_PLACEHOLDER}
          rows={2}
          disabled={loading}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (hasPrompt && !loading) {
                submitPrecisionEdit();
              }
            }
          }}
        />
        <div className="prompt-tool-footer">
          <button
            type="button"
            className="prompt-submit-btn"
            disabled={!hasPrompt || loading}
            onClick={submitPrecisionEdit}
            title="Apply Precision Edit"
            aria-label="Apply Precision Edit"
          >
            <GeneratorIcon size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}


