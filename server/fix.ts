import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import _path from 'path';
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = _path.dirname(__filename);
const fs = require('fs');
const path = require('path');

function walk(dir: string, callback: (f: string) => void) {
    fs.readdirSync(dir).forEach((f: any) => {
        let dirPath = path.join(dir, f);
        if (fs.statSync(dirPath).isDirectory()) {
            if (f !== 'node_modules') walk(dirPath, callback);
        } else {
            if (dirPath.endsWith('.js')) callback(dirPath);
        }
    });
}

const badRegex = /([a-zA-Z0-9_]+)\s*\$args\[0\]\.Groups\[1\]\.Value\.Substring\(0,1\)\.ToUpper\(\)\s*\+\s*\$args\[0\]\.Groups\[1\]\.Value\.Substring\(1\)\s*\+\s*"\.js"\s*/g;

walk(__dirname, (filePath) => {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    content = content.replace(badRegex, (match: any, p1: any, offset: any, string: any) => {
        modified = true;
        
        // determine what it should be based on context
        let prev = string.substring(Math.max(0, offset - 30), offset);
        
        let target = '';
        if (prev.includes('routes/')) target = p1 + 'Routes.js';
        else if (prev.includes('controllers/')) target = p1 + 'Controller.js';
        else if (prev.includes('services/')) target = p1 + 'Service.js';
        else if (prev.includes('workers/')) target = p1 + 'Worker.js';
        else if (prev.includes('providers/')) {
            if (p1 === 'base') target = 'baseProvider.js';
            else if (p1 === 'mock') target = 'mockProvider.js';
            else if (p1 === 'provider') target = 'providerManager.js';
        }
        
        if (!target) {
            // fallback guessing
            if (p1 === 'creditWallet') target = 'creditWalletService.js';
            else if (p1 === 'generationBilling') target = 'generationBillingService.js';
            else if (p1 === 'storage') target = 'storageService.js';
            else if (p1 === 'usage') target = 'usageService.js';
            else if (p1 === 'audio') target = 'audioService.js'; // might be worker, but usually service imported
            else if (p1 === 'music') target = 'musicService.js';
        }
        
        console.log(`Replaced in ${path.basename(filePath)}: ${p1} -> ${target}`);
        return target;
    });
    
    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
    }
});
