Page({
  data: {
    imageList: [],
    title: '',
    content: '',
    selectedTech: {},
    selectedService: {},
    tags: '',
    tempTag: '',
    showTechPicker: false,
    showServicePicker: false,
    showTagDialog: false,
    techList: [],
    serviceList: []
  },
  async onLoad() {
    this.fetchData();
  },
  async fetchData() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    try {
      const techRes = await db.collection('users').where({ role: 'staff' }).get();
      const serviceRes = await db.collection('service').where({ isOnline: true }).get();
      this.setData({
        techList: techRes.data || [],
        serviceList: serviceRes.data || []
      });
    } catch(e) {
      console.error('获取列表失败', e);
    }
  },
  onChooseImage() {
    const remain = 9 - this.data.imageList.length;
    if (remain <= 0) return;
    
    wx.chooseImage({
      count: remain,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          imageList: this.data.imageList.concat(res.tempFilePaths)
        });
      }
    });
  },
  onDeleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const list = this.data.imageList;
    list.splice(index, 1);
    this.setData({ imageList: list });
  },
  showTechSelector() {
    if (this.data.techList.length === 0) {
      wx.showToast({ title: '暂无可关联的技师', icon: 'none' });
      return;
    }
    this.setData({ showTechPicker: true });
  },
  closeTechPicker() {
    this.setData({ showTechPicker: false });
  },
  onConfirmTech(e) {
    this.setData({
      selectedTech: e.detail.value,
      showTechPicker: false
    });
  },
  showServiceSelector() {
    if (this.data.serviceList.length === 0) {
      wx.showToast({ title: '暂无可关联的项目', icon: 'none' });
      return;
    }
    this.setData({ showServicePicker: true });
  },
  closeServicePicker() {
    this.setData({ showServicePicker: false });
  },
  onConfirmService(e) {
    this.setData({
      selectedService: e.detail.value,
      showServicePicker: false
    });
  },
  showTagInput() {
    this.setData({ showTagDialog: true, tempTag: this.data.tags });
  },
  closeTagDialog() {
    this.setData({ showTagDialog: false });
  },
  onConfirmTag() {
    this.setData({ tags: this.data.tempTag, showTagDialog: false });
  },
  async onPublish() {
    const { title, content, imageList } = this.data;
    if (!title || !content || imageList.length === 0) return;
    
    if (!wx.cloud) {
      wx.showToast({ title: '未开启云开发', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '发布中...', mask: true });
    try {
      // 1. 上传所有图片到云存储
      const uploadPromises = imageList.map((filePath, index) => {
        const cloudPath = `posts/${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}.jpg`;
        return wx.cloud.uploadFile({
          cloudPath: cloudPath,
          filePath: filePath
        });
      });
      const uploadResults = await Promise.all(uploadPromises);
      const fileIDs = uploadResults.map(res => res.fileID);

      // 2. 获取当前用户信息（头像昵称）
      const userInfo = wx.getStorageSync('userInfo') || { nickname: '匿名用户', avatarUrl: '' };

      // 3. 写入数据库
      const db = wx.cloud.database();
      await db.collection('post').add({
        data: {
          title: title,
          content: content,
          images: fileIDs,
          techId: this.data.selectedTech._id || '',
          techName: this.data.selectedTech.name || this.data.selectedTech.nickname || '',
          serviceId: this.data.selectedService._id || '',
          serviceName: this.data.selectedService.name || '',
          tags: this.data.tags || '',
          authorName: userInfo.nickname,
          authorAvatar: userInfo.avatarUrl,
          likes: 0,
          views: 0,
          createTime: db.serverDate()
        }
      });

      wx.hideLoading();
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (e) {
      wx.hideLoading();
      console.error('发布失败', e);
      wx.showToast({ title: '发布失败，请重试', icon: 'none' });
    }
  }
});