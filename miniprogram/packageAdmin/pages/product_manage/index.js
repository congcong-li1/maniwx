Page({
  data: {
    activeTab: 'online',
    keyword: '',
    products: [],
    counts: { online: 0, soldout: 0, offline: 0 }
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      let baseQ = { storeId };
      if (this.data.keyword) {
        baseQ.name = db.RegExp({ regexp: this.data.keyword, options: 'i' });
      }

      // Query for counts
      const [onlineRes, soldoutRes, offlineRes] = await Promise.all([
        db.collection('product').where({ ...baseQ, isOnline: true, stock: _.gt(0) }).count(),
        db.collection('product').where({ ...baseQ, isOnline: true, stock: _.lte(0) }).count(),
        db.collection('product').where({ ...baseQ, isOnline: false }).count()
      ]);

      this.setData({
        counts: {
          online: onlineRes.total,
          soldout: soldoutRes.total,
          offline: offlineRes.total
        }
      });

      // Query for current tab
      let listQ = { ...baseQ };
      if (this.data.activeTab === 'online') {
        listQ.isOnline = true;
        listQ.stock = _.gt(0);
      } else if (this.data.activeTab === 'soldout') {
        listQ.isOnline = true;
        listQ.stock = _.lte(0);
      } else {
        listQ.isOnline = false;
      }

      const res = await db.collection('product').where(listQ).orderBy('createTime', 'desc').get();
      this.setData({ products: res.data });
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
  onTabChange(e) {
    this.setData({ activeTab: e.detail.name });
    this.loadData();
  },
  addProduct() {
    wx.navigateTo({
      url: '/packageAdmin/pages/product_edit/index'
    });
  },
  editProduct(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageAdmin/pages/product_edit/index?id=${id}`
    });
  },
  async toggleOnline(e) {
    const id = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p._id === id);
    if (!product) return;
    
    wx.showLoading({ title: '操作中' });
    try {
      const db = wx.cloud.database();
      await db.collection('product').doc(id).update({
        data: { isOnline: !product.isOnline }
      });
      wx.hideLoading();
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.loadData();
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});