import BaseProvider from './baseprovider.js';

class MockProvider extends BaseProvider {
    constructor() {
        super('mock');
    }

    async generateLyrics(prompt: any, options: any = {}): Promise<any> {
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    title: "Mock AI Song",
                    lyrics: "[Verse]\nThis is a mock song\nGenerated without cost\n[Chorus]\nYeah yeah yeah\nTesting the queue"
                });
            }, 1000);
        });
    }

    async generateMusic(prompt: any, options: any = {}): Promise<any> {
        return new Promise((resolve) => {
            setTimeout(() => {
                const mockJobId = 'mock_job_' + Date.now();
                // We'll store a global map just for mock purposes
                if (!(global as any).mockJobs) (global as any).mockJobs = {};
                (global as any).mockJobs[mockJobId] = {
                    status: 'processing',
                    startTime: Date.now()
                };
                resolve({ jobId: mockJobId, status: 'queued' });
            }, 1000);
        });
    }

    async generateVocals(lyrics: any, options: any = {}): Promise<any> {
        return this.generateMusic(lyrics, options);
    }

    async checkGenerationStatus(jobId: any): Promise<any> {
        return new Promise((resolve) => {
            setTimeout(() => {
                const job = (global as any).mockJobs && (global as any).mockJobs[jobId];
                if (!job) {
                    return resolve({ status: 'failed', error: 'Job not found' });
                }

                // Simulate processing time of 10 seconds
                if (Date.now() - job.startTime > 10000) {
                    resolve({ 
                        status: 'completed', 
                        // Returning a small sample wave or mp3 URL if we had one
                        // For mock, we'll return a placeholder string or a dummy url
                        resultUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' 
                    });
                } else {
                    resolve({ status: 'processing' });
                }
            }, 500);
        });
    }
}

export default new MockProvider();
