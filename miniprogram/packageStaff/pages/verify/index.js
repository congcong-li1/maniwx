import Dialog from '@vant/weapp/dialog/dialog';

Page({
  data: {
    verifyCode: ''
  },
  goBack() {
    wx.navigateBack();
  },
  onCodeInput(e) {
    this.setData({ verifyCode: e.detail.value });
  },
  scanCode() {
    wx.scanCode({
      success: (res) => {
        this.setData({ verifyCode: res.result });
        this.doVerify();
      },
      fail: (err) => {
        console.log('扫码失败或取消', err);
        // 如果在模拟器上失败，则尝试去数据库拉取一个PENDING_SERVICE订单模拟
        if (!wx.cloud) return;
        wx.showLoading({ title: '模拟提取工单...' });
        const db = wx.cloud.database();
        const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
        db.collection('order').where({
          storeId,
          status: 'PENDING_SERVICE'
        }).limit(1).get().then(res => {
          wx.hideLoading();
          if (res.data.length > 0) {
            this.setData({ verifyCode: res.data[0]._id });
            this.doVerify();
          } else {
            wx.showToast({ title: '暂无可模拟的待服务订单', icon: 'none' });
          }
        }).catch(() => wx.hideLoading());
      }
    });
  },
  async doVerify() {
    if (!this.data.verifyCode || !wx.cloud) return;
    
    wx.showLoading({ title: '正在核查...' });
    const db = wx.cloud.database();
    try {
      const code = this.data.verifyCode;
      // Assume verifyCode is the _id of the order
      const res = await db.collection('order').doc(code).get();
      const order = res.data;
      
      wx.hideLoading();
      if (order.status !== 'PENDING_SERVICE') {
        wx.showToast({ title: '该工单不是待服务状态', icon: 'none' });
        return;
      }

      Dialog.confirm({
        title: '确认核销',
        message: `服务项目：${order.itemName}\n顾客：${order.userName} (${order.userPhone})\n时间：${order.bookingDate || '未定'}`,
        confirmButtonText: '确认核销',
        confirmButtonColor: '#1f1f1f'
      }).then(async () => {
        wx.showLoading({ title: '核销中...' });
        await db.collection('order').doc(code).update({
          data: { status: 'COMPLETED' }
        });
        wx.hideLoading();
        wx.showToast({ title: '核销成功', icon: 'success' });
        this.setData({ verifyCode: '' });
      }).catch(() => {
        // Cancelled
      });

    } catch (e) {
      wx.hideLoading();
      console.error(e);
      wx.showToast({ title: '无此单号或网络异常', icon: 'none' });
    }
  }
});