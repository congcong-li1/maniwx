Page({
  data: {
    totalRevenue: 0,
    refundCount: 0,
    structure: {
      recharge: 0,
      service: 0,
      retail: 0
    },
    percentages: {
      recharge: 0,
      service: 0,
      retail: 0
    }
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      // Get all completed/paid orders this month for revenue
      const orderRes = await db.collection('order').where({
        createTime: _.gte(db.serverDate({ offset: startOfMonth.getTime() - Date.now() })),
        status: _.in(['COMPLETED', 'PENDING_SERVICE'])
      }).get();
      
      let total = 0;
      let r = 0, s = 0, ret = 0;
      
      orderRes.data.forEach(o => {
        total += o.amount;
        if (o.type === 'RECHARGE') r += o.amount;
        else if (o.type === 'RETAIL') ret += o.amount;
        else s += o.amount; // default to service
      });

      let pR = 0, pS = 0, pRet = 0;
      if (total > 0) {
        pR = Math.round((r / total) * 100);
        pS = Math.round((s / total) * 100);
        pRet = 100 - pR - pS;
      }
      
      // Get pending refund count
      const refundRes = await db.collection('order').where({
        status: 'REFUNDING'
      }).count();

      this.setData({
        totalRevenue: total.toFixed(2),
        structure: { recharge: r, service: s, retail: ret },
        percentages: { recharge: pR, service: pS, retail: pRet },
        refundCount: refundRes.total
      });
    } catch (e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  },
  navTo(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({ url });
  }
});