Page({
  data: {
    currentTab: 'unused',
    vouchers: [],
    showCodeDialog: false,
    currentCode: ''
  },
  onShow() {
    this.loadVouchers();
  },
  async loadVouchers() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '加载中...' });
    try {
      const db = wx.cloud.database();
      const userInfo = wx.getStorageSync('userInfo');
      if (!userInfo || !userInfo._id) return;
      
      const res = await db.collection('user_vouchers')
        .where({
          userId: userInfo._id,
          status: this.data.currentTab
        })
        .orderBy('createTime', 'desc')
        .get();
        
      const vouchers = res.data.map(v => {
        const d = new Date(v.createTime);
        const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
        return {
          ...v,
          timeStr: `${y}-${m}-${day}`
        };
      });
      
      this.setData({ vouchers });
    } catch(e) {
      console.error(e);
    }
    wx.hideLoading();
  },
  goBack() {
    wx.navigateBack();
  },
  switchTab(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentTab: type }, this.loadVouchers);
  },
  showVerifyCode(e) {
    const item = e.currentTarget.dataset.item;
    // Use last 6 chars of the document ID as verification code
    const code = item._id.substring(item._id.length - 6).toUpperCase();
    this.setData({
      showCodeDialog: true,
      currentCode: code
    });
  },
  onCodeClose() {
    this.setData({ showCodeDialog: false, currentCode: '' });
  }
});