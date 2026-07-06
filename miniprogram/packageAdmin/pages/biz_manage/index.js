Page({
  data: {
    bizLines: []
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const res = await db.collection('category').where({ storeId }).orderBy('sort', 'asc').get();
      this.setData({ bizLines: res.data });
    } catch (e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  },
  addBiz() {
    wx.navigateTo({
      url: '/packageAdmin/pages/biz_edit/index'
    });
  },
  editBiz(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageAdmin/pages/biz_edit/index?id=${id}`
    });
  },
  async onSwitchChange(e) {
    const id = e.currentTarget.dataset.id;
    const value = e.detail;
    
    const db = wx.cloud.database();
    try {
      await db.collection('category').doc(id).update({
        data: { isActive: value }
      });
      this.loadData();
      wx.showToast({ title: value ? '已开启' : '已关闭', icon: 'none' });
    } catch(err) {
      console.error(err);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});