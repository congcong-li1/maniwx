Page({
  data: {
    statusBarHeight: 44,
    navBarHeight: 44,
    fileList: [],
    title: '',
    desc: ''
  },
  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
    const statusBarHeight = sysInfo.statusBarHeight;
    const navBarHeight = (menuButtonInfo.top - statusBarHeight) * 2 + menuButtonInfo.height;
    this.setData({
      statusBarHeight,
      navBarHeight
    });
  },
  goBack() {
    wx.navigateBack();
  },
  afterRead(event) {
    const { file } = event.detail;
    // 当设置 mutiple 为 true 时, file 为数组格式，否则为对象格式
    const { fileList = [] } = this.data;
    fileList.push({ ...file, url: file.url });
    this.setData({ fileList });
  },
  deleteFile(event) {
    const { index } = event.detail;
    const { fileList } = this.data;
    fileList.splice(index, 1);
    this.setData({ fileList });
  },
  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },
  onDescInput(e) {
    this.setData({ desc: e.detail.value });
  },
  doPublish() {
    if (!this.data.fileList.length) {
      wx.showToast({ title: '请上传图片', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '发布中...' });
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }, 1500);
  }
});
