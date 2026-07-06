const fs = require('fs');
const path = require('path');

const packages = {
  packageCustomer: [
    'service_detail', 'booking_time', 'order_confirm', 'booking_success',
    'post_detail', 'post_publish', 'product_detail', 'cart', 'order_list',
    'size_helper', 'balance', 'recharge', 'coupons', 'booking_history'
  ],
  packageStaff: [
    'workbench', 'booking_manage', 'verify', 'phone_booking', 'member_search'
  ],
  packageManager: [
    'workbench', 'schedule_manage', 'staff_manage', 'member_manage'
  ],
  packageAdmin: [
    'workbench', 'store_manage', 'biz_manage', 'service_manage',
    'product_manage', 'marketing', 'finance', 'settings'
  ]
};

const appJsonPath = path.join(__dirname, 'miniprogram/app.json');
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf-8'));

appJson.pages = [
  "pages/home/index",
  "pages/inspiration/index",
  "pages/booking/index",
  "pages/mall/index",
  "pages/user/index",
  "pages/login/index"
];

appJson.subpackages = Object.keys(packages).map(pkg => ({
  root: pkg,
  pages: packages[pkg].map(p => `pages/${p}/index`)
}));

fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2), 'utf-8');
console.log('app.json updated with subpackages.');
