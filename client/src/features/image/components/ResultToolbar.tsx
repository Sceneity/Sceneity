import React from 'react';
import { FiDownload, FiEdit2, FiShare2, FiPlusCircle } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useImageStore } from '../hooks/useImageStore';
import { downloadImage } from '../utils/downloadImage';
import { shareImage } from '../utils/shareImage';

const ResultToolbar = () => {
    const { generatedImage, generatedMeta, resetDesign } = useImageStore();
    const navigate = useNavigate();

    const handleEdit = () => {
        if (!generatedImage) return;

        let hash = 0;
        for (let index = 0; index < generatedImage.length; index += 1) {
            hash = ((hash << 5) - hash + generatedImage.charCodeAt(index)) | 0;
        }
        const projectId = `generated-${Math.abs(hash)}`;

        navigate(`/image-editor/${encodeURIComponent(projectId)}`, {
            state: {
                importedImage: generatedImage,
                importedMeta: {
                    id: projectId,
                    prompt: generatedMeta?.prompt || 'Generated image',
                    provider: generatedMeta?.provider,
                    source: 'generated',
                },
            },
        });
    };

    return (
        <div className="result-toolbar">
            <button className="toolbar-btn" onClick={() => downloadImage(generatedImage || '')}>
                <FiDownload size={14} /> Download
            </button>
            <button className="toolbar-btn" onClick={() => shareImage(generatedImage || '')}>
                <FiShare2 size={14} /> Share
            </button>
            <button className="toolbar-btn" onClick={handleEdit}>
                <FiEdit2 size={14} /> Edit
            </button>
            <button className="toolbar-btn primary" onClick={resetDesign}>
                <FiPlusCircle size={14} /> New
            </button>
        </div>
    );
};

export default React.memo(ResultToolbar);
