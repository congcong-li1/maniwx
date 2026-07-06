Page({
  data: {
    keyword: '',
    users: [],
    showDialog: false,
    targetUser: null,
    amount: ''
  },
  onLoad() {
    this.fetchUsers();
  },
  fetchUsers() {
    wx.showLoading({ title: '加载中' });
    const db = wx.cloud.database();
    const _ = db.command;
    let query = db.collection('users');
    
    if (this.data.keyword) {
      // 简单支持手机号精确搜索或模糊搜索 (如果数据少，模糊可以靠前端，但这里做数据库查询)
      // 小程序云开发支持正则搜索，这里假设输入的是手机号或名字
      query = query.where(_.or([
        { phone: db.RegExp({ regexp: this.data.keyword, options: 'i' }) },
        { nickname: db.RegExp({ regexp: this.data.keyword, options: 'i' }) }
      ]));
    }
    
    query.get().then(res => {
      wx.hideLoading();
      this.setData({ users: res.data });
    }).catch(err => {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },
  onSearch() {
    this.fetchUsers();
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
      // 保持弹窗打开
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
        this.fetchUsers(); // 刷新列表更新余额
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
