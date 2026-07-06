
Page({
  data: {
    userInfo: {
      nickName: '',
      avatarUrl: '',
      gender: 0,
      birthday: null
    },
    genderStr: '保密',
    birthdayStr: '请选择',
    showGender: false,
    showDate: false,
    genderColumns: ['保密', '男', '女'],
    currentDate: new Date().getTime(),
    minDate: new Date(1950, 0, 1).getTime(),
    maxDate: new Date().getTime()
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo') || {};
    let genderStr = '保密';
    if (userInfo.gender === 1) genderStr = '男';
    if (userInfo.gender === 2) genderStr = '女';
    
    let birthdayStr = '请选择';
    let currentDate = this.data.currentDate;
    if (userInfo.birthday) {
      const date = new Date(userInfo.birthday);
      birthdayStr = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')}`;
      currentDate = date.getTime();
    }
    
    this.setData({
      userInfo,
      genderStr,
      birthdayStr,
      currentDate
    });
  },
  onChangeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.setData({
          'userInfo.avatarUrl': tempFilePath
        });
      }
    });
  },
  onNameChange(e) {
    this.setData({
      'userInfo.nickName': e.detail
    });
  },
  showGenderPicker() { this.setData({ showGender: true }); },
  closeGenderPicker() { this.setData({ showGender: false }); },
  onGenderConfirm(e) {
    const { index, value } = e.detail;
    this.setData({
      'userInfo.gender': index,
      genderStr: value,
      showGender: false
    });
  },
  showDatePicker() { this.setData({ showDate: true }); },
  closeDatePicker() { this.setData({ showDate: false }); },
  onDateConfirm(e) {
    const date = new Date(e.detail);
    const dateStr = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')}`;
    this.setData({
      'userInfo.birthday': e.detail,
      birthdayStr: dateStr,
      currentDate: e.detail,
      showDate: false
    });
  },
  saveProfile() {
    if (!this.data.userInfo.nickName) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中' });
    setTimeout(() => {
      wx.hideLoading();
      wx.setStorageSync('userInfo', this.data.userInfo);
      wx.showToast({ title: '保存成功', icon: 'success' });
      
      // Update settings page if it's there
      const pages = getCurrentPages();
      if(pages.length > 1) {
        const prePage = pages[pages.length - 2];
        // user/index is two levels back usually
        const prePrePage = pages[pages.length - 3];
        if(prePage.checkLoginStatus) prePage.checkLoginStatus();
        if(prePrePage && prePrePage.checkLoginStatus) prePrePage.checkLoginStatus();
      }
      setTimeout(() => {
        wx.navigateBack();
      }, 1000);
    }, 800);
  }
});
