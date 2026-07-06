Page({
  data: {
    keyword: '',
    members: [],
    stats: {
      total: 0,
      balance: 0,
      newMonth: 0
    },
    showDialog: false,
    targetUser: null,
    amount: ''
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    try {
      let q = {};
      if (this.data.keyword) {
        q = _.or([
          { phone: db.RegExp({ regexp: this.data.keyword, options: 'i' }) },
          { nickname: db.RegExp({ regexp: this.data.keyword, options: 'i' }) }
        ]);
      }
      
      const res = await db.collection('users').where(q).orderBy('createTime', 'desc').get();
      const members = res.data;
      
      // Calculate stats if not searching
      if (!this.data.keyword) {
        let totalBalance = 0;
        let newMonthCount = 0;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        members.forEach(m => {
          totalBalance += Number(m.balance) || 0;
          if (m.createTime && new Date(m.createTime) >= startOfMonth) {
            newMonthCount++;
          }
        });
        
        this.setData({
          stats: {
            total: members.length,
            balance: totalBalance,
            newMonth: newMonthCount
          }
        });
      }
      
      this.setData({ members });
    } catch (e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  },
  navToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/packageManager/pages/member_detail/index?id=${id}` });
  },
  onSearchChange(e) {
    this.setData({ keyword: e.detail });
  },
  onSearch() {
    this.loadData();
  },
  onTapRecharge(e) {
    const user = e.currentTarget.dataset.user;
    this.setData({
      targetUser: user,
      amount: '',
      showDialog: true
    });
  },
  onDialogClose() {
    this.setData({ showDialog: false, targetUser: null, amount: '' });
  },
  async onConfirmRecharge() {
    const amountNum = Number(this.data.amount);
    if (!this.data.amount || amountNum <= 0) {
      wx.showToast({ title: '请输入有效的充值金额', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '处理中' });
    try {
      const res = await wx.cloud.callFunction({
        name: 'updateUserBalance',
        data: {
          targetPhone: this.data.targetUser.phone,
          amount: amountNum,
          type: 'RECHARGE'
        }
      });
      wx.hideLoading();
      if (res.result && res.result.success) {
        wx.showToast({ title: '充值成功', icon: 'success' });
        this.setData({ showDialog: false });
        this.loadData(); // 刷新列表更新余额
      } else {
        wx.showToast({ title: res.result.msg || '充值失败', icon: 'none' });
      }
    } catch(err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '系统错误', icon: 'none' });
    }
  }
});