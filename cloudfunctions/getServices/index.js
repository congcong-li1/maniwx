// cloudfunctions/getServices/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { all } = event; // if all=true, return all (even offline ones) for admin
  
  const query = all ? {} : { status: true };

  try {
    const res = await db.collection('services')
      .where(query)
      .orderBy('createTime', 'desc')
      .get()
    return { success: true, data: res.data }
  } catch(e) {
    console.error(e)
    return { success: false, msg: '获取服务失败' }
  }
}
