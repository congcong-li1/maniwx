Page({
  data: {
    admins: [
      { id: 'a1', name: '老板-李总', phone: '138****0001', role: '超级管理员', isActive: true },
      { id: 'a2', name: '财务-张姐', phone: '139****0002', role: '财务审计', isActive: true },
      { id: 'a3', name: '南山店-王店长', phone: '137****0003', role: '店长', isActive: false }
    ]
  },
  goBack() {
    wx.navigateBack();
  },
  onStatusChange(e) {
    const id = e.currentTarget.dataset.id;
    const val = e.detail;
    const list = this.data.admins.map(item => {
      if (item.id === id) {
        if (item.role === '超级管理员' && !val) {
          wx.showToast({ title: '超管不可停用', icon: 'none' });
          return item;
        }
        item.isActive = val;
      }
      return item;
    });
    this.setData({ admins: list });
  },
  addAdmin() {
    wx.showToast({ title: '弹出新增账号表单', icon: 'none' });
  },
  deleteAdmin(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除警告',
      content: '确认删除该管理员权限？',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '已删除' });
          const list = this.data.admins.filter(i => i.id !== id);
          this.setData({ admins: list });
        }
      }
    });
  }
});
