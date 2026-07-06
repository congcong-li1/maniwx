Page({
  data: {
    currentTab: 'all',
    allOrders: [],
    filteredOrders: [],
    showCodeDialog: false,
    currentVerifyCode: ''
  },
  onLoad(options) {
    const type = options.type || 'all';
    this.setData({ currentTab: type });
  },
  onShow() {
    this.fetchOrders();
  },
  async fetchOrders() {
    if (!wx.cloud) return;
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.phone) return;

    wx.showLoading({ title: '加载中' });
    const db = wx.cloud.database();
    try {
      const res = await db.collection('order')
        .where({ userPhone: userInfo.phone })
        .orderBy('createTime', 'desc')
        .get();
        
      const storeRes = await db.collection('store').get();
      const storeMap = {};
      storeRes.data.forEach(s => storeMap[s._id] = s.name);
      
      const orders = res.data.map(o => {
        let statusDesc = '未知';
        let statusClass = '';
        if (o.status === 'UNPAID') { statusDesc = '待付款'; statusClass = 'status-unpaid'; }
        else if (o.status === 'PENDING_SERVICE') { statusDesc = '待服务'; statusClass = 'status-pending'; }
        else if (o.status === 'COMPLETED') { statusDesc = '已完成'; statusClass = 'status-done'; }
        else if (o.status === 'CANCELLED') { statusDesc = '已取消'; statusClass = 'status-cancel'; }

        let goods = o.goods || [];
        if (!goods || goods.length === 0) {
          goods = [{
            id: o._id + '_item',
            name: o.itemName || '服务预约',
            sku: '技师: ' + (o.techName || '到店安排') + ' | 预约: ' + (o.bookingDate || '') + ' ' + (o.bookingTime || ''),
            price: o.amount ? o.amount.toFixed(2) : '0.00',
            count: 1,
            image: 'https://via.placeholder.com/160/FFF0F5/FFB3C6?text=服务'
          }];
        }

        // calculate totalCount
        let totalCount = 0;
        if (goods && goods.length) {
          totalCount = goods.reduce((sum, g) => sum + (g.count || 1), 0);
        }

        let storeName = '美丽门店';
        if (o.storeId && storeMap[o.storeId] && storeMap[o.storeId].trim()) {
          storeName = storeMap[o.storeId];
        }

        return {
          id: o._id,
          storeName: storeName,
          status: o.status === 'UNPAID' ? 'unpaid' : (o.status === 'PENDING_SERVICE' ? 'pending' : (o.status === 'COMPLETED' ? 'done' : o.status)),
          statusDesc,
          statusClass,
          totalCount,
          totalPrice: o.amount ? o.amount.toFixed(2) : '0.00',
          goods: goods
        };
      });

      this.setData({ allOrders: orders });
      this.filterOrders(this.data.currentTab);
    } catch(e) {
      console.error(e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },
  goBack() {
    wx.navigateBack();
  },
  switchTab(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentTab: type });
    this.filterOrders(type);
  },
  filterOrders(type) {
    const all = this.data.allOrders;
    if (type === 'all') {
      this.setData({ filteredOrders: all });
    } else {
      this.setData({ filteredOrders: all.filter(o => o.status === type) });
    }
  },
  onShowVerifyCode(e) {
    const id = e.currentTarget.dataset.id;
    // 取订单号后6位作为简单核销码
    const code = id.slice(-6).toUpperCase();
    this.setData({ 
      currentVerifyCode: code,
      showCodeDialog: true 
    });
  },
  onCodeClose() {
    this.setData({ showCodeDialog: false });
  }
});