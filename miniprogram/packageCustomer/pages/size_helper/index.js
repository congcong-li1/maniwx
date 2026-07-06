Page({
  data: {
    leftThumb: '',
    leftIndex: '',
    leftMiddle: '',
    leftRing: '',
    leftPinky: '',
    rightThumb: '',
    rightIndex: '',
    rightMiddle: '',
    rightRing: '',
    rightPinky: '',
    matchedSize: ''
  },
  onLoad() {
    // 模拟读取用户历史尺寸记录
    const history = wx.getStorageSync('nail_size');
    if (history) {
      this.setData({ ...history });
      this.calculateSize();
    }
  },
  // 监听输入并自动计算尺码
  // 由于小程序的 model:value 不能直接监听，可以通过 blur 或按钮触发，这里我们在保存时计算，或者在输入失焦时计算
  calculateSize() {
    const { leftThumb, leftIndex } = this.data;
    if (leftThumb && leftIndex) {
      // 简单模拟匹配逻辑
      const thumb = parseFloat(leftThumb);
      if (thumb >= 16) {
        this.setData({ matchedSize: 'L' });
      } else if (thumb >= 15) {
        this.setData({ matchedSize: 'M' });
      } else if (thumb >= 14) {
        this.setData({ matchedSize: 'S' });
      } else {
        this.setData({ matchedSize: 'XS' });
      }
    }
  },
  saveSize() {
    this.calculateSize();
    
    // 保存到本地存储或云数据库
    wx.setStorageSync('nail_size', {
      leftThumb: this.data.leftThumb,
      leftIndex: this.data.leftIndex,
      leftMiddle: this.data.leftMiddle,
      leftRing: this.data.leftRing,
      leftPinky: this.data.leftPinky,
      rightThumb: this.data.rightThumb,
      rightIndex: this.data.rightIndex,
      rightMiddle: this.data.rightMiddle,
      rightRing: this.data.rightRing,
      rightPinky: this.data.rightPinky
    });
    
    wx.showToast({
      title: '尺寸已保存',
      icon: 'success'
    });
    
    setTimeout(() => {
      wx.navigateBack();
    }, 1500);
  }
});