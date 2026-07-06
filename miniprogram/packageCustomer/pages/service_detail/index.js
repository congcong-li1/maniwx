Page({
  data: {
    serviceId: '',
    service: {
      _id: '',
      name: '加载中...',
      desc: '',
      price: '0',
      oldPrice: '',
      duration: 0,
      image: 'https://via.placeholder.com/750x500/FFF0F5/FFB3C6?text=Loading'
    }
  },
  onLoad(options) {
    if (options.id) {
      this.setData({ serviceId: options.id });
      this.fetchServiceDetail(options.id);
    }
  },
  async fetchServiceDetail(id) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    wx.showLoading({ title: '加载中' });
    try {
      const res = await db.collection('service').doc(id).get();
      if (res.data) {
        this.setData({ service: res.data });
      }
    } catch (e) {
      console.error(e);
      wx.showToast({ title: '获取服务失败', icon: 'none' });
    }
    wx.hideLoading();
  },
  goBookTime() {
    // 模式一：选定服务后去选技师与时间
    wx.navigateTo({
      url: `/packageCustomer/pages/booking_time/index?serviceId=${this.data.serviceId}`
    });
  }
});