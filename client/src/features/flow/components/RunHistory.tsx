import React, { useEffect, useState } from 'react';
import { X, History, CheckCircle2, AlertCircle, Clock, Loader2 } from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import flowService from '../services/flowService';
import './RunHistory.css';

export default function RunHistory() {
    const { flowId, isRunHistoryOpen, toggleRunHistory } = useFlowStore();
    const [runs, setRuns] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!isRunHistoryOpen || !flowId) return;
        const fetchRuns = async () => {
            setLoading(true);
            try {
                const res = await flowService.getFlowRuns(flowId);
                if (res.data?.success) {
                    setRuns(res.data.runs || []);
                }
            } catch (err) {
                console.error('Failed to fetch runs:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchRuns();
    }, [isRunHistoryOpen, flowId]);

    if (!isRunHistoryOpen) return null;

    return (
        <aside className="flow-drawer right flow-run-history-drawer">
            <div className="flow-drawer-header">
                <div className="flow-run-history-header-left">
                    <History size={16} />
                    <span className="flow-drawer-title">Execution Runs</span>
                </div>
                <button type="button" className="flow-node-btn-ghost" onClick={toggleRunHistory}>
                    <X size={16} />
                </button>
            </div>

            <div className="flow-drawer-list">
                {loading ? (
                    <div className="flow-run-history-loading">
                        <Loader2 size={24} className="animate-spin flow-run-history-spinner" />
                        Loading runs...
                    </div>
                ) : runs.length === 0 ? (
                    <div className="flow-run-history-empty">
                        No execution runs recorded yet. Click "Run Flow" to execute this workflow.
                    </div>
                ) : (
                    runs.map((r) => (
                        <div key={r.id} className="flow-run-item-card">
                            <div className="flow-run-item-header">
                                <span className={`flow-run-badge ${r.status.toLowerCase()}`}>
                                    {r.status === 'COMPLETED' && <CheckCircle2 size={12} />}
                                    {r.status === 'FAILED' && <AlertCircle size={12} />}
                                    {r.status === 'RUNNING' && <Loader2 size={12} className="animate-spin" />}
                                    <span>{r.status}</span>
                                </span>
                                <span className="flow-run-credits">{r.credits_settled || r.total_credits || 0} credits</span>
                            </div>
                            <div className="flow-run-date">
                                <Clock size={11} />
                                <span>{new Date(r.created_at).toLocaleString()}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </aside>
    );
}
