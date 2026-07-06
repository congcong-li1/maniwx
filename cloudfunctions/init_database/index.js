const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const mockData = require('./data.js');

// 定义所有需要初始化的集合名称
const collections = [
  'store',
  'role',
  'member_level',
  'banner',
  'category',
  'service',
  'product',
  'staff',
  'booking',
  'order',
  'coupon',
  'post'
];

exports.main = async (event, context) => {
  const result = { success: [], failed: [] };

  const promises = collections.map(async (collName) => {
    try {
      // 1. 尝试先显式创建集合（微信云数据库默认需要先存在集合才能插入）
      try {
        await db.createCollection(collName);
      } catch (createErr) {
        // 如果集合已存在，会抛出错误，我们忽略它继续下一步
      }

      // 2. 获取集合引用
      const coll = db.collection(collName);
      
      // 3. 如果有Mock数据，则批量插入
      if (mockData[collName] && mockData[collName].length > 0) {
        let insertedCount = 0;
        for (const item of mockData[collName]) {
          // 检查是否存在
          const exists = await coll.where({ _id: item._id }).count();
          if (exists.total === 0) {
            await coll.add({ data: item });
            insertedCount++;
          }
        }
        result.success.push({ collection: collName, inserted: insertedCount, status: 'ok' });
      } else {
        result.success.push({ collection: collName, inserted: 0, status: 'no_mock_data_or_empty' });
      }
    } catch (err) {
      console.error(`Error processing collection ${collName}:`, err);
      result.failed.push({ collection: collName, error: err.message });
    }
  });

  await Promise.all(promises);

  return {
    code: 200,
    message: '数据库初始化脚本执行完毕',
    detail: result
  };
};
