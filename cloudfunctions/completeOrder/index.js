const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { orderId } = event;
  
  if (!orderId) {
    return { success: false, msg: '缺少订单ID' };
  }

  const transaction = await db.startTransaction();

  try {
    // 1. 获取订单信息
    const orderRes = await transaction.collection('order').doc(orderId).get();
    const order = orderRes.data;

    if (!order) {
      await transaction.rollback();
      return { success: false, msg: '订单不存在' };
    }

    if (order.status !== 'PENDING_SERVICE') {
      await transaction.rollback();
      return { success: false, msg: '订单状态不是待服务，无法核销' };
    }

    // 2. 计算尾款
    const totalAmount = Number(order.amount) || 0;
    const depositPaid = Number(order.depositPaid) || 0;
    const remainingAmount = totalAmount - depositPaid;

    // 3. 处理尾款扣除
    if (remainingAmount > 0) {
      if (!order.userPhone) {
        await transaction.rollback();
        return { success: false, msg: '订单缺失用户手机号，无法扣款' };
      }

      // 获取用户
      const userRes = await transaction.collection('users').where({ phone: order.userPhone }).get();
      if (userRes.data.length === 0) {
        await transaction.rollback();
        return { success: false, msg: '未找到对应用户' };
      }

      const user = userRes.data[0];
      const currentBalance = Number(user.balance || 0);

      if (currentBalance < remainingAmount) {
        await transaction.rollback();
        return { success: false, msg: `用户余额不足以支付尾款 ${remainingAmount}元。当前余额：${currentBalance}元` };
      }

      // 扣减用户余额
      await transaction.collection('users').doc(user._id).update({
        data: {
          balance: _.inc(-remainingAmount)
        }
      });

      // 记录流水
      await transaction.collection('balance_log').add({
        data: {
          userId: user._id,
          phone: user.phone,
          amount: -remainingAmount,
          type: 'CONSUME_FINAL',
          orderId: orderId,
          createTime: db.serverDate()
        }
      });
    }

    // 4. 更新订单状态
    await transaction.collection('order').doc(orderId).update({
      data: {
        status: 'COMPLETED',
        finalPaid: remainingAmount,
        completeTime: db.serverDate()
      }
    });

    await transaction.commit();

    return { 
      success: true, 
      msg: '核销成功',
      remainingDeducted: remainingAmount
    };

  } catch (err) {
    console.error(err);
    await transaction.rollback();
    return { success: false, msg: '系统异常，核销失败', error: err };
  }
};
