/**
 * Base Provider interface for AI Generation
 * All providers must extend this class and implement these methods.
 */
class BaseProvider {
  name: any;
    constructor(name: any) {
        if (this.constructor === BaseProvider) {
            throw new Error("Cannot instantiate abstract class BaseProvider");
        }
        this.name = name;
    }

    /**
     * Generates lyrics based on a prompt
     * @param {string} prompt 
     * @param {object} options 
     * @returns {Promise<{lyrics: string, title: string}>}
     */
    async generateLyrics(prompt: any, options: any) {
        throw new Error("Method 'generateLyrics()' must be implemented.");
    }

    /**
     * Generates music based on lyrics/prompt
     * @param {string} prompt or lyrics
     * @param {object} options (genre, mood, duration, etc.)
     * @returns {Promise<{jobId: string, status: string}>}
     */
    async generateMusic(prompt: any, options: any) {
        throw new Error("Method 'generateMusic()' must be implemented.");
    }

    /**
     * Generates vocals
     * @param {string} lyrics 
     * @param {object} options 
     * @returns {Promise<{jobId: string, status: string}>}
     */
    async generateVocals(lyrics: any, options: any) {
        throw new Error("Method 'generateVocals()' must be implemented.");
    }

    /**
     * Check status of a generation job
     * @param {string} jobId 
     * @returns {Promise<{status: string, resultUrl?: string, error?: string}>}
     */
    async checkGenerationStatus(jobId: any) {
        throw new Error("Method 'checkGenerationStatus()' must be implemented.");
    }

    /**
     * Get provider name
     * @returns {string}
     */
    getName() {
        return this.name;
    }
}

export default BaseProvider;
