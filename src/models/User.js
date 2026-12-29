const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { attachNumericId } = require('../utils/numericId');

const cartItemSchema = new mongoose.Schema(
  {
    id_san_pham: {
      type: Number,
      ref: 'SanPham',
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
      min: [1, 'Số lượng tối thiểu là 1'],
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    _id: { type: Number },
    ho_ten: {
      type: String,
      required: [true, 'Họ tên không được để trống'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email không được để trống'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email không đúng định dạng'],
    },
    mat_khau: {
      type: String,
      required: [true, 'Mật khẩu không được để trống'],
      minlength: [6, 'Mật khẩu phải có ít nhất 6 ký tự'],
      select: false,
    },
    so_dien_thoai: {
      type: String,
      trim: true,
      default: '',
    },
    dia_chi: {
      type: String,
      trim: true,
      default: '',
    },
    anh_dai_dien: {
      type: String,
      default: '',
    },
    vai_tro: {
      type: String,
      enum: ['admin', 'khach_hang'],
      default: 'khach_hang',
    },
    trang_thai: {
      type: Boolean,
      default: true,
    },
    gio_hang: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false,
  }
);

attachNumericId(userSchema, 'users');

userSchema.pre('save', async function () {
  if (!this.isModified('mat_khau')) return;
  const salt = await bcrypt.genSalt(10);
  this.mat_khau = await bcrypt.hash(this.mat_khau, salt);
});

userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.mat_khau);
};

module.exports = mongoose.model('User', userSchema);
