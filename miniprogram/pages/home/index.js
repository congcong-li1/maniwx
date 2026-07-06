Page({
  data: {
    currentStore: { name: '加载中...', address: '' },
    storeActions: [],
    showStorePicker: false,
    banners: [],
    menus: [],
    services: [],
    techs: []
  },
  onLoad() {
    this.fetchData();
  },
  onShow() {
    // Check if there are dynamic banners set from admin
    const customBanners = wx.getStorageSync('homeBanners');
    if (customBanners && customBanners.length > 0) {
      this.setData({ banners: customBanners });
    }
  },
  async fetchData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    wx.showLoading({ title: '加载中' });
    try {
      // 0. Fetch stores for picker
      const allStoresRes = await db.collection('store').get();
      const allStores = allStoresRes.data;
      const actions = allStores.map(s => ({ name: s.name, id: s._id }));
      this.setData({ storeActions: actions });

      let storeId = wx.getStorageSync('currentStoreId');
      
      // 0. 获取当前门店信息
      if (storeId) {
        const currentStore = allStores.find(s => s._id === storeId);
        if (currentStore) this.setData({ currentStore });
      } else if (allStores.length > 0) {
        storeId = allStores[0]._id;
        this.setData({ currentStore: allStores[0] });
        wx.setStorageSync('currentStoreId', storeId);
      }

      // 1. 获取动态轮播图 (按门店过滤)
      const bannerRes = await db.collection('banner').where({ isActive: true, storeId }).orderBy('sort', 'asc').get();
      // 2. 获取业务分类 (金刚区 - 按门店过滤)
      const catRes = await db.collection('category').where({ isActive: true, storeId }).get();
      // 3. 获取技师列表 (按门店过滤)
      const techRes = await db.collection('users').where({ role: 'staff', storeId }).get();

      this.setData({
        banners: bannerRes.data.length > 0 ? bannerRes.data : this.data.banners,
        menus: catRes.data.length > 0 ? catRes.data.map(c => ({
          ...c, text: c.name, url: `/pages/booking/index?biz=${c._id}`
        })) : this.data.menus,
        techs: techRes.data.length > 0 ? techRes.data : this.data.techs,
      });

      await this.fetchServices();

    } catch (err) {
      console.error(err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
    wx.hideLoading();
  },
  async fetchServices() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const srvRes = await db.collection('service').where({ isPopular: true, storeId }).get();
      this.setData({ services: srvRes.data });
    } catch (e) {
      console.error(e);
    }
  },
  goMenu(e) {
    const url = e.currentTarget.dataset.url;
    if (url.startsWith('/pages/booking') || url.startsWith('/pages/user')) {
      wx.switchTab({ url });
    } else {
      wx.navigateTo({ url });
    }
  },
  goBooking() {
    wx.switchTab({ url: '/pages/booking/index' });
  },
  goServiceDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageCustomer/pages/service_detail/index?id=${id}`
    });
  },
  goTechDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageCustomer/pages/tech_detail/index?id=${id}`
    });
  },
  showStorePicker() {
    this.setData({ showStorePicker: true });
  },
  onCloseStorePicker() {
    this.setData({ showStorePicker: false });
  },
  onSelectStore(e) {
    const selected = e.detail;
    wx.setStorageSync('currentStoreId', selected.id);
    this.setData({ showStorePicker: false });
    this.fetchData();
  }
});
