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
    const _ = db.command;
    const code = this.data.verifyCode.trim().toUpperCase();
    
    try {
      // 1. 尝试匹配卡券 (根据 ID 精确匹配或后 6 位模糊匹配)
      const voucherRes = await db.collection('user_vouchers')
        .where(_.and([
          { status: 'unused' },
          _.or([
            { _id: code },
            { _id: db.RegExp({ regexp: code + '$', options: 'i' }) }
          ])
        ]))
        .get();
        
      if (voucherRes.data.length > 0) {
        const voucher = voucherRes.data[0];
        wx.hideLoading();
        
        const remCount = voucher.remainingCount !== undefined ? voucher.remainingCount : 1;
        const totCount = voucher.totalCount !== undefined ? voucher.totalCount : 1;
        
        Dialog.confirm({
          title: '卡券核销确认',
          message: `卡券名称：${voucher.title}\n拥有者：${voucher.userName || '未知'} (${voucher.userPhone || '未绑定'})\n卡券次数：剩 ${remCount} 次 / 共 ${totCount} 次\n\n确认核销使用 1 次吗？`,
          confirmButtonText: '确认使用',
          confirmButtonColor: '#1f1f1f'
        }).then(async () => {
          wx.showLoading({ title: '核销中...' });
          const nextCount = remCount - 1;
          const updateData = {
            remainingCount: nextCount,
            useTime: db.serverDate()
          };
          if (nextCount <= 0) {
            updateData.status = 'used';
          }
          
          await db.collection('user_vouchers').doc(voucher._id).update({
            data: updateData
          });
          
          wx.hideLoading();
          wx.showToast({ title: `核销成功${nextCount > 0 ? '，剩余 ' + nextCount + ' 次' : ''}`, icon: 'success' });
          this.setData({ verifyCode: '' });
        }).catch(() => {});
        return;
      }
    } catch(err) {
      console.log('查券失败，转向查单...', err);
    }
    
    // 2. 尝试匹配订单 (支持 ID 精确或后 6 位模糊匹配)
    try {
      const orderRes = await db.collection('order')
        .where(_.and([
          { status: 'PENDING_SERVICE' },
          _.or([
            { _id: code },
            { _id: db.RegExp({ regexp: code + '$', options: 'i' }) }
          ])
        ]))
        .get();
        
      if (orderRes.data.length === 0) {
        wx.hideLoading();
        wx.showToast({ title: '找不到对应的待服务订单或卡券', icon: 'none' });
        return;
      }
      
      const order = orderRes.data[0];
      wx.hideLoading();
      
      Dialog.confirm({
        title: '订单核销确认',
        message: `服务项目：${order.itemName}\n顾客：${order.userName} (${order.userPhone})\n预约时间：${order.bookingDate || ''} ${order.bookingTime || ''}`,
        confirmButtonText: '确认核销',
        confirmButtonColor: '#1f1f1f'
      }).then(async () => {
        wx.showLoading({ title: '扣款并核销中...' });
        const resp = await wx.cloud.callFunction({
          name: 'completeOrder',
          data: { orderId: order._id }
        });
        wx.hideLoading();
        if (resp.result && resp.result.success) {
          const deducted = resp.result.remainingDeducted;
          wx.showToast({ title: `核销成功${deducted > 0 ? '，已扣除余额 '+deducted+' 元' : ''}`, icon: 'none', duration: 3000 });
          this.setData({ verifyCode: '' });
        } else {
          wx.showModal({ title: '核销失败', content: resp.result?.msg || '未知错误', showCancel: false });
        }
      }).catch(() => {});
      
    } catch (e) {
      wx.hideLoading();
      console.error(e);
      wx.showToast({ title: '无此单号或网络异常', icon: 'none' });
    }
  }
});