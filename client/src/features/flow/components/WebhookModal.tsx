import React, { useState, useEffect } from 'react';
import { 
    Webhook, X, Copy, Check, RefreshCw, Send, ShieldCheck, Terminal, 
    Code, ExternalLink, Loader2, Save
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';

export default function WebhookModal() {
    const { flowId, flowName } = useFlowStore();
    const { isWebhookModalOpen, toggleWebhookModal } = useFlowUIStore();

    const [secret, setSecret] = useState('');
    const [outboundUrl, setOutboundUrl] = useState('');
    const [activeTab, setActiveTab] = useState('curl'); // 'curl' | 'javascript' | 'python'
    const [copied, setCopied] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isWebhookModalOpen || !flowId) return;
        // Generate random secret if not set
        const defaultSecret = `sec_${Math.random().toString(36).substring(2, 10)}_${Date.now().toString(36)}`;
        setSecret(prev => prev || defaultSecret);
    }, [isWebhookModalOpen, flowId]);

    if (!isWebhookModalOpen) return null;

    const origin = window.location.origin;
    const webhookUrl = `${origin}/api/flow/${flowId || 'FLOW_ID'}/webhook?secret=${secret}`;

    const handleCopy = (text: any) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success('Copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleGenerateSecret = () => {
        const newSecret = `sec_${Math.random().toString(36).substring(2, 10)}_${Date.now().toString(36)}`;
        setSecret(newSecret);
        toast.info('New secret token generated');
    };

    const handleSaveConfig = async () => {
        if (!flowId) {
            toast.error('Save workflow draft first');
            return;
        }

        setIsSaving(true);
        try {
            const res = await flowService.updateWebhookConfig(flowId, {
                webhookSecret: secret,
                outboundWebhookUrl: outboundUrl.trim() || null
            });
            if (res.data?.success) {
                toast.success('Webhook settings saved successfully');
                toggleWebhookModal();
            }
        } catch (err: any) {
            console.error('Failed to save webhook settings:', err);
            toast.error(err.response?.data?.error || 'Failed to save webhook settings');
        } finally {
            setIsSaving(false);
        }
    };

    const codeSnippets = {
        curl: `curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"prompt": "A futuristic neon city at dusk", "aspectRatio": "16:9"}'`,
        javascript: `// Trigger Sceneity Flow via Fetch
const response = await fetch("${webhookUrl}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    prompt: "A futuristic neon city at dusk",
    aspectRatio: "16:9"
  })
});
const result = await response.json();
console.log("Execution queued:", result.flowRunId);`,
        python: `import requests

url = "${webhookUrl}"
payload = {
    "prompt": "A futuristic neon city at dusk",
    "aspectRatio": "16:9"
}

response = requests.post(url, json=payload)
print("Queued Run ID:", response.json().get("flowRunId"))`
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[#106876]/10 text-[#106876]">
                            <Webhook size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Webhook Triggers & API</h3>
                            <p className="text-xs text-slate-500">Trigger this workflow from Zapier, Make, n8n, or your own backend</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={toggleWebhookModal}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-5">
                    {/* Inbound Trigger Webhook URL */}
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-700">
                                Inbound Webhook Endpoint
                            </label>
                            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                                <ShieldCheck size={12} />
                                Protected
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <input 
                                type="text"
                                readOnly
                                value={webhookUrl}
                                className="flex-1 text-xs font-mono px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 select-all"
                            />
                            <button
                                type="button"
                                onClick={() => handleCopy(webhookUrl)}
                                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
                            >
                                {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                            HTTP POST to this URL triggers an asynchronous workflow execution. Any JSON body fields map directly to your workflow variables.
                        </p>
                    </div>

                    {/* Secret Token & Outbound URL in 2 Columns */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Secret Token
                            </label>
                            <div className="flex items-center gap-1.5">
                                <input
                                    type="text"
                                    value={secret}
                                    onChange={(e) => setSecret(e.target.value)}
                                    placeholder="Enter secret token..."
                                    className="flex-1 text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876]"
                                />
                                <button
                                    type="button"
                                    onClick={handleGenerateSecret}
                                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200 transition"
                                    title="Generate new secret"
                                >
                                    <RefreshCw size={14} />
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Outbound Webhook (Optional)
                            </label>
                            <input
                                type="url"
                                value={outboundUrl}
                                onChange={(e) => setOutboundUrl(e.target.value)}
                                placeholder="https://api.yourdomain.com/webhook"
                                className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876]"
                            />
                            <span className="text-[10px] text-slate-400 block mt-1">
                                Dispatches a POST request with outputs when execution finishes.
                            </span>
                        </div>
                    </div>

                    {/* Code Snippets Tabs */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-slate-100/80 border-b border-slate-200 text-xs">
                            <div className="flex items-center gap-1.5">
                                <Terminal size={14} className="text-[#106876]" />
                                <span className="font-semibold text-slate-700">Quick Integration Snippet</span>
                            </div>
                            <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                                {['curl', 'javascript', 'python'].map(lang => (
                                    <button
                                        key={lang}
                                        type="button"
                                        onClick={() => setActiveTab(lang)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                                            activeTab === lang ? 'bg-[#106876] text-white' : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        {lang.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="relative p-3 bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
                            <pre className="leading-relaxed">{(codeSnippets as Record<string, string>)[activeTab]}</pre>
                            <button
                                type="button"
                                onClick={() => handleCopy((codeSnippets as Record<string, string>)[activeTab] || '')}
                                className="absolute top-3 right-3 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded flex items-center gap-1 transition"
                            >
                                <Copy size={11} />
                                <span>Copy Code</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={toggleWebhookModal}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg transition"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        disabled={isSaving}
                        onClick={handleSaveConfig}
                        className="px-5 py-2 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        <span>Save Webhook Settings</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
