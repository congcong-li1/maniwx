const fs = require('fs');
const path = require('path');

const pages = [
  { id: 'schedule', title: '我的排班' },
  { id: 'verify', title: '订单核销' },
  { id: 'performance', title: '业绩查看' },
  { id: 'reviews', title: '客户评价' },
  { id: 'staff_manage', title: '人员管理' },
  { id: 'service_manage', title: '服务管理' },
  { id: 'finance', title: '财务报表' },
  { id: 'settings', title: '系统设置' }
];

const basePath = path.join(__dirname, 'miniprogram/pages/admin');

pages.forEach(p => {
  const dir = path.join(basePath, p.id);
  
  const jsContent = `Page({
  data: {},
  onLoad() {}
});`;
  
  const jsonContent = `{
  "navigationBarTitleText": "${p.title}",
  "usingComponents": {}
}`;

  fs.writeFileSync(path.join(dir, 'index.js'), jsContent, 'utf-8');
  fs.writeFileSync(path.join(dir, 'index.json'), jsonContent, 'utf-8');
});

console.log('Scaffold complete.');
