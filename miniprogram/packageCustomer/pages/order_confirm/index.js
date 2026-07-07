Page({
  data: {
    address: null,
    goods: [
      { id: 'p1', name: '法式白边高级感穿戴甲', price: '89.00', count: 1, image: 'https://via.placeholder.com/140/FFF0F5/FFB3C6?text=P1' },
      { id: 'p4', name: '进口指缘油深度滋润', price: '45.00', count: 2, image: 'https://via.placeholder.com/140/E0D0FF/FFFFFF?text=P4' }
    ],
    totalPrice: '179.00',
    discountPrice: '17.90',
    actualPrice: '151.10',
    discountLabel: '无折扣',
    remark: '',
    payMethod: 'wechat',
    balance: '0.00'
  },
  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.balance) {
      this.setData({ balance: userInfo.balance });
    }
    const checkoutItems = wx.getStorageSync('checkoutItems');
    if (checkoutItems && checkoutItems.length > 0) {
      this.setData({ goods: checkoutItems });
      this.calculateTotal();
    }
  },
  calculateTotal() {
    let total = 0;
    this.data.goods.forEach(item => {
      total += (Number(item.price) * item.count);
    });

    const userInfo = wx.getStorageSync('userInfo') || {};
    const level = userInfo.level || 'NORMAL';
    let discountRatio = 0.0;
    let discountLabel = '无折扣';
    
    if (level === 'SVIP') {
      discountRatio = 0.2; // 8折
      discountLabel = '8折';
    } else if (level === 'VIP') {
      discountRatio = 0.1; // 9折
      discountLabel = '9折';
    }

    const discountPrice = total * discountRatio;
    const actualPrice = total - discountPrice;

    this.setData({
      totalPrice: total.toFixed(2),
      discountLabel,
      discountPrice: discountPrice.toFixed(2),
      actualPrice: actualPrice.toFixed(2)
    });
  },
  goBack() {
    wx.navigateBack();
  },
  chooseAddress() {
    wx.showToast({ title: '调用微信地址接口', icon: 'none' });
  },
  addRemark() {
    wx.showToast({ title: '备注功能开发中', icon: 'none' });
  },
  onPayMethodChange(e) {
    this.setData({ payMethod: e.detail });
  },
  onClickPayMethod(e) {
    const { name } = e.currentTarget.dataset;
    this.setData({ payMethod: name });
  },
  async submitOrder() {
    if (!this.data.address) {
      // 模拟默认地址
      this.setData({ address: { name: '张女士', phone: '13800138000', detail: '广东省深圳市南山区高新南九道' } });
      wx.showToast({ title: '已自动填入演示地址', icon: 'none' });
      return;
    }
    
    if (!wx.cloud) return;
    wx.showLoading({ title: '支付中...' });
    
    const db = wx.cloud.database();
    const _ = db.command;
    const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
    const userInfo = wx.getStorageSync('userInfo');
    
    try {
      // 1. 生成 order 记录
      await db.collection('order').add({
        data: {
          storeId,
          userName: this.data.address.name,
          userPhone: this.data.address.phone,
          address: this.data.address.detail,
          itemName: this.data.goods.length === 1 ? this.data.goods[0].productName : `${this.data.goods[0].productName}等${this.data.goods.length}件商品`,
          amount: Number(this.data.actualPrice),
          type: 'RETAIL', 
          status: 'PENDING_DELIVERY', // Paid, waiting to ship
          createTime: db.serverDate(),
          goods: this.data.goods.map(g => ({
            productId: g.productId,
            name: g.productName,
            sku: g.sku,
            count: g.count,
            price: g.price
          }))
        }
      });
      
      // 2. 清理购物车并扣减库存 (For demo, doing sequentially. In prod use cloud function for transaction)
      for (const item of this.data.goods) {
        if (item._id) {
          await db.collection('cart').doc(item._id).remove();
        }
        await db.collection('product').doc(item.productId).update({
          data: {
            stock: _.inc(-item.count),
            sales: _.inc(item.count)
          }
        });
      }
      
      wx.hideLoading();
      wx.removeStorageSync('checkoutItems');
      wx.redirectTo({
        url: '/packageCustomer/pages/booking_success/index?type=retail'
      });
    } catch (e) {
      wx.hideLoading();
      console.error(e);
      wx.showToast({ title: '支付失败', icon: 'none' });
    }
  }
});