Page({
  data: {
    bookingMode: 'service', // service | tech
    activeCategory: '',
    categories: [],
    services: [],
    techs: []
  },
  onLoad(options) {
    if (options.biz) {
      this.setData({ activeCategory: options.biz });
    }
  },
  onShow() {
    this.fetchData();
  },
  async fetchData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      // Fetch categories
      const catRes = await db.collection('category').where({ isActive: true, storeId }).get();
      const categories = catRes.data;
      this.setData({ categories });
      
      let currentActive = this.data.activeCategory;
      if (!currentActive && categories.length > 0) {
        currentActive = categories[0]._id;
        this.setData({ activeCategory: currentActive });
      }
      
      if (currentActive) {
        this.fetchServices(currentActive);
      }
      
      // Fetch techs
      const techQuery = { role: 'staff' };
      if (storeId) techQuery.storeId = storeId;
      const techRes = await db.collection('users').where(techQuery).get();
      this.setData({ techs: techRes.data });
      
    } catch (e) {
      console.error(e);
    }
  },
  async fetchServices(categoryId) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId');
      const query = { categoryId, isOnline: true };
      if (storeId) query.storeId = storeId;
      
      const srvRes = await db.collection('service').where(query).get();
      this.setData({ services: srvRes.data });
    } catch (e) {
      console.error(e);
    }
  },
  onModeChange(e) {
    this.setData({ bookingMode: e.detail.name });
  },
  onCategoryClick(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ activeCategory: id });
    this.fetchServices(id);
  },
  goServiceDetail(e) {
    wx.navigateTo({ url: `/packageCustomer/pages/service_detail/index?id=${e.currentTarget.dataset.id}` });
  },
  goTechDetail(e) {
    wx.navigateTo({ url: `/packageCustomer/pages/booking_time/index?techId=${e.currentTarget.dataset.id}` });
  }
});
