Page({
  data: {
    isEdit: false,
    storeId: '',
    storeName: '',
    storePhone: '',
    storeImage: '',
    isOpen: true,
    openTime: '10:00 - 22:00',
    address: ''
  },
  async onLoad(options) {
    if (options.id) {
      this.setData({ isEdit: true, storeId: options.id });
      wx.showLoading({ title: '加载中...' });
      const db = wx.cloud.database();
      try {
        const res = await db.collection('store').doc(options.id).get();
        const data = res.data;
        this.setData({
          storeName: data.name || '',
          storePhone: data.phone || '',
          storeImage: data.image || '',
          isOpen: data.isOpen !== false,
          openTime: data.openTime || '10:00 - 22:00',
          address: data.address || ''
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
  onNameChange(e) { this.setData({ storeName: e.detail }); },
  onPhoneChange(e) { this.setData({ storePhone: e.detail }); },
  onAddressChange(e) { this.setData({ address: e.detail }); },
  onStatusChange(e) { this.setData({ isOpen: e.detail }); },
  
  uploadImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ storeImage: res.tempFilePaths[0] });
      }
    });
  },
  chooseTime() {
    wx.showActionSheet({
      itemList: ['09:00 - 21:00', '10:00 - 22:00', '24小时营业'],
      success: (res) => {
        const times = ['09:00 - 21:00', '10:00 - 22:00', '24小时营业'];
        this.setData({ openTime: times[res.tapIndex] });
      }
    });
  },
  chooseLocation() {
    // 微信选址如果不开通权限容易报错，这里做简单输入或保留模拟
    wx.showToast({ title: '可以直接在地址栏手动输入', icon: 'none' });
  },
  async saveStore() {
    if (!this.data.storeName) {
      wx.showToast({ title: '请输入门店名称', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    
    try {
      let imageUrl = this.data.storeImage;
      if (imageUrl && !imageUrl.startsWith('cloud://') && !imageUrl.startsWith('http')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `stores/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`,
          filePath: imageUrl
        });
        imageUrl = uploadRes.fileID;
      }
      
      const db = wx.cloud.database();
      const saveData = {
        name: this.data.storeName,
        phone: this.data.storePhone,
        image: imageUrl,
        isOpen: this.data.isOpen,
        openTime: this.data.openTime,
        address: this.data.address
      };

      if (this.data.isEdit) {
        await db.collection('store').doc(this.data.storeId).update({ data: saveData });
      } else {
        await db.collection('store').add({ data: saveData });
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
  deleteStore() {
    wx.showModal({
      title: '删除警告',
      content: '确定要删除该门店吗？（注意：这不会连带删除该门店相关的订单和员工，请谨慎操作）',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中' });
          try {
            const db = wx.cloud.database();
            await db.collection('store').doc(this.data.storeId).remove();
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
