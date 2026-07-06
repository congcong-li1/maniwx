// cloudfunctions/updateService/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const callerId = wxContext.OPENID
  
  // 权限校验
  const usersColl = db.collection('users')
  const callerQuery = await usersColl.where({ _id: callerId }).get()
  if (callerQuery.data.length === 0) return { success: false, msg: '未登录' }
  const callerRole = callerQuery.data[0].role
  
  if (callerRole !== 'admin' && callerRole !== 'manager') {
    return { success: false, msg: '无权操作' }
  }

  const { action, id, serviceData } = event;
  const servicesColl = db.collection('services');

  try {
    if (action === 'create') {
      serviceData.createTime = db.serverDate();
      await servicesColl.add({ data: serviceData });
      return { success: true, msg: '创建成功' }
    } else if (action === 'update') {
      await servicesColl.doc(id).update({ data: serviceData });
      return { success: true, msg: '更新成功' }
    } else if (action === 'toggleStatus') {
      const { status } = event;
      await servicesColl.doc(id).update({ data: { status } });
      return { success: true, msg: '状态更新成功' }
    }
    return { success: false, msg: '未知操作' }
  } catch(e) {
    console.error(e)
    return { success: false, msg: '操作失败' }
  }
}
