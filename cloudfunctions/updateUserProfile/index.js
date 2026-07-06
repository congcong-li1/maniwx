const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { avatarUrl, nickname, phone } = event;

  if (!avatarUrl || !nickname) {
    return { success: false, message: 'Missing parameters' };
  }

  try {
    await db.collection('users').where({ _openid: openid }).update({
      data: {
        avatarUrl: avatarUrl,
        nickname: nickname,
        phone: phone,
        updateTime: db.serverDate()
      }
    });

    return { success: true, message: 'Profile updated' };
  } catch (err) {
    console.error('Update Profile Error:', err);
    return { success: false, error: err };
  }
};
