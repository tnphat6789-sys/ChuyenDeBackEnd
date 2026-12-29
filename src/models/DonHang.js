const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

const orderItemSchema = new mongoose.Schema(
  {
    id_san_pham: {
      type: Number,
      ref: 'SanPham',
      required: true,
    },
    ten_san_pham: {
      type: String,
      required: true,
    },
    id_mau_sac: {
      type: Number,
      ref: 'MauSac',
      default: null,
    },
    so_luong: {
      type: Number,
      required: true,
      min: 1,
    },
    don_gia: {
      type: Number,
      required: true,
      min: 0,
    },
    thanh_tien: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const donHangSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ma_don_hang: {
      type: String,
      unique: true,
      required: true,
    },
    id_user: {
      type: Number,
      ref: 'User',
      required: true,
    },
    chi_tiet_don_hang: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Đơn hàng phải có ít nhất một sản phẩm',
      },
    },
    tong_tien: {
      type: Number,
      required: true,
      min: 0,
    },
    nguoi_nhan: {
      ho_ten: { type: String, required: true, trim: true },
      so_dien_thoai: { type: String, required: true, trim: true },
      dia_chi: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
    },
    ghi_chu: {
      type: String,
      default: '',
      trim: true,
    },
    phuong_thuc_thanh_toan: {
      type: String,
      enum: ['COD', 'CHUYEN_KHOAN'],
      default: 'COD',
    },
    trang_thai: {
      type: String,
      enum: ['cho_xac_nhan', 'da_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'],
      default: 'cho_xac_nhan',
    },
    ngay_dat: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'don_hang',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(donHangSchema, 'don_hang');

module.exports = mongoose.model('DonHang', donHangSchema);
