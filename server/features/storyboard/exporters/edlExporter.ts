export class EdlExporter {
  static generateEdl(sb: Record<string, any>, scenes: any[] = []): string {
    return `TITLE: ${sb?.title || 'Storyboard'}\nFCM: NON-DROP FRAME\n* SCENES: ${scenes.length}\n`;
  }
}
