Page({
  data: {
    balance: '0.00',
    selectedPlan: 2,
    payAmount: 500,
    plans: [
      { id: 1, price: 300, give: 30 },
      { id: 2, price: 500, give: 60 },
      { id: 3, price: 1000, give: 150 },
      { id: 4, price: 2000, give: 400 },
      { id: 5, price: 5000, give: 1200 },
      { id: 6, price: 10000, give: 3000 }
    ]
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.balance) {
      this.setData({ balance: userInfo.balance });
    }
  },
  goBack() {
    wx.navigateBack();
  },
  onSelectPlan(e) {
    const id = e.currentTarget.dataset.id;
    const plan = this.data.plans.find(p => p.id === id);
    this.setData({
      selectedPlan: id,
      payAmount: plan.price
    });
  },
  onRecharge() {
    wx.showLoading({ title: '拉起支付...' });
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({ title: '充值成功', icon: 'success' });
      // 模拟增加余额
      const userInfo = wx.getStorageSync('userInfo') || {};
      const oldBalance = parseFloat(userInfo.balance || 0);
      const addAmount = this.data.payAmount;
      const giveAmount = this.data.plans.find(p => p.id === this.data.selectedPlan).give || 0;
      
      userInfo.balance = (oldBalance + addAmount + giveAmount).toFixed(2);
      wx.setStorageSync('userInfo', userInfo);
      
      this.setData({ balance: userInfo.balance });
      
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }, 1000);
  }
});