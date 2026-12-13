import React, { useState, useEffect } from 'react';
import { X, Download, FileImage, Sparkles, Sliders } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ExportModal.css';

export default function ExportModal({ isOpen, onClose, imageSrc, imageTitle }: any) {
  const [format, setFormat] = useState('png'); // 'png' | 'jpeg' | 'webp'
  const [scale, setScale] = useState(1); // 1, 2, 4
  const [quality, setQuality] = useState(92);
  const [filename, setFilename] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [origDimensions, setOrigDimensions] = useState({ width: 1024, height: 1024 });

  useEffect(() => {
    if (imageTitle) {
      setFilename(imageTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 32) || 'sceneity-image');
    } else {
      setFilename('sceneity-export');
    }
  }, [imageTitle]);

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setOrigDimensions({ width: img.naturalWidth || 1024, height: img.naturalHeight || 1024 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  if (!isOpen) return null;

  const targetWidth = Math.round(origDimensions.width * scale);
  const targetHeight = Math.round(origDimensions.height * scale);

  const handleDownload = async () => {
    if (!imageSrc || isExporting) return;
    setIsExporting(true);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = imageSrc;
      });

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Could not get canvas 2d context');

      // For JPEG format, fill white background to avoid transparent black artifact
      if (format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const mimeType = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
      const q = format === 'png' ? 1 : quality / 100;

      canvas.toBlob((blob) => {
        if (!blob) {
          setIsExporting(false);
          return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const ext = format === 'jpeg' ? 'jpg' : format;
        a.download = `${filename || 'sceneity-image'}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setIsExporting(false);
        onClose();
      }, mimeType, q);
    } catch (err) {
      console.error('Export failed:', err);
      setIsExporting(false);
    }
  };

  return (
    <div className="export-modal-backdrop" onClick={onClose}>
      <div className="export-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="export-modal-header">
          <div className="export-modal-title">
            <Download size={18} color="#0284c7" />
            <span>Export & Download</span>
          </div>
          <button type="button" className="export-modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="export-modal-body">
          {/* Format Selector */}
          <div className="export-section">
            <label className="export-section-label">File Format</label>
            <div className="export-format-grid">
              <button
                type="button"
                className={`export-format-card ${format === 'png' ? 'active' : ''}`}
                onClick={() => setFormat('png')}
              >
                <span className="export-format-name">PNG</span>
                <span className="export-format-sub">Lossless & Alpha</span>
              </button>
              <button
                type="button"
                className={`export-format-card ${format === 'jpeg' ? 'active' : ''}`}
                onClick={() => setFormat('jpeg')}
              >
                <span className="export-format-name">JPG</span>
                <span className="export-format-sub">Compressed</span>
              </button>
              <button
                type="button"
                className={`export-format-card ${format === 'webp' ? 'active' : ''}`}
                onClick={() => setFormat('webp')}
              >
                <span className="export-format-name">WebP</span>
                <span className="export-format-sub">Modern Web</span>
              </button>
            </div>
          </div>

          {/* Scale / Resolution Multiplier */}
          <div className="export-section">
            <label className="export-section-label">Resolution Scale</label>
            <div className="export-scale-grid">
              {[
                { label: '1x', val: 1 },
                { label: '2x HD', val: 2 },
                { label: '4x UHD', val: 4 },
                { label: 'Print', val: 3.125 }
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`export-scale-btn ${scale === item.val ? 'active' : ''}`}
                  onClick={() => setScale(item.val)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality Slider (for JPG and WebP) */}
          {(format === 'jpeg' || format === 'webp') && (
            <div className="export-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="export-section-label">Compression Quality</label>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>{quality}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="100"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#0284c7' }}
              />
            </div>
          )}

          {/* Filename Input */}
          <div className="export-section">
            <label className="export-section-label">File Name</label>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="sceneity-export"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                color: '#0f172a',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Dimension Details Info Box */}
          <div className="export-meta-box">
            <span className="export-meta-label">Output Dimensions:</span>
            <span className="export-meta-val">{targetWidth} × {targetHeight} px</span>
          </div>
        </div>

        <div className="export-modal-footer">
          <button type="button" className="export-cancel-btn" onClick={onClose} disabled={isExporting}>
            Cancel
          </button>
          <button type="button" className="export-download-btn" onClick={handleDownload} disabled={isExporting}>
            <Download size={15} />
            {isExporting ? 'Exporting...' : 'Download Image'}
          </button>
        </div>
      </div>
    </div>
  );
}
