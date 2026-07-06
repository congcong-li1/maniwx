Page({
  data: {
    serviceId: null,
    techId: null,
    service: null,
    deposit: 50, // 默认定金
    techs: [],
    selectedTech: '',
    dates: [],
    selectedDate: '',
    timeSlots: [],
    selectedTime: '',
    canSubmit: false
  },
  onLoad(options) {
    if (options.serviceId) {
      this.setData({ serviceId: options.serviceId });
      this.fetchService(options.serviceId);
    }
    if (options.techId) {
      this.setData({ selectedTech: options.techId, techId: options.techId });
    }
    
    this.fetchTechs();
    this.generateDates();
    this.generateTimeSlots();
  },
  async fetchService(id) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const res = await db.collection('service').doc(id).get();
      if (res.data) {
        this.setData({ service: res.data });
      }
    } catch (e) {
      console.error(e);
    }
  },
  async fetchTechs() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const res = await db.collection('users').where({ role: 'staff' }).get();
      this.setData({ techs: res.data });
    } catch (e) {
      console.error(e);
    }
  },
  generateDates() {
    const dates = [];
    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      let y = d.getFullYear();
      let m = String(d.getMonth() + 1).padStart(2, '0');
      let day = String(d.getDate()).padStart(2, '0');
      dates.push({
        fullDate: `${y}-${m}-${day}`,
        day: d.getDate(),
        week: i === 0 ? '今天' : '周' + weeks[d.getDay()]
      });
    }
    this.setData({ dates, selectedDate: dates[0].fullDate }, this.generateTimeSlots);
  },
  async generateTimeSlots() {
    const slots = [];
    let startHour = 10;
    let startMin = 0;
    
    // 初始化所有槽位为可用
    for(let i=0; i<21; i++) { // 10:00 to 20:00
      const h = String(startHour).padStart(2, '0');
      const m = String(startMin).padStart(2, '0');
      slots.push({ time: `${h}:${m}`, disabled: false });
      
      startMin += 30;
      if (startMin >= 60) {
        startHour += 1;
        startMin = 0;
      }
    }

    if (this.data.selectedTech && this.data.selectedDate && wx.cloud) {
      const db = wx.cloud.database();
      try {
        const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
        const bookingRes = await db.collection('booking').where({
          storeId,
          staffId: this.data.selectedTech,
          date: this.data.selectedDate
        }).get();

        const bookedTimes = bookingRes.data.map(b => b.time);
        slots.forEach(slot => {
          if (bookedTimes.includes(slot.time)) {
            slot.disabled = true;
          }
        });
      } catch (e) {
        console.error(e);
      }
    }
    this.setData({ timeSlots: slots });
  },
  onSelectTech(e) {
    this.setData({ selectedTech: e.currentTarget.dataset.id, selectedTime: '' }, () => {
      this.checkCanSubmit();
      this.generateTimeSlots();
    });
  },
  onSelectDate(e) {
    this.setData({ selectedDate: e.currentTarget.dataset.date, selectedTime: '' }, () => {
      this.checkCanSubmit();
      this.generateTimeSlots();
    });
  },
  onSelectTime(e) {
    const item = e.currentTarget.dataset.item;
    if (item.disabled) return;
    this.setData({ selectedTime: item.time }, this.checkCanSubmit);
  },
  checkCanSubmit() {
    const { selectedTech, selectedDate, selectedTime } = this.data;
    this.setData({ canSubmit: !!(selectedTech && selectedDate && selectedTime) });
  },
  async onSubmit() {
    if (!this.data.canSubmit || !wx.cloud) return;
    wx.showLoading({ title: '锁定档期并生成订单...' });
    
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const userInfo = wx.getStorageSync('userInfo') || { name: '微信用户', phone: '13800000000' };
      const { service, selectedTech, selectedDate, selectedTime } = this.data;
      const techInfo = this.data.techs.find(t => t._id === selectedTech);

      const depositAmount = this.data.deposit || 50;
      const totalPrice = service ? Number(service.price) : depositAmount;
      const currentBalance = Number(userInfo.balance || 0);

      if (currentBalance >= depositAmount) {
        // 余额充足，尝试使用云函数扣款
        const res = await wx.cloud.callFunction({
          name: 'updateUserBalance',
          data: {
            targetPhone: userInfo.phone,
            amount: -depositAmount,
            type: 'CONSUME'
          }
        });
        if (!res.result || !res.result.success) {
          throw new Error(res.result?.msg || '扣款失败');
        }
        
        // 扣款成功，更新本地userInfo的余额
        userInfo.balance = res.result.newBalance;
        wx.setStorageSync('userInfo', userInfo);
      } else {
        // 余额不足，提示并中断 (或者您可以改成生成待支付订单)
        wx.hideLoading();
        wx.showModal({
          title: '余额不足',
          content: `预约需要支付定金 ${depositAmount} 元，您的余额仅剩 ${currentBalance} 元，请先充值。`,
          showCancel: false
        });
        return;
      }

      // 1. 生成 booking
      await db.collection('booking').add({
        data: {
          storeId,
          staffId: selectedTech,
          date: selectedDate,
          time: selectedTime,
          type: 'normal',
          customerName: userInfo.name,
          createTime: db.serverDate()
        }
      });

      // 2. 生成 order
      const orderData = {
        storeId,
        userName: userInfo.name,
        userPhone: userInfo.phone,
        itemName: service ? service.name : '自选服务',
        amount: totalPrice,
        depositPaid: depositAmount,
        type: 'SERVICE',
        status: 'PENDING_SERVICE', // 只扣了定金，等待服务完成后再结清尾款
        payMethod: 'BALANCE',
        createTime: db.serverDate(),
        bookingDate: selectedDate,
        bookingTime: selectedTime,
        techName: techInfo ? techInfo.name : '到店安排'
      };
      await db.collection('order').add({ data: orderData });

      wx.hideLoading();
      wx.showModal({
        title: '预约成功',
        content: `已从您的余额中扣除定金 ${depositAmount} 元。当前余额：${userInfo.balance} 元。`,
        showCancel: false,
        success: () => {
          wx.switchTab({ url: '/pages/user/index' });
        }
      });

    } catch (e) {
      console.error(e);
      wx.hideLoading();
      wx.showToast({ title: e.message || '预约失败', icon: 'none' });
    }
  }
});
