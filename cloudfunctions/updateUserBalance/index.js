const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})
const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const operatorOpenid = wxContext.OPENID
  
  const { targetPhone, amount, type } = event
  
  if (!targetPhone || amount === undefined || !type) {
    return { success: false, msg: 'Missing parameters' }
  }

  const numAmount = Number(amount)
  
  try {
    // 查找目标用户
    const userQuery = await db.collection('users').where({
      phone: targetPhone
    }).get()
    
    if (userQuery.data.length === 0) {
      return { success: false, msg: '找不到该手机号的用户' }
    }
    
    const targetUser = userQuery.data[0]
    const currentBalance = Number(targetUser.balance || 0)
    
    // 如果是扣款，检查余额是否充足
    if (type === 'CONSUME' && currentBalance + numAmount < 0) {
      return { success: false, msg: '余额不足' }
    }
    
    // 写入流水表 balance_log
    await db.collection('balance_log').add({
      data: {
        _openid: targetUser._openid, // 归属人的openid
        phone: targetPhone,
        amount: numAmount,
        type: type, // 'RECHARGE' 或 'CONSUME'
        operatorOpenid: operatorOpenid, // 操作人的openid (店员或本人)
        createTime: db.serverDate()
      }
    })
    
    // 更新用户表余额 (使用原子更新更安全，或者直接设置计算后的值)
    // 注意：微信小程序的 db.command.inc 不能对不存在的字段或者字符串类型很好地工作
    // 为了保险起见，如果旧的是字符串，我们直接用计算好的新数字去 set
    const newBalance = currentBalance + numAmount
    await db.collection('users').doc(targetUser._id).update({
      data: {
        balance: newBalance.toFixed(2)
      }
    })
    
    return { 
      success: true, 
      msg: '操作成功',
      newBalance: newBalance.toFixed(2)
    }
  } catch (err) {
    console.error(err)
    return { success: false, error: err }
  }
}
