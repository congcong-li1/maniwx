Page({
  data: {
    cacheSize: '12.5MB',
    isLogin: false
  },
  onLoad() {
    this.checkLoginStatus();
  },
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    this.setData({
      isLogin: !!userInfo
    });
  },
  clearCache() {
    wx.showLoading({ title: '清理中...' });
    setTimeout(() => {
      wx.hideLoading();
      this.setData({ cacheSize: '0MB' });
      wx.showToast({ title: '清理完成', icon: 'success' });
    }, 800);
  },
  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('userInfo');
          wx.removeStorageSync('token');
          wx.showToast({ title: '已退出', icon: 'success' });
          this.setData({ isLogin: false });
          // Notify previous page to refresh
          const pages = getCurrentPages();
          if(pages.length > 1) {
            const prePage = pages[pages.length - 2];
            if(prePage.checkLoginStatus) prePage.checkLoginStatus();
          }
          setTimeout(() => {
            wx.navigateBack();
          }, 1000);
        }
      }
    });
  }
});
