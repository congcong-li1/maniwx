Page({
  goHome() {
    wx.switchTab({
      url: '/pages/home/index'
    });
  },
  goOrderList() {
    wx.redirectTo({
      url: '/packageCustomer/pages/order_list/index?type=all'
    });
  }
});