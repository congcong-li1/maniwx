// cloudfunctions/setRole/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const callerId = wxContext.OPENID
  const { targetId, newRole } = event

  const usersColl = db.collection('users')
  const callerQuery = await usersColl.where({ _id: callerId }).get()
  
  if (callerQuery.data.length === 0) return { success: false, msg: '未登录' }
  const callerRole = callerQuery.data[0].role
  
  // 权限校验
  if (callerRole === 'admin') {
    // 超管可以设置任何角色
  } else if (callerRole === 'manager') {
    // 店长只能把别人设为 staff 或 customer
    if (newRole !== 'staff' && newRole !== 'customer') {
      return { success: false, msg: '越权操作：只能设置为店员或普通用户' }
    }
    // 店长不能改 admin 或其他 manager 的角色（需查被操作人的当前角色）
    const targetQuery = await usersColl.where({ _id: targetId }).get()
    if (targetQuery.data.length > 0 && ['admin', 'manager'].includes(targetQuery.data[0].role)) {
      return { success: false, msg: '越权操作：不能修改同级或上级的权限' }
    }
  } else {
    return { success: false, msg: '无权限' }
  }

  // 执行更新
  await usersColl.doc(targetId).update({
    data: { role: newRole }
  })

  return { success: true, msg: '更新成功' }
}
