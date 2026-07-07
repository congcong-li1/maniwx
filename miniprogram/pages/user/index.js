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
    },
    voucherCount: 0,
    hasAdminBackup: false,
    showUserSwitchDialog: false,
    switchUserPhone: ''
  },
  onShow() {
    this.checkLoginStatus();
  },
  async checkLoginStatus() {
    let userInfo = wx.getStorageSync('userInfo');
    let isLogin = wx.getStorageSync('isLogin');
    let adminUserInfo = wx.getStorageSync('adminUserInfo');
    
    if (isLogin && userInfo) {
      const activeRole = wx.getStorageSync('tempRole') || userInfo.role || 'customer';
      this.setData({
        isLogin: true,
        userInfo,
        role: activeRole,
        hasAdminBackup: !!adminUserInfo
      });
      this.updateRoleName(activeRole);
      await this.fetchUserAssets(userInfo._id);
      await this.fetchOrderCount(userInfo.phone);
    } else {
      this.setData({
        isLogin: false,
        userInfo: {},
        role: 'customer'
      });
    }
  },
  async fetchUserAssets(userId) {
    if (!wx.cloud || !userId) return;
    const db = wx.cloud.database();
    try {
      const res = await db.collection('users').doc(userId).get();
      if (res.data) {
        const userData = res.data;
        this.setData({
          'userInfo.balance': userData.balance || '0.00',
          'userInfo.vipLevel': userData.level || '会员'
        });
        // 顺便更新本地缓存
        let localUser = wx.getStorageSync('userInfo') || {};
        localUser.balance = userData.balance;
        wx.setStorageSync('userInfo', localUser);

        // Fetch vouchers count
        const voucherRes = await db.collection('user_vouchers').where({
          userId: userId,
          status: 'unused'
        }).count();
        
        this.setData({
          voucherCount: voucherRes.total
        });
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
  goVoucherList() {
    wx.navigateTo({ url: '/packageCustomer/pages/coupons/index' });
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
          wx.removeStorageSync('tempRole'); // clear temp role on logout
          wx.removeStorageSync('adminUserInfo');
          this.setData({ isLogin: false, userInfo: {}, role: 'customer', hasAdminBackup: false });
        }
      }
    });
  },
  async showAdminUserSwitch() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '拉取用户中...' });
    try {
      const db = wx.cloud.database();
      // 获取排名前几的测试用户
      const res = await db.collection('users').limit(5).get();
      wx.hideLoading();
      
      const userList = res.data;
      const itemList = userList.map(u => `${u.nickname || '用户'} (${u.phone || '无手机号'}) - ${u.role}`);
      itemList.push('手动输入手机号');
      
      wx.showActionSheet({
        itemList: itemList,
        success: (actionRes) => {
          const index = actionRes.tapIndex;
          if (index === userList.length) {
            this.setData({
              showUserSwitchDialog: true,
              switchUserPhone: ''
            });
          } else {
            const targetUser = userList[index];
            this.switchActiveUser(targetUser);
          }
        }
      });
    } catch(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '拉取用户失败', icon: 'none' });
    }
  },
  switchActiveUser(targetUser) {
    const currentUser = wx.getStorageSync('userInfo');
    // 如果当前是真实的管理员且没备份过，备份起来
    if (currentUser && currentUser.role === 'admin' && !wx.getStorageSync('adminUserInfo')) {
      wx.setStorageSync('adminUserInfo', currentUser);
    }
    
    wx.setStorageSync('userInfo', targetUser);
    wx.setStorageSync('isLogin', true);
    wx.removeStorageSync('tempRole');
    wx.showToast({ title: `已切换为: ${targetUser.nickname || '测试用户'}`, icon: 'success' });
    this.checkLoginStatus();
  },
  restoreAdminUser() {
    const adminUser = wx.getStorageSync('adminUserInfo');
    if (adminUser) {
      wx.setStorageSync('userInfo', adminUser);
      wx.removeStorageSync('adminUserInfo');
      wx.removeStorageSync('tempRole');
      wx.showToast({ title: '已切回管理员', icon: 'success' });
      this.checkLoginStatus();
    }
  },
  onUserSwitchClose() {
    this.setData({ showUserSwitchDialog: false, switchUserPhone: '' });
  },
  async onUserSwitchConfirm() {
    const phone = this.data.switchUserPhone.trim();
    if (!phone) {
      wx.showToast({ title: '请输入手机号', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '查询中...' });
    try {
      const db = wx.cloud.database();
      const res = await db.collection('users').where({ phone }).get();
      wx.hideLoading();
      if (res.data.length > 0) {
        this.switchActiveUser(res.data[0]);
        this.setData({ showUserSwitchDialog: false });
      } else {
        wx.showToast({ title: '未找到该手机号的用户', icon: 'none' });
      }
    } catch(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '查询失败', icon: 'none' });
    }
  }
});
