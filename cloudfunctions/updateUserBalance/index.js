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
  
  const { targetPhone, amount, giftAmount, type } = event
  
  if (!targetPhone || amount === undefined || !type) {
    return { success: false, msg: 'Missing parameters' }
  }

  const numAmount = Number(amount)
  const numGift = Number(giftAmount || 0)
  const totalAdd = numAmount + numGift
  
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
    if (type === 'CONSUME' && currentBalance + totalAdd < 0) {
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

    // 写入赠送金额流水
    if (numGift > 0) {
      await db.collection('balance_log').add({
        data: {
          _openid: targetUser._openid,
          phone: targetPhone,
          amount: numGift,
          type: 'RECHARGE_GIFT',
          operatorOpenid: operatorOpenid,
          createTime: db.serverDate()
        }
      })
    }
    
    // 更新用户表余额
    const newBalance = currentBalance + totalAdd
    await db.collection('users').doc(targetUser._id).update({
      data: {
        balance: newBalance.toFixed(2)
      }
    })

    // 写入赠送卡券记录 (如果在云端环境直接写入，可绕过一切客户端权限限制)
    const { giftVoucherTitle, giftVoucherCount } = event
    if (giftVoucherTitle && giftVoucherTitle.trim()) {
      const countNum = Number(giftVoucherCount) || 1
      await db.collection('user_vouchers').add({
        data: {
          userId: targetUser._id,
          userPhone: targetPhone,
          userName: targetUser.nickname || '顾客',
          title: giftVoucherTitle.trim(),
          totalCount: countNum,
          remainingCount: countNum,
          status: 'unused',
          createTime: db.serverDate(),
          source: 'RECHARGE'
        }
      })
    }
    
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
