// cloudfunctions/getUsers/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const callerId = wxContext.OPENID
  
  const usersColl = db.collection('users')
  const callerQuery = await usersColl.where({ _id: callerId }).get()
  
  if (callerQuery.data.length === 0) return { success: false, msg: '未登录' }
  const callerRole = callerQuery.data[0].role

  let result = []
  if (callerRole === 'admin') {
    // 超管看所有人
    const res = await usersColl.orderBy('createTime', 'desc').get()
    result = res.data
  } else if (callerRole === 'manager') {
    // 店长只能看 customer 和 staff，不能看其他 manager 或 admin
    const _ = db.command
    const res = await usersColl.where({
      role: _.in(['customer', 'staff'])
    }).orderBy('createTime', 'desc').get()
    result = res.data
  } else {
    return { success: false, msg: '无权限' }
  }

  return { success: true, data: result }
}
