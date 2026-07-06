// cloudfunctions/updateStaff/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const callerOpenId = wxContext.OPENID
  const { targetId, updateData } = event

  const usersColl = db.collection('users')
  const _ = db.command
  let callerQuery = await usersColl.where(_.or([{ _openid: callerOpenId }, { openid: callerOpenId }])).get()
  
  if (callerQuery.data.length === 0) {
    try {
      const fbQuery = await db.collection('user').where({ _openid: callerOpenId }).get()
      if (fbQuery.data.length > 0) {
        return { success: false, msg: `权限错误：您的账号在老表(user)中具有权限，但在新表(users)中不存在。请去微信开发者工具重新部署 login 云函数！` }
      }
    } catch(e) {}
    return { success: false, msg: `未登录 (新表 users 中找不到您的 openid: ${callerOpenId})` }
  }
  const callerRole = callerQuery.data[0].role
  
  // 权限校验
  if (callerRole === 'admin') {
    // 超管无限制
  } else if (callerRole === 'manager') {
    // 店长限制
    if (updateData.role && updateData.role !== 'staff' && updateData.role !== 'customer') {
      return { success: false, msg: '越权操作：只能设置为店员或普通用户' }
    }
    const targetQuery = await usersColl.doc(targetId).get()
    if (targetQuery.data && ['admin', 'manager'].includes(targetQuery.data.role)) {
      return { success: false, msg: '越权操作：不能修改同级或上级档案' }
    }
  } else {
    return { success: false, msg: '无权限' }
  }

  // 执行更新
  try {
    await usersColl.doc(targetId).update({
      data: updateData
    })
    return { success: true, msg: '更新成功' }
  } catch(e) {
    return { success: false, msg: '更新失败', error: e }
  }
}
