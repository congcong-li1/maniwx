Page({
  data: {
    activeTab: 0,
    refunds: [],
    handled: []
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '加载中' });
    const db = wx.cloud.database();
    
    try {
      // 待审核
      const pendingRes = await db.collection('order').where({ status: 'REFUNDING' }).orderBy('createTime', 'desc').get();
      // 已处理 (同意或被驳回的都在订单管理里看，这里只列已同意退款的作为记录)
      const handledRes = await db.collection('order').where({ status: 'REFUNDED' }).orderBy('createTime', 'desc').get();
      
      const formatTime = (iso) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      };

      this.setData({
        refunds: pendingRes.data.map(item => ({ ...item, timeStr: formatTime(item.createTime) })),
        handled: handledRes.data.map(item => ({ ...item, timeStr: formatTime(item.createTime) }))
      });
    } catch (e) {
      console.error(e);
    }
    wx.hideLoading();
  },
  goBack() {
    wx.navigateBack();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.index });
  },
  agree(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '同意退款',
      content: '退款金额将原路返回给顾客，是否确认？',
      confirmColor: '#1f1f1f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中' });
          const db = wx.cloud.database();
          try {
            await db.collection('order').doc(id).update({
              data: { status: 'REFUNDED' }
            });
            wx.hideLoading();
            wx.showToast({ title: '已退款', icon: 'success' });
            this.loadData();
          } catch(err) {
            wx.hideLoading();
            wx.showToast({ title: '失败', icon: 'none' });
          }
        }
      }
    });
  },
  reject(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '驳回退款',
      content: '驳回后，订单将恢复为待服务状态。',
      editable: true,
      placeholderText: '请输入驳回原因',
      confirmColor: '#1f1f1f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中' });
          const db = wx.cloud.database();
          try {
            await db.collection('order').doc(id).update({
              data: { status: 'PENDING_SERVICE', rejectReason: res.content }
            });
            wx.hideLoading();
            wx.showToast({ title: '已驳回', icon: 'success' });
            this.loadData();
          } catch(err) {
            wx.hideLoading();
            wx.showToast({ title: '失败', icon: 'none' });
          }
        }
      }
    });
  }
});
