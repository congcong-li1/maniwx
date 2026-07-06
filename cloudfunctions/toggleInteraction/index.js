const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})
const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  
  const { actionType, targetId } = event
  
  if (!actionType || !targetId) {
    return { success: false, msg: 'Missing parameters' }
  }

  const interactColl = db.collection('user_interaction')
  
  try {
    // 检查是否已经存在该互动记录
    const existQuery = await interactColl.where({
      _openid: openid,
      actionType: actionType,
      targetId: targetId
    }).get()

    const isExist = existQuery.data.length > 0
    
    if (isExist) {
      // 如果存在，说明是“取消”操作
      await interactColl.doc(existQuery.data[0]._id).remove()
      
      // 更新目标计数 -1
      await updateTargetCount(actionType, targetId, -1)
      
      return { success: true, action: 'removed' }
    } else {
      // 如果不存在，说明是“添加”操作
      await interactColl.add({
        data: {
          _openid: openid,
          actionType: actionType,
          targetId: targetId,
          createTime: db.serverDate()
        }
      })
      
      // 更新目标计数 +1
      await updateTargetCount(actionType, targetId, 1)
      
      return { success: true, action: 'added' }
    }
  } catch (err) {
    console.error(err)
    return { success: false, error: err }
  }
}

async function updateTargetCount(actionType, targetId, incrementValue) {
  try {
    if (actionType === 'like_post') {
      await db.collection('post').doc(targetId).update({
        data: { likes: _.inc(incrementValue) }
      })
    } else if (actionType === 'fav_post') {
      // 兼容某些系统用 favs，如果有就增加
      try {
        await db.collection('post').doc(targetId).update({
          data: { favs: _.inc(incrementValue) }
        })
      } catch(e) {}
    } else if (actionType === 'follow_user') {
      await db.collection('users').where({ _openid: targetId }).update({
        data: { followers: _.inc(incrementValue) }
      })
    }
  } catch (e) {
    console.error('Update counter error:', e)
  }
}
