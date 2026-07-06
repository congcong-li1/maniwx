Page({
  data: {
    activeTab: 'recommend',
    leftList: [],
    rightList: []
  },
  onShow() {
    this.fetchPosts();
  },
  async fetchPosts() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    
    try {
      const res = await db.collection('post').orderBy('createTime', 'desc').get();
      const posts = res.data;
      
      const leftList = [];
      const rightList = [];
      posts.forEach((item, index) => {
        // 使用首图作为封面
        if (item.images && item.images.length > 0) {
          item.image = item.images[0];
        }
        if (index % 2 === 0) {
          leftList.push(item);
        } else {
          rightList.push(item);
        }
      });
      
      this.setData({ leftList, rightList });
    } catch (e) {
      console.error('获取秀场列表失败', e);
    }
  },
  onTabChange(e) {
    this.setData({ activeTab: e.detail.name });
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
