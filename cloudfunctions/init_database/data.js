// Mock数据配置中心
module.exports = {
  // 1. 门店表
  store: [
    { _id: 'store_001', name: '上海静安大悦城店', address: '静安大悦城北座4楼', phone: '021-88888888', status: 'open', createTime: new Date() },
    { _id: 'store_002', name: '上海徐家汇美罗城店', address: '美罗城3楼', phone: '021-99999999', status: 'open', createTime: new Date() }
  ],
  
  // 2. 角色表
  role: [
    { _id: 'admin', name: '总台管理', permissions: ['*'], desc: '系统超级管理员，拥有所有最高权限' },
    { _id: 'manager', name: '店长', permissions: ['store_manage', 'staff_manage', 'finance_view'], desc: '管理单个或多个门店的日常运营' },
    { _id: 'staff', name: '店员/技师', permissions: ['booking_view', 'order_verify'], desc: '负责接待顾客，核销订单，查看自己排班' },
    { _id: 'customer', name: '顾客', permissions: ['client_access'], desc: 'C端小程序端普通用户' }
  ],

  // 3. 会员等级配置表 (关联门店)
  member_level: [
    { _id: 'lv_001', storeId: 'store_001', name: '白银会员', threshold: 1000, discountRate: 0.95, isActive: true },
    { _id: 'lv_002', storeId: 'store_001', name: '黄金会员', threshold: 5000, discountRate: 0.88, isActive: true },
    { _id: 'lv_003', storeId: 'store_001', name: '黑金VIP', threshold: 10000, discountRate: 0.80, isActive: true }
  ],

  // 4. 轮播图配置表
  banner: [
    { _id: 'banner_001', storeId: 'store_001', type: 'home_hero', title: '探索指尖浪漫', subtitle: '2026 AW秋冬流行色上新', btnText: '立即探索', bgClass: 'bg-1', sort: 1, isActive: true },
    { _id: 'banner_002', storeId: 'store_001', type: 'home_hero', title: '精致女孩日常', subtitle: '皮肤管理新客体验', btnText: '即刻体验', bgClass: 'bg-2', sort: 2, isActive: true }
  ],

  // 5. 业务分类表
  category: [
    { _id: 'cat_nail', name: '美甲中心', icon: 'https://img.icons8.com/color/100/nail-polish.png', isActive: true },
    { _id: 'cat_lash', name: '美睫专区', icon: 'https://img.icons8.com/color/100/mascara.png', isActive: true },
    { _id: 'cat_skin', name: '皮肤管理', icon: 'https://img.icons8.com/color/100/spa-mask.png', isActive: false }
  ],

  // 6. 服务项目表
  service: [
    { _id: 'srv_001', categoryId: 'cat_nail', name: '法式婴儿白修甲', desc: '纯单色，含基础建构/跳色', price: 138, originalPrice: 238, coverImage: 'https://via.placeholder.com/160/FFF0F5/FFB3C6?text=Nail', duration: 60, isHot: true },
    { _id: 'srv_002', categoryId: 'cat_lash', name: '日式极简风美睫', desc: '自然浓密款', price: 198, originalPrice: 398, coverImage: 'https://via.placeholder.com/160/FFF0F5/FFB3C6?text=Lash', duration: 90, isHot: true }
  ],

  // 7. 零售商品表
  product: [
    { _id: 'prod_001', name: '高级护手霜', price: 88, stock: 100, images: ['https://via.placeholder.com/160/FFF0F5/FFB3C6?text=HandCream'] }
  ],

  // 8. 员工表
  staff: [
    { _id: 'staff_001', storeId: 'store_001', name: 'Amy', avatar: 'https://via.placeholder.com/260x180/FFF0F5/FFB3C6?text=Amy', title: '高级美甲师', role: 'staff', desc: '擅长日式极简、法式' },
    { _id: 'staff_002', storeId: 'store_001', name: 'Linda', avatar: 'https://via.placeholder.com/260x180/FFF0F5/FFB3C6?text=Linda', title: '店长', role: 'manager', desc: '静安店主理人' }
  ],

  // 9. 预约单表
  booking: [],

  // 10. 订单表
  order: [],

  // 11. 优惠券表
  coupon: [
    { _id: 'coup_001', name: '新客88元抵用券', type: 'deduct', threshold: 200, discount: 88, expiryDate: new Date(Date.now() + 30*24*60*60*1000) }
  ],

  // 12. 秀场社区表
  post: []
};
