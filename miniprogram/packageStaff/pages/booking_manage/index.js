Page({
  data: {
    activeTab: 0,
    pendingBookings: [
      { id: 'b1', date: '今天', time: '14:30 - 15:30', name: '刘女士', phone: '138****1111', avatar: 'https://via.placeholder.com/80/FFE4E1/FF69B4?text=L', serviceName: '深层清洁补水套餐', room: 'VIP 201' },
      { id: 'b2', date: '今天', time: '16:00 - 17:00', name: '王先生', phone: '139****2222', avatar: 'https://via.placeholder.com/80/E6E6FA/9370DB?text=W', serviceName: '总监设计剪发', room: '工位 05' },
      { id: 'b3', date: '明天', time: '10:00 - 11:30', name: '赵小姐', phone: '137****3333', avatar: 'https://via.placeholder.com/80/F0FFF0/3CB371?text=Z', serviceName: '法式美甲', room: '美甲区 A区' }
    ],
    servedBookings: [
      { id: 'b4', date: '昨天', time: '11:00 - 12:00', name: '陈先生', phone: '136****4444', avatar: 'https://via.placeholder.com/80/FFF0F5/C71585?text=C', serviceName: '男士精修', room: '工位 05' }
    ]
  },
  goBack() {
    wx.navigateBack();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.index });
  },
  callCustomer(e) {
    wx.showActionSheet({
      itemList: ['呼叫号码'],
      success: () => {
        wx.showToast({ title: '正在拨打', icon: 'none' });
      }
    });
  },
  cancelBooking() {
    wx.showModal({
      title: '提示',
      content: '是否确认取消该预约？',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '已取消' });
        }
      }
    });
  },
  startService() {
    wx.showLoading({ title: '加载中' });
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({ title: '服务已开始', icon: 'success' });
    }, 800);
  }
});