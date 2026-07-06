Page({
  data: {
    dateList: [],
    currentDate: '',
    timeSlots: ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'],
    techList: [],
    showDialog: false,
    selectedTechId: '',
    selectedTime: '',
    blockReason: '午休'
  },
  onLoad() {
    this.initDates();
  },
  onShow() {
    this.loadData();
  },
  initDates() {
    const dates = [];
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    let today = new Date();
    for (let i = 0; i < 7; i++) {
      let d = new Date(today);
      d.setDate(today.getDate() + i);
      let y = d.getFullYear();
      let m = String(d.getMonth() + 1).padStart(2, '0');
      let day = String(d.getDate()).padStart(2, '0');
      let dateStr = `${y}-${m}-${day}`;
      dates.push({
        date: dateStr,
        dayText: i === 0 ? '今天' : days[d.getDay()],
        dateText: day
      });
    }
    this.setData({ dateList: dates, currentDate: dates[0].date });
  },
  async loadData() {
    if (!wx.cloud) return;
    wx.showLoading({ title: '加载排班中' });
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      
      // Fetch staff
      const staffRes = await db.collection('users').where({ storeId, role: 'staff' }).get();
      let techMap = {};
      let techs = staffRes.data.map(s => {
        const t = { id: s._id, name: s.name, avatar: s.avatar, bookings: [] };
        techMap[s._id] = t;
        return t;
      });

      // 2. Fetch bookings for current date
      const bookingRes = await db.collection('booking').where({
        storeId,
        date: this.data.currentDate
      }).get();

      bookingRes.data.forEach(b => {
        if (techMap[b.staffId]) {
          techMap[b.staffId].bookings.push({
            id: b._id,
            startTime: b.time,
            customerName: b.type === 'rest' ? (b.reason || '内部占用') : (b.customerName || '用户预约'),
            type: b.type || 'normal' // 'normal' or 'rest'
          });
        }
      });

      this.setData({ techList: techs });
    } catch (e) {
      console.error(e);
    }
    wx.hideLoading();
  },
  goBack() {
    wx.navigateBack();
  },
  selectDate(e) {
    this.setData({ currentDate: e.currentTarget.dataset.date });
    this.loadData();
  },
  clickCell(e) {
    const { techid, time } = e.currentTarget.dataset;
    this.setData({
      showDialog: true,
      selectedTechId: techid,
      selectedTime: time,
      blockReason: '内部占用'
    });
  },
  onReasonChange(e) {
    this.setData({ blockReason: e.detail });
  },
  onDialogClose() {
    this.setData({ showDialog: false });
  },
  async onDialogConfirm() {
    wx.showLoading({ title: '锁定中', mask: true });
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      await db.collection('booking').add({
        data: {
          storeId,
          staffId: this.data.selectedTechId,
          date: this.data.currentDate,
          time: this.data.selectedTime,
          type: 'rest',
          reason: this.data.blockReason,
          createTime: db.serverDate()
        }
      });
      wx.hideLoading();
      wx.showToast({ title: '已锁定该档期', icon: 'success' });
      this.setData({ showDialog: false });
      this.loadData();
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
