App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        // env 参数决定接下来小程序发起的云开发调用（wx.cloud.xxx）会默认请求到哪个云环境的资源
        // 此处填入环境 ID，这里使用默认环境（建议替换为您实际的 env id）
        env: 'beauty-d5gk341w0ba74d042',
        traceUser: true,
      });
    }
    // 初始化逻辑
    console.log('App Launch');
  },
  
  // 全局静默云端登录与鉴权
  doLogin: async function () {
    try {
      const res = await wx.cloud.callFunction({
        name: 'login'
      });
      if (res.result.success) {
        const user = res.result.user;
        wx.setStorageSync('userRole', user.role);
        wx.setStorageSync('userInfo', user);
        
        // 只有当用户真的修改过头像/昵称（非默认的“微信用户”），或者是从登录页明确授权过，才视为真实 isLogin
        if (user.nickname !== '微信用户' && user.avatarUrl) {
          wx.setStorageSync('isLogin', true);
        }
        
        return user;
      }
    } catch (e) {
      console.error('云登录失败:', e);
    }
    return null;
  },
  globalData: {
    userInfo: null
  }
});
