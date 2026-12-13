import React from 'react';
import { FiSend } from 'react-icons/fi';
import { X, Wand2 } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './PromptTool.css';
import GeneratorIcon from '../../../../assets/icons/GeneratorIcon';

export default function AiEditTool({ onApply }: any) {
  const instruction = useEditorStore((state) => state.instruction);
  const loading = useEditorStore((state) => state.loading);
  const setInstruction = useEditorStore((state) => state.setInstruction);

  return (


      <section className="prompt-tool" aria-label="Prompt edit tool">
        <textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (instruction.trim() && !loading) {
                onApply();
              }
            }
          }}
          placeholder="Describe the edit you want..."
          rows={2}
          disabled={loading}
        />
          <div className="prompt-tool-footer">
          <button
            type="button"
            className="prompt-submit-btn"
            disabled={!instruction.trim() || loading}
            onClick={onApply}
            aria-label="Apply edit"
          >
            <GeneratorIcon size={18} />
          </button>
        </div>
      </section>
  );
}
