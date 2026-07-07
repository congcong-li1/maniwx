Page({
  data: {
    keyword: '',
    staffList: [],
    showPopup: false,
    editIndex: -1,
    currentForm: {},
    roles: [],
    currentUserRole: 'staff',
    stores: [],
    storeNames: [],
    allServices: [],
    services: [], // currently selectable services for the selected store
    roleLabels: [],
    roleValues: [],
    activeTab: 'ALL'
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo') || {};
    const role = userInfo.role || 'manager';
    const allLabels = ['顾客', '技师', '店长', '超级管理员'];
    const allValues = ['customer', 'staff', 'manager', 'admin'];
    const count = role === 'admin' ? 4 : 2;
    this.setData({
      currentUserRole: role,
      roleLabels: allLabels.slice(0, count),
      roleValues: allValues.slice(0, count)
    });
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      let q = {};
      // 只有店长受限，超管能看所有 user
      if (this.data.currentUserRole !== 'admin') {
        // 如果是店长，只能看自己店的，或者还没有绑定门店的新用户
        q = _.or([
          { storeId: storeId },
          { storeId: _.exists(false) },
          { storeId: '' }
        ]);
      }
      
      const res = await db.collection('users').where(q).limit(100).get(); // Fetch users
      const storeRes = await db.collection('store').get();
      const srvRes = await db.collection('service').where({ isOnline: true }).get();
      
      const stores = storeRes.data;
      const allServices = srvRes.data;
      const storeNames = stores.map(s => s.name);
      
      // Map user data
      const list = res.data.map(u => {
        u.name = u.name || u.nickName || '微信用户';
        u.avatar = u.avatar || u.avatarUrl || 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0';
        return u;
      });

      // Local keyword filter
      let filteredList = this.data.keyword 
        ? list.filter(u => u.name.includes(this.data.keyword))
        : list;

      // Local role filter
      if (this.data.activeTab !== 'ALL') {
        filteredList = filteredList.filter(u => {
          const role = u.role || 'customer';
          return role === this.data.activeTab;
        });
      }

      this.setData({ 
        staffList: filteredList,
        stores,
        storeNames,
        allServices
      });
    } catch (e) {
      console.error(e);
    }
  },
  onSearchChange(e) {
    this.setData({ keyword: e.detail });
  },
  onSearch() {
    this.loadData();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.name });
    this.loadData();
  },
  editStaff(e) {
    const index = e.currentTarget.dataset.index;
    const user = this.data.staffList[index];
    const form = JSON.parse(JSON.stringify(user));
    
    // Fallbacks
    form.serviceIds = form.serviceIds || [];
    form.workStart = form.workStart || '10:00';
    form.workEnd = form.workEnd || '20:00';
    if (form.storeId) {
      const store = this.data.stores.find(s => s._id === form.storeId);
      if (store) form.storeName = store.name;
    }
    
    // Get services for this store
    const services = this.data.allServices.filter(s => s.storeId === form.storeId);

    // Set roleLabel for display
    const roleIndex = this.data.roleValues.indexOf(form.role || 'customer');
    form.roleLabel = roleIndex > -1 ? this.data.roleLabels[roleIndex] : '顾客';

    this.setData({ 
      editIndex: index, 
      currentForm: form, 
      services,
      showPopup: true 
    });
  },
  onClosePopup() { this.setData({ showPopup: false }); },
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`currentForm.${field}`]: e.detail });
  },
  onRoleChange(e) {
    const index = e.detail.value;
    this.setData({ 
      'currentForm.role': this.data.roleValues[index],
      'currentForm.roleLabel': this.data.roleLabels[index]
    });
  },
  onStoreChange(e) {
    const index = e.detail.value;
    const store = this.data.stores[index];
    this.setData({ 
      'currentForm.storeId': store._id,
      'currentForm.storeName': store.name,
      'currentForm.serviceIds': [], // clear services when store changes
      services: this.data.allServices.filter(s => s.storeId === store._id)
    });
  },
  onServiceChange(e) {
    this.setData({ 'currentForm.serviceIds': e.detail });
  },
  onWorkStartChange(e) {
    this.setData({ 'currentForm.workStart': e.detail.value });
  },
  onWorkEndChange(e) {
    this.setData({ 'currentForm.workEnd': e.detail.value });
  },
  toggleService(e) {
    const { name } = e.currentTarget.dataset;
    let ids = this.data.currentForm.serviceIds || [];
    if (ids.includes(name)) {
      ids = ids.filter(id => id !== name);
    } else {
      ids.push(name);
    }
    this.setData({ 'currentForm.serviceIds': ids });
  },
  async onSave() {
    const { currentForm } = this.data;
    if(!currentForm.name) return wx.showToast({ title: '请填写姓名', icon: 'none' });
    
    wx.showLoading({ title: '保存中...', mask: true });
    try {
      const db = wx.cloud.database();
      
      const updateData = {
        name: currentForm.name,
        title: currentForm.title || '',
        desc: currentForm.desc || '',
        role: currentForm.role || 'customer',
        storeId: currentForm.storeId || '',
        serviceIds: currentForm.serviceIds || [],
        workStart: currentForm.workStart || '10:00',
        workEnd: currentForm.workEnd || '20:00'
      };

      const res = await wx.cloud.callFunction({
        name: 'updateStaff',
        data: {
          targetId: currentForm._id,
          updateData: updateData
        }
      });

      if (!res.result || !res.result.success) {
        throw new Error(res.result ? res.result.msg : '调用失败');
      }
      
      this.setData({ showPopup: false });
      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.loadData();
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
      console.error(e);
    }
  }
});
