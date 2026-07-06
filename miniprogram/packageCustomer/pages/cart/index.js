Page({
  data: {
    cartItems: [],
    isAllSelected: false,
    totalPrice: 0,
    totalCount: 0
  },
  onLoad() {
    this.fetchCart();
  },
  async fetchCart() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) return;
    try {
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      const res = await db.collection('cart').where({
        storeId,
        userPhone: userInfo.phone
      }).orderBy('createTime', 'desc').get();
      this.setData({ cartItems: res.data }, this.calculateTotal);
    } catch (e) {
      console.error(e);
    }
  },
  async toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    let selected = false;
    const items = this.data.cartItems.map(item => {
      if (item._id === id) {
        item.selected = !item.selected;
        selected = item.selected;
      }
      return item;
    });
    this.setData({ cartItems: items }, this.calculateTotal);
    
    // Update db in background
    if (wx.cloud) {
      wx.cloud.database().collection('cart').doc(id).update({
        data: { selected }
      });
    }
  },
  async toggleSelectAll() {
    const isAllSelected = !this.data.isAllSelected;
    const items = this.data.cartItems.map(item => {
      item.selected = isAllSelected;
      return item;
    });
    this.setData({ cartItems: items, isAllSelected }, this.calculateTotal);
    
    if (wx.cloud) {
      const userInfo = wx.getStorageSync('userInfo');
      const storeId = wx.getStorageSync('currentStoreId') || 'store_001';
      wx.cloud.database().collection('cart').where({
        storeId, userPhone: userInfo.phone
      }).update({
        data: { selected: isAllSelected }
      });
    }
  },
  async onChangeCount(e) {
    const { id, type } = e.currentTarget.dataset;
    let newCount = 0;
    let remove = false;
    
    const items = this.data.cartItems.map(item => {
      if (item._id === id) {
        if (type === 'minus') {
          if (item.count > 1) {
            item.count--;
            newCount = item.count;
          } else {
            remove = true;
          }
        } else if (type === 'plus') {
          item.count++;
          newCount = item.count;
        }
      }
      return item;
    }).filter(item => {
      return !(remove && item._id === id); // remove from local if count is 1 and minus clicked
    });
    
    this.setData({ cartItems: items }, this.calculateTotal);

    if (wx.cloud) {
      if (remove) {
        wx.cloud.database().collection('cart').doc(id).remove();
      } else if (newCount > 0) {
        wx.cloud.database().collection('cart').doc(id).update({
          data: { count: newCount }
        });
      }
    }
  },
  calculateTotal() {
    let price = 0;
    let count = 0;
    let allSelected = this.data.cartItems.length > 0;
    
    this.data.cartItems.forEach(item => {
      if (item.selected) {
        price += item.price * item.count;
        count += item.count;
      } else {
        allSelected = false;
      }
    });
    
    this.setData({
      totalPrice: price,
      totalCount: count,
      isAllSelected: allSelected
    });
  },
  goMall() {
    wx.switchTab({
      url: '/pages/mall/index'
    });
  },
  checkout() {
    if (this.data.totalCount === 0) return;
    const selectedItems = this.data.cartItems.filter(i => i.selected);
    wx.setStorageSync('checkoutItems', selectedItems);
    
    wx.navigateTo({
      url: '/packageCustomer/pages/order_confirm/index'
    });
  }
});