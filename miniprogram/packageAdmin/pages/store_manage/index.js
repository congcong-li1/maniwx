Page({
  data: {
    stores: [],
    keyword: ''
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      let q = {};
      if (this.data.keyword) {
        q.name = db.RegExp({ regexp: this.data.keyword, options: 'i' });
      }
      const res = await db.collection('store').where(q).get();
      // map status for UI
      const stores = res.data.map(store => ({
        ...store,
        status: store.isOpen ? '营业中' : '休息中'
      }));
      this.setData({ stores });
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
  addStore() {
    wx.navigateTo({
      url: '/packageAdmin/pages/store_edit/index'
    });
  },
  editStore(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageAdmin/pages/store_edit/index?id=${id}`
    });
  }
});