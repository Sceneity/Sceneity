import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const p = path.join(__dirname, 'controllers', 'billingcontroller.js');
let content = fs.readFileSync(p, 'utf8');
content = content.replace(/\\INSERT INTO billing_addresses/g, '`INSERT INTO billing_addresses');
content = content.replace(/tax_id\\,/g, 'tax_id`,');
fs.writeFileSync(p, content, 'utf8');
console.log('Fixed syntax in billingcontroller.js');
