const mongoose = require('mongoose');
const { attachNumericId } = require('../utils/numericId');

const sanPhamSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ten: {
      type: String,
      required: [true, 'Tên sản phẩm không được để trống'],
      trim: true,
    },
    mo_ta: {
      type: String,
      trim: true,
      default: '',
    },
    gia: {
      type: Number,
      required: [true, 'Giá sản phẩm không được để trống'],
      min: [0, 'Giá sản phẩm không được âm'],
    },
    gia_khuyen_mai: {
      type: Number,
      min: [0, 'Giá khuyến mãi không được âm'],
      default: null,
    },
    so_luong_ton: {
      type: Number,
      required: true,
      min: [0, 'Số lượng tồn không được âm'],
      default: 0,
    },
    hinh_anh: {
      type: [String],
      default: [],
    },
    noi_bat: {
      type: Boolean,
      default: false,
    },
    trang_thai: {
      type: Boolean,
      default: true,
    },
    id_danh_muc: {
      type: Number,
      ref: 'DanhMucSanPham',
      required: [true, 'Danh mục sản phẩm không được để trống'],
    },
    id_thuong_hieu: {
      type: Number,
      ref: 'ThuongHieu',
      required: [true, 'Thương hiệu không được để trống'],
    },
    // Các Field bổ sung theo Đề tài 06: Website bán bàn ghế văn phòng
    id_chat_lieu: {
      type: Number,
      ref: 'ChatLieu',
      required: [true, 'Chất liệu sản phẩm không được để trống'],
    },
    ds_id_mau_sac: {
      type: [Number],
      ref: 'MauSac',
      default: [],
    },
    chieu_dai_cm: {
      type: Number,
      required: [true, 'Chiều dài (cm) không được để trống'],
      min: [1, 'Chiều dài phải lớn hơn 0'],
    },
    chieu_rong_cm: {
      type: Number,
      required: [true, 'Chiều rộng (cm) không được để trống'],
      min: [1, 'Chiều rộng phải lớn hơn 0'],
    },
    chieu_cao_cm: {
      type: Number,
      required: [true, 'Chiều cao (cm) không được để trống'],
      min: [1, 'Chiều cao phải lớn hơn 0'],
    },
    tai_trong_kg: {
      type: Number,
      min: [0, 'Tải trọng không được âm'],
      default: 100,
    },
    co_dieu_chinh_do_cao: {
      type: Boolean,
      default: false,
    },
    thoi_gian_bao_hanh_thang: {
      type: Number,
      min: [0, 'Thời gian bảo hành không được âm'],
      default: 12,
    },
    diem_danh_gia_tb: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    so_luot_danh_gia: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'san_pham',
    timestamps: true,
    versionKey: false,
  }
);

sanPhamSchema.index({ ten: 'text', mo_ta: 'text' });
sanPhamSchema.index({ id_danh_muc: 1, id_thuong_hieu: 1, id_chat_lieu: 1, gia: 1 });

attachNumericId(sanPhamSchema, 'san_pham');

module.exports = mongoose.model('SanPham', sanPhamSchema);
