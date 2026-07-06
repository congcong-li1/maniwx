const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const userRes = await db.collection('users').where({ _openid: openid }).get();
    
    if (userRes.data.length > 0) {
      // 老用户，直接返回用户信息
      return { success: true, user: userRes.data[0] };
    } else {
      // 新用户，自动静默注册
      const newUser = {
        _openid: openid,
        role: 'customer',
        balance: 0,
        points: 0,
        createTime: db.serverDate(),
        nickname: '微信用户',
        avatarUrl: '',
        phone: ''
      };
      
      const addRes = await db.collection('users').add({ data: newUser });
      newUser._id = addRes._id;
      
      return { success: true, user: newUser, isNew: true };
    }
  } catch (err) {
    console.error('Login Error:', err);
    return { success: false, error: err };
  }
};
