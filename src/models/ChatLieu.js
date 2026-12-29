const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

/**
 * Collection bổ sung 1 (Đề tài 06): Quản lý chất liệu nội thất.
 */
const chatLieuSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ten: {
      type: String,
      required: [true, 'Tên chất liệu không được để trống'],
      unique: true,
      trim: true,
    },
    mo_ta: {
      type: String,
      trim: true,
      default: '',
    },
    trang_thai: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'chat_lieu',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(chatLieuSchema, 'chat_lieu');

module.exports = mongoose.model('ChatLieu', chatLieuSchema);
