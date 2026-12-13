import PDFDocument from 'pdfkit';

/**
 * Generates an industry-standard Hollywood Screenplay PDF
 * Follows Academy / WGA standard Courier 12pt formatting & margins.
 */
export class StoryboardScreenplayPdfService {
    /**
     * @param {object} params
     * @param {string} params.title
     * @param {string} params.author
     * @param {Array<{ block_type: string, content: string }>} params.blocks
     * @param {stream.Writable} params.writableStream
     */
    generatePdf({ title = 'UNTITLED SCREENPLAY', author = 'Sceneity AI Studio', blocks = [], writableStream }: any) {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({
                size: 'LETTER',
                margins: {
                    top: 72,    // 1.0 inch
                    bottom: 72, // 1.0 inch
                    left: 108,  // 1.5 inch
                    right: 72   // 1.0 inch
                },
                bufferPages: true
            });

            doc.pipe(writableStream);
            doc.font('Courier').fontSize(12);

            const PAGE_WIDTH = 612; // 8.5 * 72
            const PAGE_HEIGHT = 792; // 11 * 72
            const LEFT_MARGIN = 108; // 1.5 inch
            const RIGHT_MARGIN = 540; // 612 - 72

            // ─── Title Page ───
            doc.y = 250;
            doc.fontSize(22).font('Courier-Bold').text(title.toUpperCase(), {
                align: 'center',
                underline: true
            });

            doc.moveDown(1.5);
            doc.fontSize(12).font('Courier').text('Written by', { align: 'center' });
            doc.moveDown(0.5);
            doc.text(author, { align: 'center' });

            doc.y = 650;
            doc.fontSize(10).text('SCENEITY AI STORYBOARD & SCREENPLAY STUDIO', LEFT_MARGIN, doc.y, {
                align: 'left'
            });
            doc.text('ORIGINAL BLOCKBUSTER PRODUCTION PIPELINE', LEFT_MARGIN, doc.y + 14, {
                align: 'left'
            });

            // ─── Screenplay Body ───
            doc.addPage();
            doc.font('Courier').fontSize(12);

            let pageCount = 1;

            const checkPageBreak = (neededHeight = 36) => {
                if (doc.y + neededHeight > PAGE_HEIGHT - 72) {
                    doc.addPage();
                    pageCount++;
                }
            };

            for (let i = 0; i < blocks.length; i++) {
                const block = blocks[i];
                const type = block.block_type || block.blockType || block.type;
                const content = (block.content || '').trim();
                if (!content) continue;

                switch (type) {
                    case 'scene_heading':
                        checkPageBreak(40);
                        doc.moveDown(1.2);
                        doc.font('Courier-Bold')
                           .text(content.toUpperCase(), LEFT_MARGIN, doc.y, {
                               width: RIGHT_MARGIN - LEFT_MARGIN,
                               align: 'left'
                           });
                        doc.moveDown(0.4);
                        break;

                    case 'action':
                        checkPageBreak(30);
                        doc.font('Courier')
                           .text(content, LEFT_MARGIN, doc.y, {
                               width: RIGHT_MARGIN - LEFT_MARGIN,
                               align: 'left',
                               lineGap: 1.5
                           });
                        doc.moveDown(0.8);
                        break;

                    case 'character':
                        checkPageBreak(50);
                        doc.moveDown(0.8);
                        // Standard character indent: 3.7" from page edge = 266 pt
                        doc.font('Courier-Bold')
                           .text(content.toUpperCase(), 266, doc.y, {
                               width: 200,
                               align: 'left'
                           });
                        doc.moveDown(0.2);
                        break;

                    case 'parenthetical':
                        checkPageBreak(30);
                        // Standard parenthetical indent: 3.1" from page edge = 223 pt
                        doc.font('Courier')
                           .text(content.startsWith('(') ? content : `(${content})`, 223, doc.y, {
                               width: 180,
                               align: 'left'
                           });
                        doc.moveDown(0.2);
                        break;

                    case 'dialogue':
                        checkPageBreak(30);
                        // Standard dialogue indent: 2.5" from page edge = 180 pt, width ~250 pt
                        doc.font('Courier')
                           .text(content, 180, doc.y, {
                               width: 250,
                               align: 'left',
                               lineGap: 1.5
                           });
                        doc.moveDown(0.8);
                        break;

                    case 'transition':
                        checkPageBreak(30);
                        doc.moveDown(0.6);
                        doc.font('Courier-Bold')
                           .text(content.toUpperCase(), 396, doc.y, {
                               width: RIGHT_MARGIN - 396,
                               align: 'right'
                           });
                        doc.moveDown(0.8);
                        break;

                    default:
                        checkPageBreak(30);
                        doc.font('Courier')
                           .text(content, LEFT_MARGIN, doc.y, {
                               width: RIGHT_MARGIN - LEFT_MARGIN
                           });
                        doc.moveDown(0.6);
                }
            }

            // Apply page numbers (top right: e.g. "2.") starting from page 2
            const range = doc.bufferedPageRange();
            for (let p = 1; p < range.count; p++) {
                doc.switchToPage(p);
                doc.font('Courier').fontSize(10)
                   .text(`${p + 1}.`, 530, 36, { align: 'right' });
            }

            doc.end();
            writableStream.on('finish', () => (resolve as any)());
            writableStream.on('error', (err: any) => reject(err));
        });
    }
}

export default new StoryboardScreenplayPdfService();
