import apiClient from '../../../services/apiClient';

export const flowService = {
    // ─── Flow CRUD ───
    getFlows: (params = {}) => apiClient.get('/flow', { params }),
    getFlow: (id: any) => apiClient.get(`/flow/${id}`),
    createFlow: (data: any) => apiClient.post('/flow', data),
    updateFlow: (id: any, data: any) => apiClient.put(`/flow/${id}`, data),
    deleteFlow: (id: any) => apiClient.delete(`/flow/${id}`),
    duplicateFlow: (id: any) => apiClient.post(`/flow/${id}/duplicate`),

    // ─── Versioning ───
    getFlowVersions: (id: any) => apiClient.get(`/flow/${id}/versions`),
    getVersionDetails: (id: any, version: any) => apiClient.get(`/flow/${id}/versions/${version}`),
    revertFlowVersion: (id: any, version: any) => apiClient.post(`/flow/${id}/versions/${version}/revert`),
    compareVersions: (id: any, v1: any, v2: any) => apiClient.get(`/flow/${id}/versions/${v1}/compare/${v2}`),

    // ─── Templates ───
    getTemplates: (category = null) => apiClient.get('/flow/templates', { params: category ? { category } : {} }),
    cloneTemplate: (templateId: any) => apiClient.post(`/flow/templates/${templateId}/clone`),
    publishTemplate: (id: any, data: any) => apiClient.post(`/flow/${id}/publish-template`, data),

    // ─── AI Copilot ───
    copilotGenerate: (payload: any) => apiClient.post('/flow/copilot', payload),

    // ─── Models & Providers ───
    getModels: (params = {}) => apiClient.get('/flow/models', { params }),

    // ─── Lineage & Provenance ───
    getAssetLineage: (assetId: any) => apiClient.get(`/flow/assets/${assetId}/lineage`),
    getFlowLineage: (flowId: any) => apiClient.get(`/flow/${flowId}/lineage`),

    // ─── Execution ───
    runFlow: (id: any, options = {}) => apiClient.post(`/flow/${id}/run`, options),
    runSingleNode: (payload: any) => apiClient.post('/flow/run/single-node', payload),
    pauseFlow: (runId: any) => apiClient.post(`/flow/run/${runId}/pause`),
    resumeFlow: (runId: any) => apiClient.post(`/flow/run/${runId}/resume`),
    cancelFlow: (runId: any) => apiClient.post(`/flow/run/${runId}/cancel`),
    getRunStatus: (runId: any) => apiClient.get(`/flow/run/${runId}`),
    getFlowRuns: (id: any) => apiClient.get(`/flow/${id}/runs`),

    // ─── Cross-Studio Handoffs & Batch Execution ───
    exportToTimeline: (id: any, data = {}) => apiClient.post(`/flow/${id}/handoff/timeline`, data),
    exportToStoryboard: (id: any, data = {}) => apiClient.post(`/flow/${id}/handoff/storyboard`, data),
    batchRunFlow: (id: any, data = {}) => apiClient.post(`/flow/${id}/batch-run`, data),
    importStoryboard: (id: any, storyboardId: any) => apiClient.post(`/flow/${id}/import-storyboard`, { storyboardId }),
    saveToVault: (id: any, data: any) => apiClient.post(`/flow/${id}/save-to-vault`, data),
    getStoryboards: () => apiClient.get('/storyboard'),

    // ─── Webhooks ───
    updateWebhookConfig: (id: any, data: any) => apiClient.post(`/flow/${id}/webhook-config`, data)
};

export default flowService;
