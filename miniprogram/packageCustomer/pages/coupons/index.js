Page({
  data: {
    currentTab: 'unused',
    allCoupons: [
      { id: 'c1', name: '新人专享代金券', amount: '50', minPoint: '100', expireTime: '2026-12-31', desc: '全场通用（除特价商品）', status: 'unused' },
      { id: 'c2', name: '美甲项目立减券', amount: '20', minPoint: '99', expireTime: '2026-08-01', desc: '限指定美甲项目可用', status: 'unused' },
      { id: 'c3', name: '商城满减券', amount: '10', minPoint: '59', expireTime: '2026-01-01', desc: '仅限商城实物商品', status: 'used' }
    ],
    filteredCoupons: []
  },
  onLoad() {
    this.filterCoupons(this.data.currentTab);
  },
  goBack() {
    wx.navigateBack();
  },
  switchTab(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentTab: type });
    this.filterCoupons(type);
  },
  filterCoupons(type) {
    const all = this.data.allCoupons;
    if (type === 'unused') {
      this.setData({ filteredCoupons: all.filter(c => c.status === 'unused') });
    } else {
      this.setData({ filteredCoupons: all.filter(c => c.status !== 'unused') });
    }
  },
  goUse() {
    wx.switchTab({
      url: '/pages/booking/index'
    });
  }
});