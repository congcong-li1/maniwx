Page({
  data: {
    stats: {
      revenue: 0,
      orders: 0,
      recharge: 0,
      newMembers: 0
    },
    storeRanks: []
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
      
      // Fetch orders for this month
      const orderRes = await db.collection('order').where({
        createTime: _.gte(db.serverDate({ offset: startOfMonth.getTime() - Date.now() })),
        status: _.in(['COMPLETED', 'PENDING_SERVICE'])
      }).get();
      
      let rev = 0, ordCount = 0;
      orderRes.data.forEach(o => {
        rev += (o.amount || 0);
        ordCount++;
      });
      
      // Fetch recharge from balance_log
      const rechargeRes = await db.collection('balance_log').where({
        createTime: _.gte(db.serverDate({ offset: startOfMonth.getTime() - Date.now() })),
        type: 'RECHARGE'
      }).get();
      
      let rec = 0;
      rechargeRes.data.forEach(log => {
        rec += (log.amount || 0);
      });
      
      // Fetch new members for this month
      const memberRes = await db.collection('users').where({
        createTime: _.gte(db.serverDate({ offset: startOfMonth.getTime() - Date.now() }))
      }).count();
      
      // Calculate real store ranks
      const storeRes = await db.collection('store').get();
      const storeMap = {};
      storeRes.data.forEach(s => storeMap[s._id] = s.name);
      
      const storeTotals = {};
      orderRes.data.forEach(o => {
        if (o.amount) {
          if (!storeTotals[o.storeId]) storeTotals[o.storeId] = 0;
          storeTotals[o.storeId] += o.amount;
        }
      });
      
      const ranks = Object.keys(storeTotals).map(storeId => {
        return {
          id: storeId,
          name: storeMap[storeId] || '未知门店',
          revenue: storeTotals[storeId].toFixed(2)
        };
      });
      
      // Sort desc
      ranks.sort((a, b) => parseFloat(b.revenue) - parseFloat(a.revenue));

      this.setData({
        stats: {
          revenue: rev.toFixed(2),
          orders: ordCount,
          recharge: rec.toFixed(2),
          newMembers: memberRes.total
        },
        storeRanks: ranks
      });
    } catch (e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  }
});