const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

/**
 * Collection bổ sung 2 (Đề tài 06): Quản lý màu sắc sản phẩm.
 */
const mauSacSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ten: {
      type: String,
      required: [true, 'Tên màu sắc không được để trống'],
      unique: true,
      trim: true,
    },
    ma_mau: {
      type: String,
      required: [true, 'Mã màu không được để trống'],
      trim: true,
      match: [/^#[0-9A-Fa-f]{6}$/, 'Mã màu phải có định dạng hex (#RRGGBB)'],
    },
    trang_thai: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'mau_sac',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(mauSacSchema, 'mau_sac');

module.exports = mongoose.model('MauSac', mauSacSchema);
