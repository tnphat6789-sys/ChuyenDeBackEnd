const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

const danhGiaSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    id_san_pham: {
      type: Number,
      ref: 'SanPham',
      required: [true, 'Mã sản phẩm không được để trống'],
    },
    id_user: {
      type: Number,
      ref: 'User',
      required: [true, 'Mã người dùng không được để trống'],
    },
    so_sao: {
      type: Number,
      required: [true, 'Số sao đánh giá không được để trống'],
      min: [1, 'Số sao tối thiểu là 1'],
      max: [5, 'Số sao tối đa là 5'],
    },
    binh_luan: {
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
    collection: 'danh_gia_san_pham',
    timestamps: true,
    versionKey: false,
  }
);

danhGiaSchema.index({ id_san_pham: 1, id_user: 1 });

attachNumericId(danhGiaSchema, 'danh_gia_san_pham');

module.exports = mongoose.model('DanhGiaSanPham', danhGiaSchema);
