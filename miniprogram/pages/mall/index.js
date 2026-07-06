Page({
  data: {
    activeCategory: 'nail_art',
    cartCount: 0,
    categories: [
      { id: 'nail_art', name: '全部商品', icon: 'https://via.placeholder.com/80/FFF0F5/FFB3C6?text=All' }
    ],
    products: []
  },
  onShow() {
    this.fetchProducts();
    this.updateCartCount();
  },
  async fetchProducts(categoryId) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const _ = db.command;
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      // Fetch online products with stock > 0
      const res = await db.collection('product').where({
        storeId,
        isOnline: true,
        stock: _.gt(0)
      }).get();
      
      this.setData({ products: res.data });
    } catch (e) {
      console.error(e);
    }
  },
  async updateCartCount() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return;
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const res = await db.collection('cart').where({
        storeId,
        userPhone: userInfo.phone
      }).get();
      
      let count = 0;
      res.data.forEach(c => count += c.count);
      this.setData({ cartCount: count });
    } catch (e) {
      console.error(e);
    }
  },
  onCategoryClick(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ activeCategory: id });
    // In a real app we'd filter by categoryId if products had them
  },
  goSizeHelper() {
    wx.navigateTo({
      url: '/packageCustomer/pages/size_helper/index'
    });
  },
  goProductDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/packageCustomer/pages/product_detail/index?id=${id}`
    });
  },
  async addToCart(e) {
    if (!wx.cloud) return;
    const item = e.currentTarget.dataset.item;
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return wx.navigateTo({ url: '/pages/login/index' });
    
    wx.showLoading({ title: '加入中' });
    const db = wx.cloud.database();
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      // Check if already in cart
      const existRes = await db.collection('cart').where({
        storeId,
        userPhone: userInfo.phone,
        productId: item._id
      }).get();

      if (existRes.data.length > 0) {
        await db.collection('cart').doc(existRes.data[0]._id).update({
          data: { count: db.command.inc(1) }
        });
      } else {
        await db.collection('cart').add({
          data: {
            storeId,
            userPhone: userInfo.phone,
            productId: item._id,
            productName: item.name,
            price: Number(item.price),
            image: item.image || item.images?.[0],
            count: 1,
            selected: true,
            createTime: db.serverDate()
          }
        });
      }
      wx.hideLoading();
      wx.showToast({ title: '已加入购物车', icon: 'success' });
      this.updateCartCount();
    } catch (err) {
      wx.hideLoading();
      console.error(err);
      wx.showToast({ title: '加入失败', icon: 'none' });
    }
  },
  goCart() {
    wx.navigateTo({
      url: '/packageCustomer/pages/cart/index'
    });
  }
});
