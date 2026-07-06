Page({
  data: {
    keyword: '',
    bizOption: 0,
    bizList: [
      { text: '全部业务', value: 0 },
      { text: '美甲', value: 1 },
      { text: '美睫', value: 2 },
      { text: '皮肤管理', value: 3 }
    ],
    statusOption: 0,
    statusList: [
      { text: '全部状态', value: 0 },
      { text: '已上架', value: 1 },
      { text: '已下架', value: 2 }
    ],
    services: []
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      let q = { storeId };
      
      if (this.data.keyword) {
        q.name = db.RegExp({ regexp: this.data.keyword, options: 'i' });
      }
      if (this.data.bizOption !== 0) {
        const bizItem = this.data.bizList.find(b => b.value === this.data.bizOption);
        if (bizItem) q.bizName = bizItem.text;
      }
      if (this.data.statusOption === 1) q.isOnline = true;
      if (this.data.statusOption === 2) q.isOnline = false;

      const res = await db.collection('service').where(q).get();
      this.setData({ services: res.data });
    } catch (e) {
      console.error(e);
    }
  },
  onSearchChange(e) {
    this.setData({ keyword: e.detail.value });
    this.loadData();
  },
  goBack() {
    wx.navigateBack();
  },
  addService() {
    wx.navigateTo({
      url: '/packageAdmin/pages/service_edit/index'
    });
  },
  editService(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageAdmin/pages/service_edit/index?id=${id}`
    });
  },
  async toggleOnline(e) {
    const id = e.currentTarget.dataset.id;
    const isOnline = e.detail;
    
    wx.showLoading({ title: '更新中', mask: true });
    try {
      const db = wx.cloud.database();
      await db.collection('service').doc(id).update({
        data: { isOnline }
      });
      wx.hideLoading();
      wx.showToast({ title: isOnline ? '已上架' : '已下架', icon: 'none' });
      this.loadData();
    } catch(err) {
      wx.hideLoading();
      wx.showToast({ title: '更新失败', icon: 'none' });
    }
  },
  onBizChange(e) {
    this.setData({ bizOption: e.detail });
    this.loadData();
  },
  onStatusChange(e) {
    this.setData({ statusOption: e.detail });
    this.loadData();
  }
});