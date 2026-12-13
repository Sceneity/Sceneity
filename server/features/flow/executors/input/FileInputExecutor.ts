import BaseExecutor from '../base/BaseExecutor.js';

export class FileInputExecutor extends BaseExecutor {
    constructor() {
        super('file.input', 'File Input', 'input', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const url = config.url || inputs.file || inputs.url || null;
        return {
            file: url,
            assetId: config.assetId || null,
            filename: config.filename || 'file.bin',
            mimeType: config.mimeType || 'application/octet-stream'
        };
    }
}

export default new FileInputExecutor();
