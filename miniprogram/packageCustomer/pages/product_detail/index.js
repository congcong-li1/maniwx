Page({
  data: {
    product: {
      id: 'p1',
      name: '法式白边高级感穿戴甲 极光粉渐变 手工定制款',
      desc: '进口树脂材质 / 环保无毒 / 10分钟快手变美',
      price: '89.00',
      originalPrice: '129.00',
      stock: 120,
      images: [
        'https://via.placeholder.com/750/FFF0F5/FFB3C6?text=Product+1',
        'https://via.placeholder.com/750/E0D0FF/FFFFFF?text=Product+2'
      ],
      detailImages: [
        'https://via.placeholder.com/750x1000/FFF0F5/FFB3C6?text=Detail+1'
      ],
      skus: ['XS', 'S', 'M', 'L']
    },
    skuVisible: false,
    selectedSku: '',
    buyCount: 1,
    cartCount: 2,
    actionType: '' // 'cart' or 'buy'
  },
  async onLoad(options) {
    const id = options.id;
    if (!wx.cloud || !id) return;
    
    wx.showLoading({ title: '加载中' });
    const db = wx.cloud.database();
    try {
      const res = await db.collection('product').doc(id).get();
      if (res.data) {
        // default skus if none
        if (!res.data.skus || res.data.skus.length === 0) {
          res.data.skus = ['默认规格'];
        }
        this.setData({ product: res.data });
      }
      this.updateCartCount();
    } catch (e) {
      console.error(e);
      wx.showToast({ title: '获取商品失败', icon: 'none' });
    }
    wx.hideLoading();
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
  goBack() {
    wx.navigateBack();
  },
  goCart() {
    wx.navigateTo({
      url: '/packageCustomer/pages/cart/index'
    });
  },
  showSkuPopup() {
    this.setData({ skuVisible: true, actionType: '' });
  },
  hideSkuPopup() {
    this.setData({ skuVisible: false });
  },
  addCart() {
    this.setData({ skuVisible: true, actionType: 'cart' });
  },
  buyNow() {
    this.setData({ skuVisible: true, actionType: 'buy' });
  },
  onSelectSku(e) {
    this.setData({ selectedSku: e.currentTarget.dataset.val });
  },
  onCountChange(e) {
    this.setData({ buyCount: e.detail });
  },
  async confirmSku() {
    if (!this.data.selectedSku) {
      wx.showToast({ title: '请选择规格', icon: 'none' });
      return;
    }
    
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return wx.navigateTo({ url: '/pages/login/index' });

    this.hideSkuPopup();
    
    if (this.data.actionType === 'cart' || this.data.actionType === 'buy') {
      wx.showLoading({ title: '处理中' });
      const db = wx.cloud.database();
      try {
        const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
        const item = this.data.product;
        const sku = this.data.selectedSku;
        
        // Check if already in cart with same sku
        const existRes = await db.collection('cart').where({
          storeId,
          userPhone: userInfo.phone,
          productId: item._id,
          sku: sku
        }).get();

        if (existRes.data.length > 0) {
          await db.collection('cart').doc(existRes.data[0]._id).update({
            data: { count: db.command.inc(this.data.buyCount) }
          });
        } else {
          await db.collection('cart').add({
            data: {
              storeId,
              userPhone: userInfo.phone,
              productId: item._id,
              productName: item.name,
              sku: sku,
              price: Number(item.price),
              image: item.image || item.images?.[0],
              count: this.data.buyCount,
              selected: true,
              createTime: db.serverDate()
            }
          });
        }
        wx.hideLoading();
        
        if (this.data.actionType === 'cart') {
          wx.showToast({ title: '已加入购物车', icon: 'success' });
          this.updateCartCount();
        } else {
          wx.navigateTo({
            url: '/packageCustomer/pages/order_confirm/index'
          });
        }
      } catch (err) {
        wx.hideLoading();
        console.error(err);
        wx.showToast({ title: '操作失败', icon: 'none' });
      }
    }
  }
});