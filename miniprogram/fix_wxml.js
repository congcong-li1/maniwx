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
        
        // The previous regex left an orphaned </view> right after <view class="container">
        // It looks like:
        // <view class="container">
        //   </view>
        const regex = /<view class="container">\s*<\/view>/;
        if (regex.test(content)) {
          content = content.replace(regex, '<view class="container">');
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log('Fixed', fullPath);
        }
      }
    }
  });
}

dirs.forEach(d => processDir(d));
console.log('Done.');
