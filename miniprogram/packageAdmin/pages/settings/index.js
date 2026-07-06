Page({
  data: {
    settingId: '',
    settings: {
      name: '南山美业',
      phone: '400-123-4567',
      refund: '提前24h免费退',
      pointRatio: '100',
      newUserPoint: '500',
      levelRule: '消费满1000升VIP'
    },
    showEditDialog: false,
    editTitle: '',
    editField: '',
    editValue: ''
  },
  onLoad() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '加载中' });
    try {
      const db = wx.cloud.database();
      const res = await db.collection('setting').get();
      if (res.data.length > 0) {
        this.setData({
          settingId: res.data[0]._id,
          settings: res.data[0]
        });
      }
    } catch (e) {
      console.error(e);
    }
    wx.hideLoading();
  },
  goBack() {
    wx.navigateBack();
  },
  editField(e) {
    const { field, title } = e.currentTarget.dataset;
    this.setData({
      showEditDialog: true,
      editTitle: title,
      editField: field,
      editValue: this.data.settings[field] || ''
    });
  },
  navTo(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({ url });
  },
  onEditValueChange(e) {
    this.setData({ editValue: e.detail });
  },
  onDialogClose() {
    this.setData({ showEditDialog: false });
  },
  async onDialogConfirm() {
    const { editField, editValue, settings, settingId } = this.data;
    settings[editField] = editValue;
    
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const db = wx.cloud.database();
      if (settingId) {
        await db.collection('setting').doc(settingId).update({
          data: { [editField]: editValue }
        });
      } else {
        const res = await db.collection('setting').add({ data: settings });
        this.setData({ settingId: res._id });
      }
      this.setData({ settings });
      wx.hideLoading();
      wx.showToast({ title: '修改成功', icon: 'success' });
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '修改失败', icon: 'none' });
    }
  },
  logout() {
    wx.showModal({
      title: '确认退出',
      content: '退出登录后将返回首页',
      success: (res) => {
        if (res.confirm) {
          wx.reLaunch({ url: '/pages/login/index' });
        }
      }
    });
  }
});