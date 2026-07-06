Page({
  data: {
    wechatBound: true
  },
  bindWechat() {
    if (this.data.wechatBound) {
      wx.showToast({ title: '已绑定微信', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '绑定中' });
    setTimeout(() => {
      wx.hideLoading();
      this.setData({ wechatBound: true });
      wx.showToast({ title: '绑定成功', icon: 'success' });
    }, 1000);
  },
  goChangePassword() {
    wx.navigateTo({ url: '/packageCustomer/pages/change_password/index' });
  },
  deleteAccount() {
    wx.showModal({
      title: '注销账号',
      content: '注销后您的所有数据将被清空且无法恢复，是否确认？',
      confirmColor: '#ff2442',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '注销中' });
          setTimeout(() => {
            wx.hideLoading();
            wx.removeStorageSync('userInfo');
            wx.removeStorageSync('token');
            wx.showToast({ title: '账号已注销', icon: 'success' });
            
            const pages = getCurrentPages();
            if(pages.length > 2) {
              const userPage = pages[pages.length - 3];
              if(userPage.checkLoginStatus) userPage.checkLoginStatus();
            }
            
            setTimeout(() => {
              wx.switchTab({ url: '/pages/user/index' });
            }, 1000);
          }, 1500);
        }
      }
    });
  }
});
