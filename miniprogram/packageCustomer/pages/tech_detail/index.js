Page({
  data: {
    techId: ''
  },
  onLoad(options) {
    if (options.id) {
      this.setData({ techId: options.id });
    }
  },
  goBook() {
    wx.switchTab({ url: '/pages/booking/index' });
  }
});
