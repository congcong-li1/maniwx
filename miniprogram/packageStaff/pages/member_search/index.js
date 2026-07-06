Page({
  data: {
    keyword: '',
    hasSearched: false,
    members: []
  },
  onChange(e) {
    this.setData({ keyword: e.detail });
  },
  onSearch() {
    if (!this.data.keyword) {
      wx.showToast({ title: '请输入关键字', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '查询中' });
    setTimeout(() => {
      wx.hideLoading();
      this.setData({
        hasSearched: true,
        members: [
          { id: 'm1', name: '王女士', phone: '138****8888', level: 'SVIP', balance: '1,200.00', visitCount: 15, lastVisit: '2026-06-20', avatar: 'https://via.placeholder.com/100/FFE4E1/FF69B4?text=W' }
        ]
      });
    }, 600);
  },
  bookForMember() {
    wx.navigateTo({ url: '/packageStaff/pages/phone_booking/index' });
  }
});