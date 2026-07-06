const fs = require('fs');
const path = require('path');

const packages = {
  packageCustomer: [
    { id: 'service_detail', title: '服务详情' },
    { id: 'booking_time', title: '选择时间' },
    { id: 'order_confirm', title: '订单确认' },
    { id: 'booking_success', title: '预约成功' },
    { id: 'post_detail', title: '秀场详情' },
    { id: 'post_publish', title: '发布灵感' },
    { id: 'product_detail', title: '商品详情' },
    { id: 'cart', title: '购物车' },
    { id: 'order_list', title: '我的订单' },
    { id: 'size_helper', title: '尺寸助手' },
    { id: 'balance', title: '我的余额' },
    { id: 'recharge', title: '在线储值' },
    { id: 'coupons', title: '优惠券' },
    { id: 'booking_history', title: '预约记录' }
  ],
  packageStaff: [
    { id: 'workbench', title: '工作台' },
    { id: 'booking_manage', title: '预约管理' },
    { id: 'verify', title: '核销' },
    { id: 'phone_booking', title: '电话录入' },
    { id: 'member_search', title: '会员查询' }
  ],
  packageManager: [
    { id: 'workbench', title: '店长看板' },
    { id: 'schedule_manage', title: '排班管理' },
    { id: 'staff_manage', title: '技师管理' },
    { id: 'member_manage', title: '会员管理' }
  ],
  packageAdmin: [
    { id: 'workbench', title: '总管看板' },
    { id: 'store_manage', title: '门店管理' },
    { id: 'biz_manage', title: '业务管理' },
    { id: 'service_manage', title: '服务管理' },
    { id: 'product_manage', title: '商品管理' },
    { id: 'marketing', title: '营销中心' },
    { id: 'finance', title: '财务中心' },
    { id: 'settings', title: '系统设置' }
  ]
};

const rootPath = path.join(__dirname, 'miniprogram');

Object.keys(packages).forEach(pkg => {
  const pkgPath = path.join(rootPath, pkg, 'pages');
  if (!fs.existsSync(path.join(rootPath, pkg))) {
    fs.mkdirSync(path.join(rootPath, pkg));
  }
  if (!fs.existsSync(pkgPath)) {
    fs.mkdirSync(pkgPath);
  }

  packages[pkg].forEach(page => {
    const dir = path.join(pkgPath, page.id);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const jsContent = `Page({\n  data: {},\n  onLoad(options) {}\n});`;
    const jsonContent = `{\n  "navigationBarTitleText": "${page.title}",\n  "usingComponents": {}\n}`;
    const wxmlContent = `<view class="container">\n  <text>${page.title}</text>\n</view>`;
    const wxssContent = `/* ${page.title} */`;

    fs.writeFileSync(path.join(dir, 'index.js'), jsContent, 'utf-8');
    fs.writeFileSync(path.join(dir, 'index.json'), jsonContent, 'utf-8');
    fs.writeFileSync(path.join(dir, 'index.wxml'), wxmlContent, 'utf-8');
    fs.writeFileSync(path.join(dir, 'index.wxss'), wxssContent, 'utf-8');
  });
});

console.log('Subpackages scaffolded successfully.');
