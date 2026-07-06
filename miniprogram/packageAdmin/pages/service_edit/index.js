Page({
  data: {
    isEdit: false,
    serviceId: '',
    serviceName: '',
    serviceImage: '',
    bizName: '',
    categoryId: '',
    duration: '60',
    price: '',
    originalPrice: '',
    hasDeposit: false,
    commissionType: 'percent', // fixed 或 percent
    commissionValue: '',
    desc: '',
    isOnline: true,
    isPopular: false,
    categories: [],
    tags: [],
    depositAmount: '',
    needDeposit: false,
    vipPrice: ''
  },
  async onLoad(options) {
    // 预先加载业务线分类
    this.loadCategories();

    if (options.id) {
      this.setData({ isEdit: true, serviceId: options.id });
      wx.showLoading({ title: '加载中' });
      const db = wx.cloud.database();
      try {
        const res = await db.collection('service').doc(options.id).get();
        const data = res.data;
        this.setData({
          serviceName: data.name || '',
          categoryId: data.categoryId || '',
          bizName: data.bizName || '',
          duration: data.duration || '',
          serviceImage: data.image || '',
          tags: data.tags || [],
          price: data.price || '',
          vipPrice: data.vipPrice || '',
          needDeposit: data.needDeposit || false,
          depositAmount: data.depositAmount || '',
          commissionType: data.commissionType || 'percent',
          commissionValue: data.commissionValue || '',
          desc: data.desc || '',
          isOnline: data.isOnline !== false,
          isPopular: data.isPopular === true
        });
      } catch (e) {
        console.error(e);
      }
      wx.hideLoading();
    }
  },
  goBack() {
    wx.navigateBack();
  },
  onNameChange(e) { this.setData({ serviceName: e.detail }); },
  onDurationChange(e) { this.setData({ duration: e.detail }); },
  onPriceChange(e) { this.setData({ price: e.detail }); },
  onVipPriceChange(e) { this.setData({ vipPrice: e.detail }); },
  onDepositSwitch(e) { this.setData({ needDeposit: e.detail }); },
  onDepositAmountChange(e) { this.setData({ depositAmount: e.detail }); },
  onCommissionChange(e) { this.setData({ commissionValue: e.detail }); },
  onDescChange(e) { this.setData({ desc: e.detail }); },
  onStatusChange(e) { this.setData({ isOnline: e.detail }); },
  onPopularChange(e) { this.setData({ isPopular: e.detail }); },
  
  async loadCategories() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const res = await db.collection('category').where({ isActive: true, storeId }).orderBy('sort', 'asc').get();
      this.setData({ categories: res.data });
      
      // 如果处于编辑状态且有 categoryId，反查显示 bizName
      if (this.data.categoryId) {
        const matched = res.data.find(c => c._id === this.data.categoryId);
        if (matched) this.setData({ bizName: matched.name });
      }
    } catch (e) {
      console.error(e);
    }
  },

  chooseBiz() {
    const { categories } = this.data;
    if (!categories || categories.length === 0) {
      wx.showToast({ title: '请先在业务线配置中添加业务', icon: 'none' });
      return;
    }
    
    const itemList = categories.map(c => c.name);
    wx.showActionSheet({
      itemList: itemList.length > 6 ? itemList.slice(0, 6) : itemList, // wx.showActionSheet 最多支持 6 个选项
      success: (res) => {
        this.setData({ 
          categoryId: categories[res.tapIndex]._id,
          bizName: categories[res.tapIndex].name
        });
      }
    });
  },
  chooseTags() {
    wx.showActionSheet({
      itemList: ['孕妇可用', '敏感肌适用', '爆款推荐', '店长推荐'],
      success: (res) => {
        const list = ['孕妇可用', '敏感肌适用', '爆款推荐', '店长推荐'];
        const currentTags = this.data.tags;
        if (!currentTags.includes(list[res.tapIndex])) {
          currentTags.push(list[res.tapIndex]);
          this.setData({ tags: currentTags });
        }
      }
    });
  },
  chooseCommission() {
    wx.showActionSheet({
      itemList: ['按比例提成 (%)', '固定金额提成 (元)'],
      success: (res) => {
        this.setData({ commissionType: res.tapIndex === 0 ? 'percent' : 'fixed' });
      }
    });
  },
  uploadImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ serviceImage: res.tempFilePaths[0] });
      }
    });
  },
  async saveService() {
    if (!this.data.serviceName || !this.data.price || !this.data.bizName) {
      wx.showToast({ title: '请填写项目名称、价格和业务线', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    
    try {
      let imageUrl = this.data.serviceImage;
      if (imageUrl && !imageUrl.startsWith('cloud://') && !imageUrl.startsWith('http')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `services/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`,
          filePath: imageUrl
        });
        imageUrl = uploadRes.fileID;
      }

      const db = wx.cloud.database();
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      
      const saveData = {
        storeId,
        name: this.data.serviceName,
        categoryId: this.data.categoryId,
        bizName: this.data.bizName,
        duration: Number(this.data.duration) || 0,
        image: imageUrl,
        tags: this.data.tags,
        price: this.data.price,
        vipPrice: this.data.vipPrice,
        needDeposit: this.data.needDeposit,
        depositAmount: this.data.depositAmount,
        commissionType: this.data.commissionType,
        commissionValue: this.data.commissionValue,
        desc: this.data.desc,
        isOnline: this.data.isOnline,
        isPopular: this.data.isPopular,
        updateTime: db.serverDate()
      };

      if (this.data.isEdit) {
        await db.collection('service').doc(this.data.serviceId).update({ data: saveData });
      } else {
        saveData.createTime = db.serverDate();
        await db.collection('service').add({ data: saveData });
      }
      
      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
      console.error(e);
    }
  },
  deleteService() {
    wx.showModal({
      title: '删除警告',
      content: '删除后客户无法再预约该项目，但历史订单保留。确认删除？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中' });
          try {
            const db = wx.cloud.database();
            await db.collection('service').doc(this.data.serviceId).remove();
            wx.hideLoading();
            wx.showToast({ title: '已删除' });
            setTimeout(() => { wx.navigateBack(); }, 1500);
          } catch(e) {
            wx.hideLoading();
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});
