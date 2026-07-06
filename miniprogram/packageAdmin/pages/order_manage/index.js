const STATUS_MAP = {
  'PENDING_PAY': '待支付',
  'PENDING_SERVICE': '待服务',
  'COMPLETED': '已完成',
  'REFUNDING': '退款中',
  'REFUNDED': '已退款',
  'CANCELLED': '已取消'
};

Page({
  data: {
    keyword: '',
    activeTab: 'ALL',
    orders: [],
    showVerifyDialog: false,
    verifyCode: ''
  },
  onShow() {
    this.loadData();
  },
  onSearchChange(e) {
    this.setData({ keyword: e.detail });
  },
  onSearch() {
    this.loadData();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.name });
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '加载中' });
    const db = wx.cloud.database();
    const _ = db.command;
    
    try {
      let q = {};
      
      // Keyword filter
      if (this.data.keyword) {
        q = _.or([
          { _id: db.RegExp({ regexp: this.data.keyword, options: 'i' }) },
          { userPhone: db.RegExp({ regexp: this.data.keyword, options: 'i' }) }
        ]);
      }
      
      // Status filter
      if (this.data.activeTab !== 'ALL') {
        if (this.data.activeTab === 'REFUND') {
          q.status = _.in(['REFUNDING', 'REFUNDED']);
        } else {
          q.status = this.data.activeTab;
        }
      }

      const res = await db.collection('order')
        .where(q)
        .orderBy('createTime', 'desc')
        .get();

      const orders = res.data.map(item => {
        const d = new Date(item.createTime);
        const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
        const h = String(d.getHours()).padStart(2, '0'), min = String(d.getMinutes()).padStart(2, '0');
        return {
          ...item,
          statusName: STATUS_MAP[item.status] || '未知状态',
          createTimeStr: `${y}-${m}-${day} ${h}:${min}`
        };
      });

      this.setData({ orders });
    } catch (e) {
      console.error(e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
    wx.hideLoading();
  },
  onShowVerify() {
    this.setData({ showVerifyDialog: true, verifyCode: '' });
  },
  onVerifyClose() {
    this.setData({ showVerifyDialog: false, verifyCode: '' });
  },
  async onVerifyConfirm() {
    const code = this.data.verifyCode.trim();
    if (!code) {
      wx.showToast({ title: '请输入核销码', icon: 'none' });
      return;
    }
    // Simple logic: find PENDING_SERVICE order whose _id ends with verifyCode
    const db = wx.cloud.database();
    try {
      wx.showLoading({ title: '查询中' });
      const res = await db.collection('order').where({
        status: 'PENDING_SERVICE'
      }).get();
      
      const targetOrder = res.data.find(o => o._id.endsWith(code));
      if (!targetOrder) {
        wx.hideLoading();
        wx.showToast({ title: '未找到待核销订单', icon: 'none' });
        return;
      }
      wx.hideLoading();
      this.setData({ showVerifyDialog: false });
      
      // Confirm dialog before calling cloud function
      this.executeComplete(targetOrder._id);
    } catch(e) {
      wx.hideLoading();
      console.error(e);
      wx.showToast({ title: '系统错误', icon: 'none' });
    }
  },
  onCompleteOrder(e) {
    const id = e.currentTarget.dataset.id;
    this.executeComplete(id);
  },
  executeComplete(orderId) {
    wx.showModal({
      title: '确认核销',
      content: '完成服务后将自动从顾客余额扣除尾款，是否继续？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '核销中' });
          try {
            const resp = await wx.cloud.callFunction({
              name: 'completeOrder',
              data: { orderId }
            });
            wx.hideLoading();
            if (resp.result && resp.result.success) {
              const deducted = resp.result.remainingDeducted;
              wx.showToast({ title: `核销成功${deducted > 0 ? '，已扣尾款'+deducted+'元' : ''}`, icon: 'none', duration: 2000 });
              this.loadData();
            } else {
              wx.showModal({ title: '核销失败', content: resp.result?.msg || '未知错误', showCancel: false });
            }
          } catch(e) {
            wx.hideLoading();
            console.error(e);
            wx.showToast({ title: '调用失败', icon: 'none' });
          }
        }
      }
    });
  }
});
