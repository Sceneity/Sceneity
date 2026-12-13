import React from 'react';
import AiEditTool from '../tools/AiEditTool';
import FillTool from '../tools/FillTool';
import AdjustTool from '../tools/AdjustTool';
import UpscaleTool from '../tools/UpscaleTool';
import RelightTool from '../tools/RelightTool';
import ExpandTool from '../tools/ExpandTool';
import PrecisionTool from '../tools/PrecisionTool';
import ReplaceBgTool from '../tools/ReplaceBgTool';
import FaceEnhanceTool from '../tools/FaceEnhanceTool';
import ColorizeTool from '../tools/ColorizeTool';
import StyleTransferTool from '../tools/StyleTransferTool';
import SubjectMaskTool from '../tools/SubjectMaskTool';
import { useEditorStore } from '../store/editorStore';
import '../tools/ToolsLayout.css';

export default function LeftPanel({
  onEdit,
  onUpscale,
  onRelight,
  onAdjust,
  onAutoAdjust,
  onRemoveBackground,
  onReplaceBackground,
  onColorBackground,
  onBlurBackground,
  onExpand,
  onInpaint,
  onPrecision,
  onFaceEnhance,
  onColorize,
  onStyleTransfer,
  onSegmentSubject,
}: any) {
  const selectedTool = useEditorStore((state) => state.selectedTool);

  if (selectedTool === 'upscale') {
    return <UpscaleTool onApply={onUpscale} />;
  }

  if (selectedTool === 'relight') {
    return <RelightTool onApply={onRelight} />;
  }

  if (selectedTool === 'subject-mask') {
    return (
      <SubjectMaskTool
        onSegment={onSegmentSubject}
        onApplyInpaint={onInpaint}
        onApplyRelight={onRelight}
      />
    );
  }

  if (selectedTool === 'adjust') {
    return <AdjustTool onApply={onAdjust} onAutoAdjust={onAutoAdjust} />;
  }

  if (selectedTool === 'expand') {
    return <ExpandTool onApply={onExpand} />;
  }

  if (selectedTool === 'fill') {
    return <FillTool onApply={onInpaint} />;
  }

  if (selectedTool === 'precision') {
    return <PrecisionTool onApply={onPrecision} />;
  }

  if (selectedTool === 'remove-bg' || selectedTool === 'replace-bg') {
    return (
      <ReplaceBgTool
        onRemoveBg={onRemoveBackground}
        onReplaceBg={onReplaceBackground}
        onColorBg={onColorBackground}
        onBlurBg={onBlurBackground}
      />
    );
  }

  if (selectedTool === 'face-enhance') {
    return <FaceEnhanceTool onApply={onFaceEnhance} />;
  }

  if (selectedTool === 'colorize') {
    return <ColorizeTool onApply={onColorize} />;
  }

  if (selectedTool === 'style') {
    return <StyleTransferTool onApply={onStyleTransfer} />;
  }

  return <AiEditTool onApply={onEdit} />;
}