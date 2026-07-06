Page({
  data: {
    postId: '',
    post: {
      images: [],
      title: '',
      content: '',
      tags: [],
      authorName: '',
      authorAvatar: '',
      publishTime: '',
      likes: 0,
      relatedService: null,
      relatedTech: null,
      comments: []
    },
    isLiked: false,
    isFav: false,
    isFollowed: false
  },
  onLoad(options) {
    if (options.id) {
      this.setData({ postId: options.id });
      this.fetchPost(options.id);
    }
  },
  async fetchPost(id) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    
    wx.showLoading({ title: '加载中' });
    try {
      const res = await db.collection('post').doc(id).get();
      const data = res.data;
      
      // 简单处理时间格式
      let timeStr = '';
      if (data.createTime) {
        const d = new Date(data.createTime);
        timeStr = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
      }
      
      this.setData({ 
        post: {
          ...data,
          publishTime: timeStr,
          comments: [] // 暂时不加载评论，保持清爽
        }
      });
      
      db.collection('post').doc(id).update({
        data: { views: db.command.inc(1) }
      });

      this.checkInteractions(id, data._openid);
    } catch (e) {
      console.error('获取详情失败', e);
      wx.showToast({ title: '帖子不存在或已删除', icon: 'none' });
    }
    wx.hideLoading();
  },
  goBookSame() {
    const { relatedService, relatedTech } = this.data.post;
    if (relatedService) {
      wx.navigateTo({
        url: `/packageCustomer/pages/service_detail/index?id=${relatedService._id}`
      });
    }
  },
  async checkInteractions(postId, authorOpenId) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    const openid = wx.getStorageSync('userInfo')._openid;
    if (!openid) return; // 未登录

    try {
      // 一次性查出当前用户对该帖子/作者的所有互动
      const res = await db.collection('user_interaction').where({
        _openid: openid,
        targetId: _.in([postId, authorOpenId])
      }).get();

      let isLiked = false;
      let isFav = false;
      let isFollowed = false;

      res.data.forEach(item => {
        if (item.actionType === 'like_post' && item.targetId === postId) isLiked = true;
        if (item.actionType === 'fav_post' && item.targetId === postId) isFav = true;
        if (item.actionType === 'follow_user' && item.targetId === authorOpenId) isFollowed = true;
      });

      this.setData({ isLiked, isFav, isFollowed });
    } catch (e) {
      console.error('获取互动状态失败', e);
    }
  },
  async handleToggle(actionType, targetId, stateKey, countKey) {
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    wx.showLoading({ title: '处理中' });
    try {
      const res = await wx.cloud.callFunction({
        name: 'toggleInteraction',
        data: { actionType, targetId }
      });
      
      if (res.result && res.result.success) {
        const isAdded = res.result.action === 'added';
        // 乐观更新本地 UI
        this.setData({
          [stateKey]: isAdded,
          [`post.${countKey}`]: isAdded ? (this.data.post[countKey] || 0) + 1 : Math.max(0, (this.data.post[countKey] || 0) - 1)
        });
      }
    } catch (e) {
      console.error(e);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
    wx.hideLoading();
  },
  toggleLike() {
    this.handleToggle('like_post', this.data.postId, 'isLiked', 'likes');
  },
  toggleFav() {
    this.handleToggle('fav_post', this.data.postId, 'isFav', 'favs');
  },
  toggleFollow() {
    if (!this.data.post._openid) return;
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo._openid === this.data.post._openid) {
      wx.showToast({ title: '不能关注自己', icon: 'none' });
      return;
    }
    // 关注作者不需要增加帖子里的某个count，所以不传第四个参数
    this.handleToggle('follow_user', this.data.post._openid, 'isFollowed', 'dummy');
  }
});