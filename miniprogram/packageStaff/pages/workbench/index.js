Page({
  data: {
    staffInfo: {
      name: 'Amy',
      avatar: 'https://via.placeholder.com/100/FFF0F5/FFB3C6?text=Amy',
      roleDesc: '高级美甲师'
    },
    todayOrders: 5,
    pendingOrders: 3,
    completedOrders: 2,
    todos: [
      { id: 'o1', time: '10:00', customerName: '王女士', isVip: true, serviceName: '法式婴儿白修甲', status: 'pending', statusDesc: '待核销' },
      { id: 'o2', time: '14:30', customerName: '李小姐', isVip: false, serviceName: '极光闪钻定制', status: 'pending', statusDesc: '待核销' },
      { id: 'o3', time: '16:00', customerName: '陈女士', isVip: true, serviceName: '冰透裸色渐变', status: 'done', statusDesc: '已核销' }
    ]
  },
  onLoad() {
    // 拉取员工数据与排班
  },
  goBack() {
    wx.navigateBack();
  },
  scanToVerify() {
    wx.scanCode({
      success: (res) => {
        wx.showToast({ title: '核销码: ' + res.result, icon: 'none' });
      },
      fail: () => {
        wx.showToast({ title: '扫码失败或取消', icon: 'none' });
      }
    });
  },
  onVerifyManual(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认核销',
      content: '是否确认已完成该服务？',
      success: (res) => {
        if (res.confirm) {
          const todos = this.data.todos.map(t => {
            if (t.id === id) {
              t.status = 'done';
              t.statusDesc = '已核销';
            }
            return t;
          });
          this.setData({ 
            todos,
            pendingOrders: this.data.pendingOrders - 1,
            completedOrders: this.data.completedOrders + 1
          });
          wx.showToast({ title: '核销成功' });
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