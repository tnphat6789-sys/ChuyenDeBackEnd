const User = require('../models/User');
const DanhMucSanPham = require('../models/DanhMucSanPham');
const ThuongHieu = require('../models/ThuongHieu');
const ChatLieu = require('../models/ChatLieu');
const MauSac = require('../models/MauSac');
const SanPham = require('../models/SanPham');
const DonHang = require('../models/DonHang');
const DanhGiaSanPham = require('../models/DanhGiaSanPham');
const asyncHandler = require('../utils/asyncHandler');

/**
 * 1. Thống kê tổng quan bằng countDocuments() và Aggregation.
 */
exports.getOverviewStats = asyncHandler(async (req, res) => {
  const [
    tong_nguoi_dung,
    tong_khach_hang,
    tong_danh_muc,
    tong_thuong_hieu,
    tong_chat_lieu,
    tong_mau_sac,
    tong_san_pham,
    san_pham_het_hang,
    tong_don_hang,
    tong_danh_gia,
    doanhThuAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ vai_tro: 'khach_hang' }),
    DanhMucSanPham.countDocuments(),
    ThuongHieu.countDocuments(),
    ChatLieu.countDocuments(),
    MauSac.countDocuments(),
    SanPham.countDocuments(),
    SanPham.countDocuments({ so_luong_ton: 0 }),
    DonHang.countDocuments(),
    DanhGiaSanPham.countDocuments(),
    DonHang.aggregate([
      { $match: { trang_thai: 'hoan_thanh' } },
      {
        $group: {
          _id: null,
          tong_doanh_thu: { $sum: '$tong_tien' },
          so_don_hoan_thanh: { $sum: 1 },
        },
      },
    ]),
  ]);

  const revenueSummary = doanhThuAgg[0] || { tong_doanh_thu: 0, so_don_hoan_thanh: 0 };

  res.json({
    success: true,
    data: {
      tong_nguoi_dung,
      tong_khach_hang,
      tong_danh_muc,
      tong_thuong_hieu,
      tong_chat_lieu,
      tong_mau_sac,
      tong_san_pham,
      san_pham_het_hang,
      tong_don_hang,
      tong_danh_gia,
      so_don_hoan_thanh: revenueSummary.so_don_hoan_thanh,
      tong_doanh_thu: revenueSummary.tong_doanh_thu,
    },
  });
});

/**
 * 2. Thống kê sản phẩm theo danh mục hoặc thương hiệu (?nhom_theo=thuong_hieu).
 */
exports.getProductsByCategoryOrBrand = asyncHandler(async (req, res) => {
  const byBrand = req.query.nhom_theo === 'thuong_hieu';
  const lookupFrom = byBrand ? 'thuong_hieu' : 'danh_muc_san_pham';
  const localField = byBrand ? 'id_thuong_hieu' : 'id_danh_muc';

  const result = await SanPham.aggregate([
    {
      $group: {
        _id: `$${localField}`,
        so_luong_san_pham: { $sum: 1 },
        tong_ton_kho: { $sum: '$so_luong_ton' },
        gia_trung_binh: { $avg: '$gia' },
      },
    },
    {
      $lookup: {
        from: lookupFrom,
        localField: '_id',
        foreignField: '_id',
        as: 'thong_tin',
      },
    },
    { $unwind: { path: '$thong_tin', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        ten: { $ifNull: ['$thong_tin.ten', 'Không xác định'] },
        so_luong_san_pham: 1,
        tong_ton_kho: 1,
        gia_trung_binh: { $round: ['$gia_trung_binh', 0] },
      },
    },
    { $sort: { so_luong_san_pham: -1 } },
  ]);

  res.json({
    success: true,
    nhom_theo: byBrand ? 'thuong_hieu' : 'danh_muc',
    data: result,
  });
});

/**
 * 3. Thống kê đơn hàng theo trạng thái.
 */
exports.getOrdersByStatus = asyncHandler(async (req, res) => {
  const result = await DonHang.aggregate([
    {
      $group: {
        _id: '$trang_thai',
        so_luong_don: { $sum: 1 },
        tong_gia_tri: { $sum: '$tong_tien' },
      },
    },
    {
      $project: {
        _id: 0,
        trang_thai: '$_id',
        so_luong_don: 1,
        tong_gia_tri: 1,
      },
    },
    { $sort: { so_luong_don: -1 } },
  ]);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * 4. Thống kê giá trị đơn hàng hoàn thành theo tháng.
 */
exports.getMonthlyCompletedRevenue = asyncHandler(async (req, res) => {
  const { nam } = req.query;
  const matchStage = { trang_thai: 'hoan_thanh' };
  if (nam) {
    const year = Number(nam);
    matchStage.ngay_dat = {
      $gte: new Date(`${year}-01-01T00:00:00.000Z`),
      $lte: new Date(`${year}-12-31T23:59:59.999Z`),
    };
  }

  const result = await DonHang.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          nam: { $year: '$ngay_dat' },
          thang: { $month: '$ngay_dat' },
        },
        so_don_hoan_thanh: { $sum: 1 },
        tong_doanh_thu: { $sum: '$tong_tien' },
      },
    },
    {
      $project: {
        _id: 0,
        nam: '$_id.nam',
        thang: '$_id.thang',
        so_don_hoan_thanh: 1,
        tong_doanh_thu: 1,
      },
    },
    { $sort: { nam: 1, thang: 1 } },
  ]);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * 5. Thống kê đặc thù Đề tài 06: Số lượng sản phẩm theo chất liệu.
 */
exports.getProductsByMaterial = asyncHandler(async (req, res) => {
  const result = await SanPham.aggregate([
    {
      $group: {
        _id: '$id_chat_lieu',
        so_luong_san_pham: { $sum: 1 },
        tong_ton_kho: { $sum: '$so_luong_ton' },
        gia_trung_binh: { $avg: '$gia' },
      },
    },
    {
      $lookup: {
        from: 'chat_lieu',
        localField: '_id',
        foreignField: '_id',
        as: 'chat_lieu',
      },
    },
    { $unwind: { path: '$chat_lieu', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        ten_chat_lieu: { $ifNull: ['$chat_lieu.ten', 'Không xác định'] },
        so_luong_san_pham: 1,
        tong_ton_kho: 1,
        gia_trung_binh: { $round: ['$gia_trung_binh', 0] },
      },
    },
    { $sort: { so_luong_san_pham: -1 } },
  ]);

  res.json({
    success: true,
    data: result,
  });
});
