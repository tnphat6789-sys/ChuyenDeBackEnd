const Counter = require('../models/Counter');

/**
 * Lấy giá trị _id tự tăng tiếp theo cho một collection.
 */
async function getNextSequence(sequenceName) {
  const counter = await Counter.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

/**
 * Đồng bộ bộ đếm sau khi seed dữ liệu mẫu.
 */
async function syncCounter(sequenceName, maxSeq) {
  await Counter.findByIdAndUpdate(
    sequenceName,
    { $max: { seq: maxSeq } },
    { upsert: true }
  );
}

/**
 * Mongoose plugin tự động gán _id kiểu Number tăng dần khi tạo document mới.
 */
function attachNumericId(schema, sequenceName) {
  schema.pre('save', async function () {
    if (this.isNew && (this._id === undefined || this._id === null)) {
      this._id = await getNextSequence(sequenceName);
    }
  });
}

module.exports = {
  getNextSequence,
  syncCounter,
  attachNumericId,
};
