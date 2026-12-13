import BaseExecutor from '../base/BaseExecutor.js';

export class DownloadExecutor extends BaseExecutor {
    constructor() {
        super('output.download', 'Download File', 'output', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const url = inputs.file || inputs.video || inputs.image || inputs.audio || null;
        if (!url) throw new Error('output.download requires a file URL to download');

        return {
            downloadUrl: url,
            filename: config.filename || 'download',
            direct: true
        };
    }
}

export default new DownloadExecutor();
