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
        let isDirectory = fs.statSync(dirPath).isDirectory();
        if (isDirectory) {
            if (f !== 'node_modules' && f !== 'tests') {
                walk(dirPath, callback);
            }
        } else {
            if (dirPath.endsWith('.js')) {
                callback(dirPath);
            }
        }
    });
}

const allFiles: string[] = [];
walk(__dirname, (p: string) => allFiles.push(p));

for (let j = 0; j < allFiles.length; j++) {
    const filePath = allFiles[j];
    if (!filePath) continue;
    const filename = path.basename(filePath);
    if (!filename.includes('.')) continue;
    
    const parts = filename.split('.');
    
    if (parts.length > 2) { 
        let newName = parts[0];
        for (let i = 1; i < parts.length - 1; i++) {
            newName += parts[i].charAt(0).toUpperCase() + parts[i].slice(1);
        }
        newName += '.' + parts[parts.length - 1];
        
        console.log(`Renaming ${filename} to ${newName}`);
        
        // rename on disk
        const newPath = path.join(path.dirname(filePath), newName);
        fs.renameSync(filePath, newPath);
        
        // update the path in our array so subsequent reads don't fail
        allFiles[j] = newPath;
        
        // update all imports in all files (using the current state of paths)
        for (let k = 0; k < allFiles.length; k++) {
            let f = allFiles[k];
            let content = fs.readFileSync(f, 'utf8');
            if (content.includes(filename)) {
                content = content.split(filename).join(newName);
                fs.writeFileSync(f, content, 'utf8');
                console.log(`Updated imports in ${path.basename(f)}`);
            }
        }
    }
}
