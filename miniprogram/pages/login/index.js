const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0';

Page({
  data: {
    statusBarHeight: 44,
    navBarHeight: 44,
    avatarUrl: '',
    nickname: '',
    phone: '',
    defaultAvatar
  },
  async onLoad() {
    this.initNav();
    // 自动发起一次云鉴权保证底表有记录，并尝试获取已有信息
    wx.showLoading({ title: '加载中' });
    const user = await getApp().doLogin();
    wx.hideLoading();
    if (user) {
      if (user.avatarUrl) this.setData({ avatarUrl: user.avatarUrl });
      if (user.nickname && user.nickname !== '微信用户') this.setData({ nickname: user.nickname });
      if (user.phone) this.setData({ phone: user.phone });
    }
  },
  initNav() {
    const sysInfo = wx.getSystemInfoSync();
    const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
    const statusBarHeight = sysInfo.statusBarHeight;
    const navBarHeight = (menuButtonInfo.top - statusBarHeight) * 2 + menuButtonInfo.height;
    this.setData({ statusBarHeight, navBarHeight });
  },
  goBack() {
    wx.navigateBack();
  },
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    this.setData({ avatarUrl });
  },
  onInputNickname(e) {
    this.setData({ nickname: e.detail.value });
  },
  onInputPhone(e) {
    this.setData({ phone: e.detail.value });
  },
  async onSubmit() {
    const { avatarUrl, nickname, phone } = this.data;
    if (!avatarUrl || avatarUrl === defaultAvatar) {
      return wx.showToast({ title: '请选择头像', icon: 'none' });
    }
    if (!nickname) {
      return wx.showToast({ title: '请输入昵称', icon: 'none' });
    }
    if (!phone || phone.length !== 11) {
      return wx.showToast({ title: '请输入11位手机号', icon: 'none' });
    }

    wx.showLoading({ title: '保存中' });
    try {
      // 1. 检查是否需要上传新头像
      let fileID = avatarUrl;
      if (!avatarUrl.startsWith('cloud://') && !avatarUrl.startsWith('https://')) {
        const cloudPath = `avatars/${Date.now()}-${Math.floor(Math.random()*1000)}.jpg`;
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath,
          filePath: avatarUrl
        });
        fileID = uploadRes.fileID;
      }

      // 2. 更新数据库
      const updateRes = await wx.cloud.callFunction({
        name: 'updateUserProfile',
        data: {
          avatarUrl: fileID,
          nickname: nickname,
          phone: phone
        }
      });

      if (updateRes.result.success) {
        // 3. 刷新本地存储的 userInfo
        let userInfo = wx.getStorageSync('userInfo') || {};
        userInfo.avatarUrl = fileID;
        userInfo.nickname = nickname;
        userInfo.phone = phone;
        wx.setStorageSync('userInfo', userInfo);
        wx.setStorageSync('isLogin', true);

        wx.hideLoading();
        wx.showToast({ title: '授权成功' });
        setTimeout(() => {
          wx.navigateBack();
        }, 1000);
      } else {
        wx.hideLoading();
        wx.showToast({ title: '更新失败', icon: 'none' });
      }
    } catch(e) {
      wx.hideLoading();
      console.error('上传失败', e);
      wx.showToast({ title: '上传失败', icon: 'none' });
    }
  }
});
