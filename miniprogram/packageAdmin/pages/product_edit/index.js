Page({
  data: {
    isEdit: false,
    productId: '',
    productName: '',
    productImage: '',
    price: '',
    stock: '',
    isOnline: true
  },
  async onLoad(options) {
    if (options.id) {
      this.setData({ isEdit: true, productId: options.id });
      wx.showLoading({ title: '加载中' });
      const db = wx.cloud.database();
      try {
        const res = await db.collection('product').doc(options.id).get();
        const data = res.data;
        this.setData({
          productName: data.name || '',
          productImage: data.image || '',
          price: data.price || '',
          stock: data.stock || '',
          isOnline: data.isOnline !== false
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
  onNameChange(e) { this.setData({ productName: e.detail }); },
  onPriceChange(e) { this.setData({ price: e.detail }); },
  onStockChange(e) { this.setData({ stock: e.detail }); },
  onStatusChange(e) { this.setData({ isOnline: e.detail }); },
  
  uploadImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ productImage: res.tempFilePaths[0] });
      }
    });
  },
  async saveProduct() {
    if (!this.data.productName || !this.data.price || !this.data.stock) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    
    try {
      let imageUrl = this.data.productImage;
      if (imageUrl && !imageUrl.startsWith('cloud://') && !imageUrl.startsWith('http')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `products/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`,
          filePath: imageUrl
        });
        imageUrl = uploadRes.fileID;
      }

      const db = wx.cloud.database();
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      
      const saveData = {
        storeId,
        name: this.data.productName,
        price: this.data.price,
        stock: Number(this.data.stock),
        image: imageUrl,
        isOnline: this.data.isOnline,
        updateTime: db.serverDate()
      };

      if (this.data.isEdit) {
        await db.collection('product').doc(this.data.productId).update({ data: saveData });
      } else {
        saveData.sales = 0; // default sales for new product
        saveData.createTime = db.serverDate();
        await db.collection('product').add({ data: saveData });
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
  deleteProduct() {
    wx.showModal({
      title: '删除警告',
      content: '确定要删除该商品吗？（建议直接下架处理）',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中' });
          try {
            const db = wx.cloud.database();
            await db.collection('product').doc(this.data.productId).remove();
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
