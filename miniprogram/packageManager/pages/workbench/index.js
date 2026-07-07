Page({
  data: {
    todayRevenue: '0.00',
    todayOrders: 0,
    todayNewMembers: 0,
    techStatus: [],
    currentUser: {},
    currentStore: {},
    storeList: [],
    storeActions: [],
    showStorePicker: false
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({ currentUser: userInfo });
    }
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    
    try {
      // 1. Fetch store list first
      const storeRes = await db.collection('store').get();
      const stores = storeRes.data;
      const actions = stores.map(s => ({ name: s.name, id: s._id }));
      
      let storeId = wx.getStorageSync('currentStoreId');
      let currentStore = stores.find(s => s._id === storeId);
      
      if (!currentStore && stores.length > 0) {
        currentStore = stores[0];
        storeId = currentStore._id;
        wx.setStorageSync('currentStoreId', storeId);
      }
      
      this.setData({ storeList: stores, storeActions: actions, currentStore });
      
      if (!storeId) return;

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const orderRes = await db.collection('order').where({
        storeId,
        createTime: _.gte(db.serverDate({ offset: startOfDay.getTime() - Date.now() })),
        status: _.in(['COMPLETED', 'PENDING_SERVICE'])
      }).get();
      
      let rev = 0;
      orderRes.data.forEach(o => rev += o.amount);
      
      const memberRes = await db.collection('users').where({
        storeId,
        role: 'customer',
        createTime: _.gte(db.serverDate({ offset: startOfDay.getTime() - Date.now() }))
      }).count();
      
      // Fetch staffs & bookings
      let y = now.getFullYear();
      let m = String(now.getMonth() + 1).padStart(2, '0');
      let day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${y}-${m}-${day}`;
      
      const [staffRes, bookingRes] = await Promise.all([
        db.collection('users').where({ storeId, role: 'staff' }).get(),
        db.collection('booking').where({ storeId, date: todayStr }).get()
      ]);
      
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
      
      const staffs = staffRes.data.map(staff => {
        // Find if this staff has a booking around now
        const myBookings = bookingRes.data.filter(b => b.staffId === staff._id);
        
        let isBusy = false;
        let finishTime = '';
        
        // very simple logic: if they have a booking in the last 1 hour, assume busy
        for (const b of myBookings) {
          if (b.time <= currentTimeStr) {
            // roughly calculate finish time by adding 1 hour to booking time string
            const [bh, bm] = b.time.split(':').map(Number);
            let eH = bh + 1;
            finishTime = `${String(eH).padStart(2, '0')}:${String(bm).padStart(2, '0')}`;
            if (finishTime > currentTimeStr) {
              isBusy = true;
              break;
            } else {
              finishTime = ''; // already finished
            }
          } else if (b.time > currentTimeStr && !isBusy) {
            // upcoming booking
          }
        }
        
        return {
          id: staff._id,
          name: staff.name + (staff.title ? ` (${staff.title})` : ''),
          avatar: staff.avatar || 'https://via.placeholder.com/100/FFF0F5/FFB3C6?text=Staff',
          isBusy,
          finishTime
        };
      });

      this.setData({
        todayRevenue: rev.toFixed(2),
        todayOrders: orderRes.data.length,
        todayNewMembers: memberRes.total,
        techStatus: staffs
      });
    } catch (e) {
      console.error(e);
    }
  },
  showStorePicker() {
    this.setData({ showStorePicker: true });
  },
  onCloseStorePicker() {
    this.setData({ showStorePicker: false });
  },
  onSelectStore(e) {
    const selected = e.detail;
    wx.setStorageSync('currentStoreId', selected.id);
    this.setData({ showStorePicker: false });
    wx.showLoading({ title: '切换中...' });
    this.loadData().then(() => {
      wx.hideLoading();
    });
  },
  goBack() {
    wx.navigateBack();
  }
});
