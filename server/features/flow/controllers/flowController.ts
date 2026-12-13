import flowRepository from '../repositories/flowRepository.js';
import { createFlowSchema, updateFlowSchema } from '../validations/flowValidation.js';
import { MODEL_REGISTRY } from '../../../providers/registry.js';
import { getAssetLineage, getFlowLineage, getFlowRunLineage } from '../services/lineageService.js';
import flowHandoffService from '../services/flowHandoffService.js';
import flowCopilotService from '../services/flowCopilotService.js';
import flowVersionService from '../services/flowVersionService.js';

export async function createFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const validated = createFlowSchema.parse(req.body);
        const flow = await flowRepository.createFlow({ ...validated, userId });
        return res.status(201).json({ success: true, flow });
    } catch (err: any) {
        console.error('[FlowController] Create flow error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function getFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const flow = await flowRepository.getFlowById(id, userId);
        if (!flow) {
            return res.status(404).json({ success: false, error: 'Flow not found' });
        }
        return res.json({ success: true, flow });
    } catch (err: any) {
        console.error('[FlowController] Get flow error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function updateFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const validated = updateFlowSchema.parse(req.body);
        const flow = await flowRepository.updateFlow(
            id,
            userId,
            validated,
            Boolean(validated.createNewVersion),
            validated.changeSummary
        );
        return res.json({ success: true, flow });
    } catch (err: any) {
        console.error('[FlowController] Update flow error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function deleteFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const deleted = await flowRepository.deleteFlow(id, userId);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Flow not found or unauthorized' });
        }
        return res.json({ success: true, message: 'Flow deleted' });
    } catch (err: any) {
        console.error('[FlowController] Delete flow error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function duplicateFlow(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const flow = await flowRepository.duplicateFlow(id, userId);
        return res.status(201).json({ success: true, flow });
    } catch (err: any) {
        console.error('[FlowController] Duplicate flow error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function listFlows(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { category, search, limit, offset } = req.query;
        const flows = await flowRepository.listFlows({
            userId,
            category,
            search,
            limit: Math.min(Number(limit) || 50, 100),
            offset: Number(offset) || 0
        });
        return res.json({ success: true, flows });
    } catch (err: any) {
        console.error('[FlowController] List flows error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function getFlowVersions(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const versions = await flowRepository.getFlowVersions(id, userId);
        return res.json({ success: true, versions });
    } catch (err: any) {
        console.error('[FlowController] Get versions error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function revertFlowVersion(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id, version } = req.params;
        const flow = await flowRepository.revertFlowVersion(id, Number(version), userId);
        return res.json({ success: true, flow, message: `Reverted to version ${version}` });
    } catch (err: any) {
        console.error('[FlowController] Revert version error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function listTemplates(req: any, res: any) {
    try {
        const { category } = req.query;
        const templates = await flowRepository.listTemplates(category);
        return res.json({ success: true, templates });
    } catch (err: any) {
        console.error('[FlowController] List templates error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function cloneTemplate(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { templateId } = req.params;
        const flow = await flowRepository.cloneTemplate(templateId, userId);
        return res.status(201).json({ success: true, flow });
    } catch (err: any) {
        console.error('[FlowController] Clone template error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function copilotGenerate(req: any, res: any) {
    try {
        const { prompt, currentNodes = [], currentEdges = [] } = req.body;
        if (!prompt) {
            return res.status(400).json({ success: false, error: 'Prompt is required for Copilot workflow generation' });
        }

        const result = await flowCopilotService.generateFlow({
            prompt,
            currentNodes,
            currentEdges,
            user: req.user
        });
        return res.json(result);
    } catch (err: any) {
        console.error('[FlowController] Copilot generate error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function getAvailableModels(req: any, res: any) {
    try {
        const { modality } = req.query;
        const reg = MODEL_REGISTRY as Record<string, any>;
        if (modality && reg[modality]) {
            return res.json({ success: true, models: reg[modality] });
        }
        return res.json({ success: true, models: MODEL_REGISTRY });
    } catch (err: any) {
        console.error('[FlowController] Get models error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function getAssetLineageHandler(req: any, res: any) {
    try {
        const { assetId } = req.params;
        if (!assetId) {
            return res.status(400).json({ success: false, error: 'Asset ID required' });
        }
        const lineage = await getAssetLineage(assetId);
        return res.json({ success: true, lineage });
    } catch (err: any) {
        console.error('[FlowController] Get asset lineage error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function getFlowLineageHandler(req: any, res: any) {
    try {
        const { id } = req.params;
        const lineage = await getFlowLineage(id);
        return res.json({ success: true, lineage });
    } catch (err: any) {
        console.error('[FlowController] Get flow lineage error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function exportFlowToTimelineHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { runId, title } = req.body;
        const result = await flowHandoffService.exportFlowToTimeline({
            userId,
            flowId: id,
            runId,
            title
        });
        return res.json(result);
    } catch (err: any) {
        console.error('[FlowController] Export to timeline error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function exportFlowToStoryboardHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { runId, title } = req.body;
        const result = await flowHandoffService.exportFlowToStoryboard({
            userId,
            flowId: id,
            runId,
            title
        });
        return res.json(result);
    } catch (err: any) {
        console.error('[FlowController] Export to storyboard error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function batchRunFlowHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { batchVariables } = req.body;
        const result = await flowHandoffService.batchRunFlow({
            userId,
            flowId: id,
            batchVariables
        });
        return res.json(result);
    } catch (err: any) {
        console.error('[FlowController] Batch run error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function getFlowVersionDetailsHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id, version } = req.params;
        const details = await flowRepository.getFlowVersionDetails(id, Number(version), userId);
        if (!details) {
            return res.status(404).json({ success: false, error: 'Version not found' });
        }
        return res.json({ success: true, version: details });
    } catch (err: any) {
        console.error('[FlowController] Get version details error:', err);
        return res.status(500).json({ success: false, error: err.message });
    }
}

export async function publishTemplateHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { title, description, category, difficulty } = req.body;
        const template = await flowRepository.publishTemplate({
            flowId: id,
            userId,
            title,
            description,
            category,
            difficulty
        });
        return res.status(201).json({ success: true, template, message: 'Workflow published as starter template!' });
    } catch (err: any) {
        console.error('[FlowController] Publish template error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function importStoryboardToFlowHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { storyboardId } = req.body;
        if (!storyboardId) {
            return res.status(400).json({ success: false, error: 'storyboardId is required' });
        }

        const result = await flowHandoffService.importStoryboardToFlow({
            userId,
            flowId: id,
            storyboardId
        });

        return res.json(result);
    } catch (err: any) {
        console.error('[FlowController] Import storyboard error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function saveFlowOutputToVaultHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { url, type, title } = req.body;
        const result = await flowHandoffService.saveFlowOutputToVault({
            userId,
            url,
            type,
            title
        });

        return res.status(201).json(result);
    } catch (err: any) {
        console.error('[FlowController] Save to vault error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}

export async function compareVersions(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id, v1, v2 } = req.params;
        const diff = await flowVersionService.compareVersions(id, Number(v1), Number(v2), userId);
        return res.json({ success: true, diff });
    } catch (err: any) {
        console.error('[FlowController] Compare versions error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}
