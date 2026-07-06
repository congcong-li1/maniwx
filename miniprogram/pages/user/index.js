const app = getApp();

Page({
  data: {
    isLogin: false,
    userInfo: {},
    role: 'customer', // customer, staff, manager, admin
    roleName: '顾客',
    orderCount: {
      pending: 0,
      unpaid: 0
    }
  },
  onShow() {
    this.checkLoginStatus();
  },
  async checkLoginStatus() {
    let userInfo = wx.getStorageSync('userInfo');
    let isLogin = wx.getStorageSync('isLogin');
    
    if (isLogin && userInfo) {
      this.setData({
        isLogin: true,
        userInfo,
        role: userInfo.role || 'customer'
      });
      this.updateRoleName(this.data.role);
      await this.fetchUserAssets(userInfo.phone);
      await this.fetchOrderCount(userInfo.phone);
    } else {
      this.setData({
        isLogin: false,
        userInfo: {},
        role: 'customer'
      });
    }
  },
  async fetchUserAssets(phone) {
    if (!wx.cloud || !phone) return;
    const db = wx.cloud.database();
    try {
      const res = await db.collection('users').where({ phone }).get();
      if (res.data.length > 0) {
        const userData = res.data[0];
        this.setData({
          'userInfo.balance': userData.balance || '0.00',
          'userInfo.vipLevel': userData.level || '会员'
        });
        // 顺便更新本地缓存
        let localUser = wx.getStorageSync('userInfo') || {};
        localUser.balance = userData.balance;
        wx.setStorageSync('userInfo', localUser);
      }
    } catch (e) {
      console.error(e);
    }
  },
  async fetchOrderCount(phone) {
    if (!wx.cloud || !phone) return;
    const db = wx.cloud.database();
    try {
      const pendingRes = await db.collection('order').where({ userPhone: phone, status: 'PENDING_SERVICE' }).count();
      const unpaidRes = await db.collection('order').where({ userPhone: phone, status: 'UNPAID' }).count();
      this.setData({
        'orderCount.pending': pendingRes.total,
        'orderCount.unpaid': unpaidRes.total
      });
    } catch (e) {
      console.error(e);
    }
  },
  updateRoleName(role) {
    const map = {
      customer: '顾客',
      staff: '员工',
      manager: '店长',
      admin: '管理员'
    };
    this.setData({ roleName: map[role] });
  },
  goLogin() {
    wx.navigateTo({ url: '/pages/login/index' });
  },
  goSettings() {
    wx.navigateTo({ url: '/packageCustomer/pages/settings/index' });
  },
  goRecharge() {
    wx.navigateTo({ url: '/packageCustomer/pages/recharge/index' });
  },
  goOrderList(e) {
    const type = e.currentTarget.dataset.type;
    wx.navigateTo({ url: `/packageCustomer/pages/order_list/index?type=${type}` });
  },
  switchRole() {
    const { role } = this.data;
    if (role === 'staff') {
      wx.navigateTo({ url: '/packageStaff/pages/workbench/index' });
    } else if (role === 'manager') {
      wx.navigateTo({ url: '/packageManager/pages/workbench/index' });
    } else if (role === 'admin') {
      wx.navigateTo({ url: '/packageAdmin/pages/workbench/index' });
    }
  },
  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('isLogin');
          this.setData({ isLogin: false, userInfo: {}, role: 'customer' });
        }
      }
    });
  }
});
