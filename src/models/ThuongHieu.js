const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

const thuongHieuSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ten: {
      type: String,
      required: [true, 'Tên thương hiệu không được để trống'],
      unique: true,
      trim: true,
    },
    mo_ta: {
      type: String,
      trim: true,
      default: '',
    },
    // Field bổ sung theo Đề tài 06
    quoc_gia: {
      type: String,
      trim: true,
      default: 'Việt Nam',
    },
    chinh_sach_bao_hanh: {
      type: String,
      trim: true,
      default: 'Bảo hành chính hãng 12 - 24 tháng',
    },
    trang_thai: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'thuong_hieu',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(thuongHieuSchema, 'thuong_hieu');

module.exports = mongoose.model('ThuongHieu', thuongHieuSchema);
