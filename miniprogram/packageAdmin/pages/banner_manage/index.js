Page({
  data: {
    banners: [],
    showPopup: false,
    showTheme: false,
    editIndex: -1,
    currentForm: {},
    themeColumns: ['bg-1 (粉色系)', 'bg-2 (香槟橙)', 'bg-3 (薰衣草紫)']
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const res = await db.collection('banner').where({ storeId }).orderBy('sort', 'asc').get();
      this.setData({ banners: res.data });
    } catch (e) {
      console.error(e);
    }
  },
  onAdd() {
    this.setData({
      editIndex: -1,
      currentForm: { title: '', btnText: '点击查看', bgClass: 'bg-1', image: '', isActive: true, sort: 1 },
      showPopup: true
    });
  },
  onEdit(e) {
    const index = e.currentTarget.dataset.index;
    const form = JSON.parse(JSON.stringify(this.data.banners[index]));
    this.setData({ editIndex: index, currentForm: form, showPopup: true });
  },
  async onDelete(e) {
    const index = e.currentTarget.dataset.index;
    const id = this.data.banners[index]._id;
    wx.showModal({
      title: '提示',
      content: '确认删除该轮播图？',
      success: async (res) => {
        if (res.confirm && id) {
          wx.showLoading({ title: '删除中...' });
          const db = wx.cloud.database();
          await db.collection('banner').doc(id).remove();
          wx.hideLoading();
          this.loadData();
        }
      }
    });
  },
  onClosePopup() { this.setData({ showPopup: false }); },
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    let val = e.detail;
    // 如果是 Switch 组件，e.detail 就是布尔值，不需要从 event.detail.value 里取
    this.setData({ [`currentForm.${field}`]: val });
  },
  showThemePicker() { this.setData({ showTheme: true }); },
  closeThemePicker() { this.setData({ showTheme: false }); },
  onThemeConfirm(e) {
    const { value } = e.detail;
    const bg = value.split(' ')[0];
    this.setData({ 'currentForm.bgClass': bg, showTheme: false });
  },
  onChooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ 'currentForm.image': res.tempFilePaths[0] });
      }
    });
  },
  async onSave() {
    const { currentForm, editIndex } = this.data;
    if(!currentForm.title) return wx.showToast({ title: '请输入主标题', icon: 'none' });
    
    wx.showLoading({ title: '保存中...', mask: true });
    try {
      let imageUrl = currentForm.image;
      // If it's a local temp path, upload it to cloud
      if (imageUrl && !imageUrl.startsWith('cloud://') && !imageUrl.startsWith('http')) {
        const cloudPath = `banners/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`;
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath,
          filePath: imageUrl
        });
        imageUrl = uploadRes.fileID;
      }

      const db = wx.cloud.database();
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      
      const saveData = {
        storeId,
        title: currentForm.title,
        btnText: currentForm.btnText,
        bgClass: currentForm.bgClass,
        image: imageUrl,
        isActive: currentForm.isActive !== false,
        sort: currentForm.sort || 1,
        updateTime: db.serverDate()
      };

      if (editIndex === -1 || !currentForm._id) {
        saveData.createTime = db.serverDate();
        await db.collection('banner').add({ data: saveData });
      } else {
        await db.collection('banner').doc(currentForm._id).update({ data: saveData });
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
