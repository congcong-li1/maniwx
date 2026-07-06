const fs = require('fs');
const path = require('path');

const dirs = [
  'c:/Users/Administrator/Desktop/小程序demo/demo/miniprogram/packageAdmin/pages',
  'c:/Users/Administrator/Desktop/小程序demo/demo/miniprogram/packageManager/pages',
  'c:/Users/Administrator/Desktop/小程序demo/demo/miniprogram/packageStaff/pages'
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
        // Remove custom-nav view block
        const regex = /\s*<view class="custom-nav">[\s\S]*?<\/view>\s*/;
        if (regex.test(content)) {
          content = content.replace(regex, '\n  ');
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log('Updated', fullPath);
        }
      } else if (fullPath.endsWith('.wxss')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let modified = false;
        
        // Remove .custom-nav styles
        const navRegex = /\.custom-nav\s*\{[\s\S]*?\}/;
        if (navRegex.test(content)) {
          content = content.replace(navRegex, '');
          modified = true;
        }
        
        // Remove .back-icon styles
        const backRegex = /\.back-icon\s*\{[\s\S]*?\}/;
        if (backRegex.test(content)) {
          content = content.replace(backRegex, '');
          modified = true;
        }

        // Remove .nav-title styles
        const titleRegex = /\.nav-title\s*\{[\s\S]*?\}/;
        if (titleRegex.test(content)) {
          content = content.replace(titleRegex, '');
          modified = true;
        }

        // Remove margin-top like margin-top: 168rpx;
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
