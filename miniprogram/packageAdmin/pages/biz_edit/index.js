Page({
  data: {
    isEdit: false,
    bizId: '',
    bizName: '',
    bizDesc: '',
    bizIcon: '',
    sortWeight: '10',
    themeColorName: '',
    isOpen: true
  },
  async onLoad(options) {
    if (options.id) {
      wx.showLoading({ title: '加载中' });
      const db = wx.cloud.database();
      try {
        const res = await db.collection('category').doc(options.id).get();
        const data = res.data;
        this.setData({
          isEdit: true,
          bizId: data._id,
          bizName: data.name || '',
          bizDesc: data.desc || '',
          bizIcon: data.icon || '',
          sortWeight: data.sort ? data.sort.toString() : '100',
          themeColorName: data.theme || '默认浅粉色 (Pink)',
          isOpen: data.isActive !== false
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
  onNameChange(e) { this.setData({ bizName: e.detail }); },
  onDescChange(e) { this.setData({ bizDesc: e.detail }); },
  onWeightChange(e) { this.setData({ sortWeight: e.detail }); },
  onStatusChange(e) { this.setData({ isOpen: e.detail }); },
  
  chooseThemeColor() {
    wx.showActionSheet({
      itemList: ['默认浅粉色 (Pink)', '冰透海蓝色 (Blue)', '质感淡紫色 (Purple)', '高级黑金 (Black/Gold)'],
      success: (res) => {
        const list = ['默认浅粉色 (Pink)', '冰透海蓝色 (Blue)', '质感淡紫色 (Purple)', '高级黑金 (Black/Gold)'];
        this.setData({ themeColorName: list[res.tapIndex] });
      }
    });
  },
  
  uploadImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ bizIcon: res.tempFiles[0].tempFilePath });
      }
    });
  },
  
  async saveBiz() {
    if (!this.data.bizName) {
      wx.showToast({ title: '请输入业务线名称', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    try {
      let iconUrl = this.data.bizIcon;
      if (iconUrl && !iconUrl.startsWith('cloud://') && !iconUrl.startsWith('http')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `category/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`,
          filePath: iconUrl
        });
        iconUrl = uploadRes.fileID;
      }
      
      const db = wx.cloud.database();
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const saveData = {
        storeId,
        name: this.data.bizName,
        desc: this.data.bizDesc,
        icon: iconUrl,
        sort: parseInt(this.data.sortWeight) || 100,
        theme: this.data.themeColorName,
        isActive: this.data.isOpen !== false,
        updateTime: db.serverDate()
      };
      
      if (this.data.isEdit) {
        await db.collection('category').doc(this.data.bizId).update({ data: saveData });
      } else {
        saveData.createTime = db.serverDate();
        await db.collection('category').add({ data: saveData });
      }
      
      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    } catch(e) {
      console.error(e);
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },
  
  deleteBiz() {
    wx.showModal({
      title: '删除警告',
      content: '删除后，首页将不再展示该业务入口，该业务下的所有项目也将隐藏。确定删除？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中' });
          const db = wx.cloud.database();
          try {
            await db.collection('category').doc(this.data.bizId).remove();
            wx.hideLoading();
            wx.showToast({ title: '已删除' });
            setTimeout(() => { wx.navigateBack(); }, 1500);
          } catch(e) {
            console.error(e);
            wx.hideLoading();
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});
