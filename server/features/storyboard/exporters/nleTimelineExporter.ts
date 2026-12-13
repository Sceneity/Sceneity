export class NleTimelineExporter {
  static generateFcpxml(sb: Record<string, any>, scenes: any[] = []): string {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<fcpxml version="1.10"><project name="${sb?.title || 'Storyboard'}" scenes="${scenes.length}"/></fcpxml>\n`;
  }
}
