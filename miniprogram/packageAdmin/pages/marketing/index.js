Page({
  data: {
    activeTab: 0
  },
  goBack() {
    wx.navigateBack();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.index });
  },
  navTo(e) {
    const type = e.currentTarget.dataset.type;
    wx.showToast({ title: '开发中: ' + type, icon: 'none' });
  },
  stopAct() {
    wx.showModal({
      title: '确认停止',
      content: '停止后用户将无法参与此活动，是否继续？',
      success(res) {
        if (res.confirm) {
          wx.showToast({ title: '已停止' });
        }
      }
    });
  },
  editAct() {
    wx.showToast({ title: '管理活动', icon: 'none' });
  },
  createAct() {
    wx.showActionSheet({
      itemList: ['建拼团', '秒杀活动'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.navigateTo({ url: '/packageAdmin/pages/group_edit/index' });
        } else if (res.tapIndex === 1) {
          wx.navigateTo({ url: '/packageAdmin/pages/seckill_edit/index' });
        }
      }
    });
  }
});