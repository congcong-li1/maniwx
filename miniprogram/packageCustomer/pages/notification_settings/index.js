Page({
  data: {
    orderNotify: true,
    marketNotify: false
  },
  onChangeOrder(e) { this.setData({ orderNotify: e.detail }); },
  onChangeMarket(e) { this.setData({ marketNotify: e.detail }); }
});
