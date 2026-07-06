Page({
  data: {
    memberId: '',
    member: null,
    logs: [],
    showAdjust: false,
    adjustTitle: '',
    adjustAmount: '',
    adjustReason: '',
    adjustType: '' // 'balance' or 'points'
  },
  onLoad(options) {
    if (options.id) {
      this.setData({ memberId: options.id });
      this.loadData();
    }
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const memberRes = await db.collection('users').doc(this.data.memberId).get();
      const logsRes = await db.collection('balance_log').where({ phone: memberRes.data.phone }).orderBy('createTime', 'desc').get();
      
      const logs = logsRes.data.map(log => {
        const d = new Date(log.createTime);
        const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
        const h = String(d.getHours()).padStart(2, '0'), min = String(d.getMinutes()).padStart(2, '0');
        return {
          ...log,
          timeStr: `${y}-${m}-${day} ${h}:${min}`
        };
      });

      this.setData({ member: memberRes.data, logs });
    } catch (e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  },
  adjustBalance() {
    this.setData({
      showAdjust: true,
      adjustTitle: '调整余额',
      adjustType: 'balance',
      adjustAmount: '',
      adjustReason: ''
    });
  },
  onAmountChange(e) {
    this.setData({ adjustAmount: e.detail });
  },
  onReasonChange(e) {
    this.setData({ adjustReason: e.detail });
  },
  onClose() {
    this.setData({ showAdjust: false });
  },
  async onConfirm() {
    if (!this.data.adjustAmount || !this.data.adjustReason) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    
    const amount = Number(this.data.adjustAmount);
    if (isNaN(amount)) {
      wx.showToast({ title: '金额必须为数字', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '处理中', mask: true });
    
    try {
      const db = wx.cloud.database();
      const { memberId, adjustReason, member } = this.data;

      const res = await wx.cloud.callFunction({
        name: 'updateUserBalance',
        data: {
          targetPhone: member.phone,
          amount: amount,
          type: adjustReason || '手工调账'
        }
      });
      
      if (!res.result || !res.result.success) {
        throw new Error(res.result ? res.result.msg : '更新失败');
      }

      wx.hideLoading();
      wx.showToast({ title: '调账成功', icon: 'success' });
      this.setData({ showAdjust: false });
      this.loadData(); // reload
    } catch(e) {
      wx.hideLoading();
      wx.showToast({ title: '处理失败', icon: 'none' });
    }
  }
});
