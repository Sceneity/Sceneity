import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class InvoiceService {
  invoicesDir: any;
  constructor() {
    this.invoicesDir = path.join(__dirname, '..', 'uploads', 'invoices');
    if (!fs.existsSync(this.invoicesDir)) {
      fs.mkdirSync(this.invoicesDir, { recursive: true });
    }
  }

  /**
   * Generates a unique invoice number.
   */
  generateInvoiceNumber() {
    const date = new Date();
    const year = date.getFullYear();
    const random = Math.floor(10000 + Math.random() * 90000);
    return `INV-${year}-${random}`;
  }

  /**
   * Create an invoice in the DB and generate the PDF.
   */
  async createInvoice({ userId, paymentId, subscriptionId, subtotal, discount, tax, total, currency, billingName, billingAddress, planName }: any) {
    const invoiceNumber = this.generateInvoiceNumber();

    try {
      // 1. Create DB record
      const dbResult = await pool.query(
        `INSERT INTO invoices (
           user_id, subscription_id, payment_id, invoice_number, subtotal, discount, tax, total, currency, billing_name, billing_address, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'issued') RETURNING *`,
        [userId, subscriptionId, paymentId, invoiceNumber, subtotal, discount, tax, total, currency, billingName, JSON.stringify(billingAddress)]
      );

      const invoice = dbResult.rows[0];

      // 2. Generate PDF
      const pdfPath = await this.generatePdf({
        invoiceNumber,
        billingName,
        billingAddress,
        planName,
        subtotal,
        discount,
        tax,
        total,
        currency,
        date: new Date()
      });

      return { success: true, invoice, pdfPath };

    } catch (error: any) {
      console.error('Error creating invoice:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generates the PDF using pdfkit.
   */
  generatePdf(data: any) {
    return new Promise((resolve, reject) => {
      const { invoiceNumber, billingName, billingAddress, planName, subtotal, discount, tax, total, currency, date } = data;
      const fileName = `${invoiceNumber}.pdf`;
      const filePath = path.join(this.invoicesDir, fileName);

      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);

      // Header
      doc.fontSize(20).text('MEARYA AI', { align: 'right' });
      doc.fontSize(10).text('Invoice', { align: 'right' });
      doc.moveDown();

      // Invoice Info
      doc.fontSize(12).text(`Invoice #: ${invoiceNumber}`);
      doc.text(`Date: ${date.toLocaleDateString()}`);
      doc.moveDown();

      // Customer Info
      doc.text('Customer:', { underline: true });
      doc.text(billingName || 'Valued Customer');
      if (billingAddress) {
        if (billingAddress.line1) doc.text(billingAddress.line1);
        if (billingAddress.city) doc.text(`${billingAddress.city}, ${billingAddress.state || ''} ${billingAddress.postal_code || ''}`);
        if (billingAddress.country) doc.text(billingAddress.country);
      }
      doc.moveDown();

      // Line Items
      doc.text('Plan Details:', { underline: true });
      doc.text(planName || 'AI Subscription');
      doc.moveDown();

      // Totals
      doc.text(`Subtotal: ${currency} ${subtotal.toFixed(2)}`);
      if (discount > 0) doc.text(`Discount: -${currency} ${discount.toFixed(2)}`);
      doc.text(`Tax: ${currency} ${tax.toFixed(2)}`);
      doc.moveDown();
      
      doc.fontSize(14).text(`Total: ${currency} ${total.toFixed(2)}`, { bold: true });

      doc.end();

      stream.on('finish', () => resolve(filePath));
      stream.on('error', (err) => reject(err));
    });
  }
}

export default new InvoiceService();
