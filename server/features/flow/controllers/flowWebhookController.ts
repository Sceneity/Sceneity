import flowWebhookService from '../services/flowWebhookService.js';
import { FlowRepository } from '../repositories/flowRepository.js';

const flowRepo = new FlowRepository();

export async function inboundWebhookHandler(req: any, res: any) {
    try {
        const { id } = req.params;
        const secret = req.query.secret || req.headers['x-flow-secret'];
        const payload = req.body || {};
        const headers = req.headers || {};

        const result = await flowWebhookService.handleInboundWebhook({
            flowId: id,
            secret,
            payload,
            headers
        });

        return res.status(202).json(result);
    } catch (err: any) {
        console.error('[FlowWebhookController] Inbound webhook error:', err);
        const statusCode = err.status || 400;
        return res.status(statusCode).json({ success: false, error: err.message });
    }
}

export async function updateWebhookConfigHandler(req: any, res: any) {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { webhookSecret, outboundWebhookUrl } = req.body;

        const flow = await flowRepo.getFlowById(id, userId);
        if (!flow) {
            return res.status(404).json({ success: false, error: 'Flow not found or unauthorized' });
        }

        const existingMetadata = flow.metadata || {};
        const updatedMetadata = {
            ...existingMetadata,
            webhookSecret: webhookSecret !== undefined ? webhookSecret : existingMetadata.webhookSecret,
            outboundWebhookUrl: outboundWebhookUrl !== undefined ? outboundWebhookUrl : existingMetadata.outboundWebhookUrl
        };

        const updatedFlow = await flowRepo.updateFlow(id, userId, {
            metadata: updatedMetadata
        }, false, 'Updated webhook configuration');

        return res.json({
            success: true,
            webhookConfig: {
                webhookSecret: updatedMetadata.webhookSecret,
                outboundWebhookUrl: updatedMetadata.outboundWebhookUrl
            },
            message: 'Webhook settings updated successfully'
        });
    } catch (err: any) {
        console.error('[FlowWebhookController] Update webhook config error:', err);
        return res.status(400).json({ success: false, error: err.message });
    }
}
