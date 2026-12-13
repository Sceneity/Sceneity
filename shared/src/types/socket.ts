import type { GenerationProgressEvent } from '../schemas/generation.js';

export interface ServerToClientEvents {
  'generation:progress': (payload: GenerationProgressEvent) => void;
  'generation:completed': (payload: GenerationProgressEvent) => void;
  'generation:failed': (payload: GenerationProgressEvent) => void;
  'credits:updated': (payload: { credits: number; delta?: number }) => void;
  notification: (payload: { id: string; title: string; message: string; type?: string }) => void;
}

export interface ClientToServerEvents {
  'join:user': (userId: string) => void;
  'join:project': (projectId: string) => void;
  'leave:project': (projectId: string) => void;
}
