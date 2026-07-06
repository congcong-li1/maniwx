Page({
  data: {
    phone: '',
    name: '',
    service: '',
    staff: '',
    date: ''
  },
  goBack() {
    wx.navigateBack();
  },
  onPhoneChange(e) { this.setData({ phone: e.detail }); },
  onNameChange(e) { this.setData({ name: e.detail }); },
  checkMember() {
    if (this.data.phone.length !== 11) {
      wx.showToast({ title: '请输入正确手机号', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '查询中' });
    setTimeout(() => {
      wx.hideLoading();
      this.setData({ name: '系统匹配: 王女士(VIP)' });
    }, 500);
  },
  chooseService() {
    wx.showActionSheet({
      itemList: ['深层清洁补水', '日式美甲', '精雕洗剪吹'],
      success: (res) => {
        const list = ['深层清洁补水', '日式美甲', '精雕洗剪吹'];
        this.setData({ service: list[res.tapIndex] });
      }
    });
  },
  chooseStaff() {
    wx.showActionSheet({
      itemList: ['Tony (总监)', 'Kevin (发型师)', '不指定'],
      success: (res) => {
        const list = ['Tony (总监)', 'Kevin (发型师)', '不指定'];
        this.setData({ staff: list[res.tapIndex] });
      }
    });
  },
  chooseDate() {
    this.setData({ date: '2026-06-26 14:30' });
    wx.showToast({ title: '模拟时间选择', icon: 'none' });
  },
  submitBooking() {
    if (!this.data.phone || !this.data.service || !this.data.date) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '提交中' });
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({ title: '代客预约成功', icon: 'success' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    }, 1000);
  }
});