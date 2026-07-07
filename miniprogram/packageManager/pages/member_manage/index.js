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
    amount: '',
    giftAmount: '',
    giftVoucherTitle: '',
    giftVoucherCount: ''
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    try {
      let q = { role: 'customer' };
      if (this.data.keyword) {
        q = _.and([
          { role: 'customer' },
          _.or([
            { phone: db.RegExp({ regexp: this.data.keyword, options: 'i' }) },
            { nickname: db.RegExp({ regexp: this.data.keyword, options: 'i' }) }
          ])
        ]);
      }
      
      const res = await db.collection('users').where(q).orderBy('createTime', 'desc').get();
      const members = res.data.map(m => ({
        ...m,
        balance: m.balance !== undefined && m.balance !== null ? Number(m.balance).toFixed(2) : '0.00'
      }));
      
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
      giftAmount: '',
      giftVoucherTitle: '',
      giftVoucherCount: '',
      showDialog: true
    });
  },
  onDialogClose() {
    this.setData({ showDialog: false, targetUser: null, amount: '', giftAmount: '', giftVoucherTitle: '', giftVoucherCount: '' });
  },
  onAmountChange(e) {
    this.setData({ amount: e.detail });
  },
  onGiftAmountChange(e) {
    this.setData({ giftAmount: e.detail });
  },
  onGiftVoucherTitleChange(e) {
    this.setData({ giftVoucherTitle: e.detail });
  },
  onGiftVoucherCountChange(e) {
    this.setData({ giftVoucherCount: e.detail });
  },
  async onConfirmRecharge() {
    const amountNum = Number(this.data.amount);
    const giftNum = Number(this.data.giftAmount || 0);
    console.log('[DEBUG] 准备充值:', {
      phone: this.data.targetUser.phone,
      amount: amountNum,
      giftAmount: giftNum,
      giftVoucherTitle: this.data.giftVoucherTitle,
      giftVoucherCount: this.data.giftVoucherCount
    });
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
          giftAmount: giftNum,
          giftVoucherTitle: this.data.giftVoucherTitle,
          giftVoucherCount: this.data.giftVoucherCount,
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