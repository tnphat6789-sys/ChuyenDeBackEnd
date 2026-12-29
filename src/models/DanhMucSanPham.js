const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

const danhMucSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ten: {
      type: String,
      required: [true, 'Tên danh mục không được để trống'],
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
    collection: 'danh_muc_san_pham',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(danhMucSchema, 'danh_muc_san_pham');

module.exports = mongoose.model('DanhMucSanPham', danhMucSchema);
