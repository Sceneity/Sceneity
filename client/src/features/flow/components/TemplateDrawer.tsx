import React, { useEffect, useState } from 'react';
import { X, Sparkles, LayoutTemplate, ArrowRight, Loader2 } from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { BUILT_IN_TEMPLATES } from '../templates/builtInTemplates';
import { toast } from 'react-toastify';
import './TemplateDrawer.css';

export default function TemplateDrawer({ onSelectTemplate }: any) {
    const { isTemplateDrawerOpen, toggleTemplates, setFlow } = useFlowStore();
    const { togglePublishTemplate } = useFlowUIStore();
    const [templates, setTemplates] = useState(BUILT_IN_TEMPLATES);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!isTemplateDrawerOpen) return;
        const fetchTemplates = async () => {
            setLoading(true);
            try {
                const res = await flowService.getTemplates();
                if (res.data?.success && Array.isArray(res.data.templates) && res.data.templates.length > 0) {
                    setTemplates(res.data.templates);
                } else {
                    setTemplates(BUILT_IN_TEMPLATES);
                }
            } catch (err) {
                console.error('Failed to fetch flow templates, using built-ins:', err);
                setTemplates(BUILT_IN_TEMPLATES);
            } finally {
                setLoading(false);
            }
        };
        fetchTemplates();
    }, [isTemplateDrawerOpen]);

    const handleLoad = (tpl: any) => {
        // If it's a built-in template with nodes & edges defined locally
        if (tpl.nodes && tpl.edges) {
            setFlow({
                name: tpl.title,
                nodes: tpl.nodes,
                edges: tpl.edges,
                category: tpl.category
            });
            toggleTemplates();
            toast.success(`Loaded blueprint "${tpl.title}" onto canvas!`);
            return;
        }

        if (onSelectTemplate) {
            onSelectTemplate(tpl.id);
        }
    };

    if (!isTemplateDrawerOpen) return null;

    return (
        <aside className="flow-drawer left flow-template-drawer">
            <div className="flow-drawer-header">
                <div className="flow-template-header-left">
                    <LayoutTemplate size={16} />
                    <span className="flow-drawer-title">Starter Flow Templates</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <button 
                        type="button" 
                        className="px-2 py-1 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-md flex items-center gap-1 shadow-xs transition"
                        onClick={() => {
                            toggleTemplates();
                            togglePublishTemplate();
                        }}
                        title="Publish current workflow as template"
                    >
                        <Sparkles size={12} />
                        <span>Publish</span>
                    </button>
                    <button type="button" className="flow-node-btn-ghost" onClick={toggleTemplates}>
                        <X size={16} />
                    </button>
                </div>
            </div>

            <div className="flow-drawer-list">
                {loading ? (
                    <div className="flow-template-loading">
                        <Loader2 size={24} className="animate-spin flow-template-spinner" />
                        Loading curated blueprints...
                    </div>
                ) : (
                    templates.map((tpl: any) => (
                        <div key={tpl.id} className="flow-template-card">
                            {(tpl.thumbnail_url || tpl.thumbnailUrl) && (
                                <div className="flow-template-thumb">
                                    <img src={tpl.thumbnail_url || tpl.thumbnailUrl} alt={tpl.title} />
                                    <span className="flow-template-difficulty">{tpl.difficulty}</span>
                                </div>
                            )}
                            <div className="flow-template-info">
                                <div className="flow-template-title-row">
                                    <h4 className="flow-template-title">{tpl.title}</h4>
                                    <span className="flow-template-cost">{tpl.estimated_credits || tpl.estimatedCredits || 10} credits</span>
                                </div>
                                <p className="flow-template-desc">{tpl.description}</p>
                                <button 
                                    type="button" 
                                    className="flow-template-use-btn"
                                    onClick={() => handleLoad(tpl)}
                                >
                                    <span>Load Template</span>
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </aside>
    );
}
