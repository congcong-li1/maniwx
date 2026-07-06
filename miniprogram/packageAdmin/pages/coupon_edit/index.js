Page({
  data: {
    couponName: '',
    type: '满减',
    amount: '',
    threshold: '',
    stock: '',
    limitPerUser: '1',
    expireDate: '',
    isActive: true
  },
  goBack() {
    wx.navigateBack();
  },
  onNameChange(e) { this.setData({ couponName: e.detail }); },
  onAmountChange(e) { this.setData({ amount: e.detail }); },
  onThresholdChange(e) { this.setData({ threshold: e.detail }); },
  onStockChange(e) { this.setData({ stock: e.detail }); },
  onActiveChange(e) { this.setData({ isActive: e.detail }); },
  
  chooseType() {
    wx.showActionSheet({
      itemList: ['满减券', '无门槛直降券'],
      success: (res) => {
        this.setData({ type: res.tapIndex === 0 ? '满减' : '直降' });
      }
    });
  },
  chooseLimit() {
    wx.showActionSheet({
      itemList: ['1 张', '2 张', '3 张', '无限制'],
      success: (res) => {
        const limits = ['1', '2', '3', '无限制'];
        this.setData({ limitPerUser: limits[res.tapIndex] });
      }
    });
  },
  chooseDate() {
    // 模拟日期选择
    wx.showToast({ title: '调用原生日期选择器', icon: 'none' });
    this.setData({ expireDate: '2026-12-31' });
  },
  saveCoupon() {
    if (!this.data.couponName || !this.data.amount) {
      wx.showToast({ title: '请填写面额及名称', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '正在发布' });
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    }, 1000);
  }
});
