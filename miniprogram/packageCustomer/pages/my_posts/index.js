Page({
  data: {
    activeTab: 'notes',
    leftList: [],
    rightList: [],
    userInfo: {}
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({ userInfo });
    }
    this.fetchMyPosts();
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.name });
    this.fetchMyPosts();
  },
  async fetchMyPosts() {
    if (!wx.cloud) return;
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return;
    
    wx.showLoading({ title: '加载中' });
    try {
      const db = wx.cloud.database();
      const _ = db.command;
      
      let queryCondition = {};

      if (this.data.activeTab === 'notes') {
        queryCondition = { authorName: userInfo.nickname || userInfo.name };
      } else {
        const actionMap = { 'fav': 'fav_post', 'liked': 'like_post' };
        const actionType = actionMap[this.data.activeTab];
        
        const interactRes = await db.collection('user_interaction').where({
          _openid: userInfo._openid,
          actionType: actionType
        }).get();
        
        const targetPostIds = interactRes.data.map(item => item.targetId);
        
        if (targetPostIds.length === 0) {
          this.setData({ leftList: [], rightList: [] });
          wx.hideLoading();
          return;
        }
        queryCondition = { _id: _.in(targetPostIds) };
      }

      const res = await db.collection('post').where(queryCondition).orderBy('createTime', 'desc').get();
      
      const leftList = [];
      const rightList = [];
      res.data.forEach((post, index) => {
        // basic fields formatting
        post.image = post.images?.[0] || 'https://via.placeholder.com/300x400/FFF0F5/FFB3C6?text=No+Image';
        post.status = '已发布';
        
        if (index % 2 === 0) {
          leftList.push(post);
        } else {
          rightList.push(post);
        }
      });
      
      this.setData({ leftList, rightList });
    } catch (e) {
      console.error(e);
      wx.showToast({ title: '获取失败', icon: 'none' });
    }
    wx.hideLoading();
  },
  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageCustomer/pages/post_detail/index?id=${id}`
    });
  },
  goPublish() {
    wx.navigateTo({
      url: '/packageCustomer/pages/post_publish/index'
    });
  }
});
