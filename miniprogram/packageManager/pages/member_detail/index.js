Page({
  data: {
    memberId: '',
    member: null,
    logs: [],
    showAdjust: false,
    adjustTitle: '',
    adjustAmount: '',
    adjustReason: '',
    adjustType: '', // 'balance' or 'points'
    showGiftDialog: false,
    voucherTitle: '',
    voucherCount: ''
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
  },
  onTapGiftVoucher() {
    this.setData({
      showGiftDialog: true,
      voucherTitle: '',
      voucherCount: ''
    });
  },
  onVoucherTitleChange(e) {
    this.setData({ voucherTitle: e.detail });
  },
  onVoucherCountChange(e) {
    this.setData({ voucherCount: e.detail });
  },
  onGiftClose() {
    this.setData({ showGiftDialog: false, voucherTitle: '', voucherCount: '' });
  },
  async onGiftConfirm() {
    const { voucherTitle, voucherCount, member } = this.data;
    if (!voucherTitle.trim()) {
      wx.showToast({ title: '请输入卡券名称', icon: 'none' });
      return;
    }
    const countNum = parseInt(voucherCount) || 1;
    wx.showLoading({ title: '处理中...', mask: true });
    try {
      const db = wx.cloud.database();
      await db.collection('user_vouchers').add({
        data: {
          userId: member._id,
          userPhone: member.phone,
          userName: member.nickname || '顾客',
          title: voucherTitle,
          totalCount: countNum,
          remainingCount: countNum,
          status: 'unused',
          createTime: db.serverDate()
        }
      });
      wx.hideLoading();
      wx.showToast({ title: '赠送成功', icon: 'success' });
      this.setData({ showGiftDialog: false });
    } catch(e) {
      wx.hideLoading();
      console.error(e);
      wx.showModal({
        title: '卡券赠送失败',
        content: '原因: ' + (e.message || JSON.stringify(e)) + '\n(请检查云开发控制台是否创建了 user_vouchers 集合，且设置了读写权限)',
        showCancel: false
      });
    }
  }
});
