Page({
  data: {
    staffInfo: {
      name: '技师',
      avatar: 'https://via.placeholder.com/100/FFF0F5/FFB3C6?text=Staff',
      roleDesc: '美业技师'
    },
    todayOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    todos: []
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return;
    
    this.setData({
      staffInfo: {
        name: userInfo.name || userInfo.nickname || '店员',
        avatar: userInfo.avatar || userInfo.avatarUrl || 'https://via.placeholder.com/100/FFF0F5/FFB3C6?text=Staff',
        roleDesc: userInfo.title || '美业技师'
      }
    });

    try {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const orderRes = await db.collection('order').where({
        techId: userInfo._id,
        createTime: _.gte(db.serverDate({ offset: startOfDay.getTime() - Date.now() }))
      }).get();

      let pending = 0;
      let completed = 0;
      const todos = orderRes.data.map(o => {
        if (o.status === 'PENDING_SERVICE') pending++;
        if (o.status === 'COMPLETED') completed++;
        
        const d = new Date(o.createTime);
        const time = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
        
        return {
          id: o._id,
          time: o.bookingTime || time,
          customerName: o.userName || o.userPhone || '散客',
          isVip: true, 
          serviceName: o.itemName || '预约服务',
          status: o.status === 'PENDING_SERVICE' ? 'pending' : (o.status === 'COMPLETED' ? 'done' : 'other'),
          statusDesc: o.status === 'PENDING_SERVICE' ? '待核销' : (o.status === 'COMPLETED' ? '已核销' : '其他')
        };
      }).filter(t => t.status === 'pending' || t.status === 'done');

      // Sort by time
      todos.sort((a, b) => a.time.localeCompare(b.time));

      this.setData({
        todos,
        todayOrders: pending + completed,
        pendingOrders: pending,
        completedOrders: completed
      });
    } catch(e) {
      console.error(e);
    }
  },
  goBack() {
    wx.navigateBack();
  },
  scanToVerify() {
    wx.navigateTo({ url: '/packageStaff/pages/verify/index' });
  },
  onVerifyManual(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认核销',
      content: '完成服务后将自动从顾客余额扣除尾款，是否确认？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '核销中' });
          try {
            const resp = await wx.cloud.callFunction({
              name: 'completeOrder',
              data: { orderId: id }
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
  },
  navTo(e) {
    const type = e.currentTarget.dataset.type;
    if (type === 'booking') {
      wx.navigateTo({ url: '/packageStaff/pages/booking_manage/index' });
    } else if (type === 'verify') {
      wx.navigateTo({ url: '/packageStaff/pages/verify/index' });
    } else if (type === 'phone') {
      wx.navigateTo({ url: '/packageStaff/pages/phone_booking/index' });
    } else {
      wx.showToast({ title: '开发中', icon: 'none' });
    }
  },
  goSchedule() {
    wx.navigateTo({ url: '/packageManager/pages/schedule_manage/index' }); // 暂借店长排班页面，可做权限过滤
  },
  goMemberSearch() {
    wx.navigateTo({ url: '/packageStaff/pages/member_search/index' });
  },
  goPhoneBooking() {
    wx.navigateTo({ url: '/packageStaff/pages/phone_booking/index' });
  }
});