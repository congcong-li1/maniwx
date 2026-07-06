const fs = require('fs');
const path = require('path');

const dirs = [
  'c:/Users/Administrator/Desktop/小程序demo/demo/miniprogram/packageCustomer/pages'
];

function processDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  files.forEach(f => {
    const fullPath = path.join(dir, f);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDir(fullPath);
    } else {
      if (fullPath.endsWith('.wxml')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        const regex = /\s*<view class="custom-nav">[\s\S]*?<\/view>\s*/;
        if (regex.test(content)) {
          content = content.replace(regex, '\n  ');
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log('Updated', fullPath);
        }
      } else if (fullPath.endsWith('.wxss')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let modified = false;
        
        const navRegex = /\.custom-nav\s*\{[\s\S]*?\}/;
        if (navRegex.test(content)) {
          content = content.replace(navRegex, '');
          modified = true;
        }
        
        const backRegex = /\.back-icon\s*\{[\s\S]*?\}/;
        if (backRegex.test(content)) {
          content = content.replace(backRegex, '');
          modified = true;
        }

        const titleRegex = /\.nav-title\s*\{[\s\S]*?\}/;
        if (titleRegex.test(content)) {
          content = content.replace(titleRegex, '');
          modified = true;
        }

        const marginRegex = /margin-top:\s*1\d\drpx;/g;
        if (marginRegex.test(content)) {
          content = content.replace(marginRegex, '');
          modified = true;
        }

        if (modified) {
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log('Updated CSS', fullPath);
        }
      }
    }
  });
}

dirs.forEach(d => processDir(d));
console.log('Done.');
