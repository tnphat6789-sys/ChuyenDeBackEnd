require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { syncCounter } = require('../utils/numericId');

const Counter = require('../models/Counter');
const User = require('../models/User');
const DanhMucSanPham = require('../models/DanhMucSanPham');
const ThuongHieu = require('../models/ThuongHieu');
const ChatLieu = require('../models/ChatLieu');
const MauSac = require('../models/MauSac');
const SanPham = require('../models/SanPham');
const DonHang = require('../models/DonHang');
const DanhGiaSanPham = require('../models/DanhGiaSanPham');

const danhMucData = [
  { _id: 1, ten: 'Bàn làm việc nhân viên', mo_ta: 'Bàn làm việc văn phòng cá nhân và cụm bàn làm việc hiện đại', trang_thai: true },
  { _id: 2, ten: 'Bàn họp văn phòng', mo_ta: 'Bàn họp nhóm, bàn hội nghị kích thước lớn cho doanh nghiệp', trang_thai: true },
  { _id: 3, ten: 'Ghế công thái học', mo_ta: 'Ghế Ergonomic hỗ trợ cột sống, điều chỉnh đa điểm', trang_thai: true },
  { _id: 4, ten: 'Ghế xoay văn phòng', mo_ta: 'Ghế xoay lưng lưới và lưng nỉ tiện dụng cho nhân viên', trang_thai: true },
  { _id: 5, ten: 'Ghế giám đốc', mo_ta: 'Ghế lãnh đạo bọc da cao cấp, kiểu dáng sang trọng', trang_thai: true },
  { _id: 6, ten: 'Bàn nâng hạ thông minh', mo_ta: 'Bàn làm việc điều chỉnh độ cao bằng điện hoặc cơ học', trang_thai: true },
];

const thuongHieuData = [
  { _id: 1, ten: 'Hòa Phát', mo_ta: 'Thương hiệu nội thất văn phòng hàng đầu Việt Nam', quoc_gia: 'Việt Nam', chinh_sach_bao_hanh: 'Bảo hành 12 tháng theo tiêu chuẩn nhà sản xuất', trang_thai: true },
  { _id: 2, ten: 'Xuân Hòa', mo_ta: 'Nội thất văn phòng truyền thống và hiện đại bền bỉ', quoc_gia: 'Việt Nam', chinh_sach_bao_hanh: 'Bảo hành 12 - 24 tháng khung thép và phụ kiện', trang_thai: true },
  { _id: 3, ten: 'ErgoHome', mo_ta: 'Chuyên gia giải pháp bàn ghế công thái học', quoc_gia: 'Việt Nam', chinh_sach_bao_hanh: 'Bảo hành 36 tháng piston và cơ cấu ngả lưng', trang_thai: true },
  { _id: 4, ten: 'Sihoo', mo_ta: 'Thương hiệu ghế công thái học phổ biến châu Á', quoc_gia: 'Trung Quốc', chinh_sach_bao_hanh: 'Bảo hành 24 tháng chính hãng', trang_thai: true },
  { _id: 5, ten: 'Herman Miller', mo_ta: 'Nội thất văn phòng cao cấp tiêu chuẩn quốc tế', quoc_gia: 'Mỹ', chinh_sach_bao_hanh: 'Bảo hành 60 tháng đối với khung và bộ máy', trang_thai: true },
  { _id: 6, ten: 'Fami', mo_ta: 'Bàn tủ văn phòng gỗ công nghiệp phủ Melamine và Laminate', quoc_gia: 'Hàn Quốc', chinh_sach_bao_hanh: 'Bảo hành 24 tháng chống ẩm và phụ kiện', trang_thai: true },
];

const chatLieuData = [
  { _id: 1, ten: 'Gỗ công nghiệp MDF phủ Melamine', mo_ta: 'Chống trầy xước, chống ẩm tốt, màu vân gỗ đa dạng', trang_thai: true },
  { _id: 2, ten: 'Gỗ sồi tự nhiên', mo_ta: 'Gỗ thịt chắc chắn, vân gỗ đẹp, độ bền cao', trang_thai: true },
  { _id: 3, ten: 'Lưới thoáng khí Mesh', mo_ta: 'Thoáng mát, đàn hồi cao, phù hợp ngồi làm việc lâu', trang_thai: true },
  { _id: 4, ten: 'Da PU cao cấp', mo_ta: 'Mềm mại, dễ vệ sinh, chống thấm nhẹ', trang_thai: true },
  { _id: 5, ten: 'Da bò thật', mo_ta: 'Sang trọng, thoáng khí và bền bỉ cho ghế lãnh đạo', trang_thai: true },
  { _id: 6, ten: 'Thép sơn tĩnh điện', mo_ta: 'Chịu lực cao, chống gỉ sét, dùng cho khung bàn và chân ghế', trang_thai: true },
  { _id: 7, ten: 'Hợp kim nhôm đúc', mo_ta: 'Nhẹ, cứng cáp, hoàn thiện sáng bóng cho chân sao ghế', trang_thai: true },
  { _id: 8, ten: 'Kính cường lực', mo_ta: 'Mặt bàn họp hoặc bàn giám đốc hiện đại dễ lau chùi', trang_thai: true },
  { _id: 9, ten: 'Vải nỉ văn phòng', mo_ta: 'Êm ái, đa dạng màu sắc, tạo cảm giác ấm áp', trang_thai: true },
  { _id: 10, ten: 'Nhựa PP nguyên sinh', mo_ta: 'Nhẹ, bền dẻo, an toàn cho phần lưng và tay vịn ghế', trang_thai: true },
];

const mauSacData = [
  { _id: 1, ten: 'Đen tuyền', ma_mau: '#111827', trang_thai: true },
  { _id: 2, ten: 'Trắng sứ', ma_mau: '#F9FAFB', trang_thai: true },
  { _id: 3, ten: 'Xám ghi', ma_mau: '#6B7280', trang_thai: true },
  { _id: 4, ten: 'Nâu gỗ óc chó', ma_mau: '#5C4033', trang_thai: true },
  { _id: 5, ten: 'Vàng gỗ sồi', ma_mau: '#D4A373', trang_thai: true },
  { _id: 6, ten: 'Xanh navy', ma_mau: '#1E3A8A', trang_thai: true },
  { _id: 7, ten: 'Đỏ đô', ma_mau: '#7F1D1D', trang_thai: true },
  { _id: 8, ten: 'Be kem', ma_mau: '#F5F5DC', trang_thai: true },
  { _id: 9, ten: 'Xanh rêu', ma_mau: '#365314', trang_thai: true },
  { _id: 10, ten: 'Bạc kim loại', ma_mau: '#CBD5E1', trang_thai: true },
];

const usersData = [
  { _id: 1, ho_ten: 'Quản Trị Viên Chính', email: 'admin@officefurniture.vn', mat_khau: '123456', so_dien_thoai: '0900000001', dia_chi: 'Quận 1, TP. Hồ Chí Minh', vai_tro: 'admin', trang_thai: true },
  { _id: 2, ho_ten: 'Quản Lý Kho Hàng', email: 'manager@officefurniture.vn', mat_khau: '123456', so_dien_thoai: '0900000002', dia_chi: 'Quận 3, TP. Hồ Chí Minh', vai_tro: 'admin', trang_thai: true },
  { _id: 3, ho_ten: 'Nguyễn Minh Khôi', email: 'khoi.nguyen@demo.local', mat_khau: '123456', so_dien_thoai: '0911000003', dia_chi: '12 Nguyễn Huệ, Q.1, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 4, ho_ten: 'Trần Thảo Vy', email: 'vy.tran@demo.local', mat_khau: '123456', so_dien_thoai: '0911000004', dia_chi: '45 Hai Bà Trưng, Q.3, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 5, ho_ten: 'Lê Hoàng Nam', email: 'nam.le@demo.local', mat_khau: '123456', so_dien_thoai: '0911000005', dia_chi: '88 Cộng Hòa, Tân Bình, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 6, ho_ten: 'Phạm Quỳnh Anh', email: 'anh.pham@demo.local', mat_khau: '123456', so_dien_thoai: '0911000006', dia_chi: '102 Điện Biên Phủ, Bình Thạnh, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 7, ho_ten: 'Võ Đức Thịnh', email: 'thinh.vo@demo.local', mat_khau: '123456', so_dien_thoai: '0911000007', dia_chi: '15 Võ Văn Ngân, Thủ Đức, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 8, ho_ten: 'Đặng Ngọc Hân', email: 'han.dang@demo.local', mat_khau: '123456', so_dien_thoai: '0911000008', dia_chi: '200 Cách Mạng Tháng 8, Q.10, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 9, ho_ten: 'Bùi Quốc Bảo', email: 'bao.bui@demo.local', mat_khau: '123456', so_dien_thoai: '0911000009', dia_chi: '77 Nguyễn Thị Minh Khai, Q.1, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 10, ho_ten: 'Hoàng Lan Phương', email: 'phuong.hoang@demo.local', mat_khau: '123456', so_dien_thoai: '0911000010', dia_chi: '34 Phan Xích Long, Phú Nhuận, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 11, ho_ten: 'Đỗ Tiến Đạt', email: 'dat.do@demo.local', mat_khau: '123456', so_dien_thoai: '0911000011', dia_chi: '56 Lê Văn Việt, Thủ Đức, TP.HCM', vai_tro: 'khach_hang', trang_thai: true },
  { _id: 12, ho_ten: 'Ngô Thanh Tâm', email: 'tam.ngo@demo.local', mat_khau: '123456', so_dien_thoai: '0911000012', dia_chi: '90 Trần Hưng Đạo, Q.5, TP.HCM', vai_tro: 'khach_hang', trang_thai: false },
];

const sanPhamData = [
  { _id: 1, ten: 'Bàn làm việc chân sắt chữ U 1m2', mo_ta: 'Bàn làm việc gọn gàng mặt MDF phủ Melamine chống xước, khung thép sơn tĩnh điện', gia: 1650000, gia_khuyen_mai: 1490000, so_luong_ton: 35, noi_bat: true, id_danh_muc: 1, id_thuong_hieu: 1, id_chat_lieu: 1, ds_id_mau_sac: [1, 2, 5], chieu_dai_cm: 120, chieu_rong_cm: 60, chieu_cao_cm: 75, tai_trong_kg: 120, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 2, ten: 'Bàn làm việc chân chữ K 1m4', mo_ta: 'Bàn nhân viên thiết kế chữ K chắc chắn kèm lỗ luồn dây điện', gia: 2150000, gia_khuyen_mai: null, so_luong_ton: 24, noi_bat: false, id_danh_muc: 1, id_thuong_hieu: 2, id_chat_lieu: 1, ds_id_mau_sac: [1, 4, 5], chieu_dai_cm: 140, chieu_rong_cm: 70, chieu_cao_cm: 75, tai_trong_kg: 130, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 18 },
  { _id: 3, ten: 'Bàn làm việc gỗ sồi Bắc Âu 1m4', mo_ta: 'Mặt gỗ sồi tự nhiên nguyên tấm kết hợp hộc tủ tiện lợi', gia: 4800000, gia_khuyen_mai: 4450000, so_luong_ton: 12, noi_bat: true, id_danh_muc: 1, id_thuong_hieu: 6, id_chat_lieu: 2, ds_id_mau_sac: [5, 4], chieu_dai_cm: 140, chieu_rong_cm: 70, chieu_cao_cm: 76, tai_trong_kg: 150, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 24 },
  { _id: 4, ten: 'Bàn làm việc chữ L góc rộng 1m6', mo_ta: 'Tối ưu góc phòng làm việc với không gian đặt 2 màn hình', gia: 3450000, gia_khuyen_mai: 3190000, so_luong_ton: 18, noi_bat: true, id_danh_muc: 1, id_thuong_hieu: 1, id_chat_lieu: 1, ds_id_mau_sac: [1, 3, 4], chieu_dai_cm: 160, chieu_rong_cm: 120, chieu_cao_cm: 75, tai_trong_kg: 160, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 5, ten: 'Bàn nhân viên có vách ngăn 1m2', mo_ta: 'Phù hợp bố trí cụm bàn làm việc cho văn phòng mở', gia: 2400000, gia_khuyen_mai: null, so_luong_ton: 40, noi_bat: false, id_danh_muc: 1, id_thuong_hieu: 6, id_chat_lieu: 1, ds_id_mau_sac: [2, 3, 6], chieu_dai_cm: 120, chieu_rong_cm: 60, chieu_cao_cm: 75, tai_trong_kg: 110, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 24 },
  { _id: 6, ten: 'Bàn làm việc nhỏ gọn căn hộ 1m0', mo_ta: 'Thiết kế tối giản phù hợp góc làm việc tại nhà diện tích nhỏ', gia: 1250000, gia_khuyen_mai: 1090000, so_luong_ton: 28, noi_bat: false, id_danh_muc: 1, id_thuong_hieu: 2, id_chat_lieu: 6, ds_id_mau_sac: [1, 2, 8], chieu_dai_cm: 100, chieu_rong_cm: 50, chieu_cao_cm: 74, tai_trong_kg: 90, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 7, ten: 'Bàn họp chữ nhật 2m4 chân sắt', mo_ta: 'Bàn họp cho 6-8 người với hộp điện âm bàn tiện nghi', gia: 5600000, gia_khuyen_mai: 5200000, so_luong_ton: 10, noi_bat: false, id_danh_muc: 2, id_thuong_hieu: 1, id_chat_lieu: 1, ds_id_mau_sac: [4, 5, 1], chieu_dai_cm: 240, chieu_rong_cm: 120, chieu_cao_cm: 75, tai_trong_kg: 250, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 24 },
  { _id: 8, ten: 'Bàn họp oval gỗ sồi 3m2', mo_ta: 'Bàn họp cỡ lớn cho 10-12 người, bo góc an toàn sang trọng', gia: 11500000, gia_khuyen_mai: null, so_luong_ton: 6, noi_bat: true, id_danh_muc: 2, id_thuong_hieu: 6, id_chat_lieu: 2, ds_id_mau_sac: [4, 5], chieu_dai_cm: 320, chieu_rong_cm: 140, chieu_cao_cm: 76, tai_trong_kg: 320, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 24 },
  { _id: 9, ten: 'Bàn họp tròn thảo luận 1m2', mo_ta: 'Bàn họp nhóm 4 người chân trụ thép sơn tĩnh điện', gia: 3100000, gia_khuyen_mai: 2890000, so_luong_ton: 15, noi_bat: false, id_danh_muc: 2, id_thuong_hieu: 2, id_chat_lieu: 6, ds_id_mau_sac: [2, 3, 1], chieu_dai_cm: 120, chieu_rong_cm: 120, chieu_cao_cm: 75, tai_trong_kg: 150, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 10, ten: 'Bàn họp mặt kính cường lực 2m0', mo_ta: 'Mặt kính cường lực dày 12mm kết hợp khung inox/thép hiện đại', gia: 7200000, gia_khuyen_mai: null, so_luong_ton: 5, noi_bat: false, id_danh_muc: 2, id_thuong_hieu: 1, id_chat_lieu: 8, ds_id_mau_sac: [1, 10], chieu_dai_cm: 200, chieu_rong_cm: 100, chieu_cao_cm: 75, tai_trong_kg: 200, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 11, ten: 'Ghế công thái học Sihoo M57', mo_ta: 'Tựa lưng lưới thoáng khí, kê tay 3D, tựa đầu điều chỉnh linh hoạt', gia: 4290000, gia_khuyen_mai: 3890000, so_luong_ton: 30, noi_bat: true, id_danh_muc: 3, id_thuong_hieu: 4, id_chat_lieu: 3, ds_id_mau_sac: [1, 3], chieu_dai_cm: 65, chieu_rong_cm: 64, chieu_cao_cm: 122, tai_trong_kg: 150, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 12, ten: 'Ghế công thái học Sihoo M18', mo_ta: 'Phiên bản phổ thông hỗ trợ thắt lưng kép, đệm ngồi êm ái', gia: 2890000, gia_khuyen_mai: 2590000, so_luong_ton: 42, noi_bat: true, id_danh_muc: 3, id_thuong_hieu: 4, id_chat_lieu: 3, ds_id_mau_sac: [1, 2, 3], chieu_dai_cm: 63, chieu_rong_cm: 62, chieu_cao_cm: 118, tai_trong_kg: 135, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 13, ten: 'Ghế công thái học ErgoHome Pro X1', mo_ta: 'Chân hợp kim nhôm đúc, ngả lưng 135 độ kèm gác chân ẩn', gia: 5900000, gia_khuyen_mai: 5490000, so_luong_ton: 19, noi_bat: true, id_danh_muc: 3, id_thuong_hieu: 3, id_chat_lieu: 7, ds_id_mau_sac: [1, 3, 10], chieu_dai_cm: 68, chieu_rong_cm: 66, chieu_cao_cm: 126, tai_trong_kg: 160, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 36 },
  { _id: 14, ten: 'Ghế công thái học Herman Miller Aeron', mo_ta: 'Ghế Ergonomic huyền thoại lưới Pellicle 8Z phân vùng lực ngồi', gia: 34500000, gia_khuyen_mai: null, so_luong_ton: 4, noi_bat: true, id_danh_muc: 3, id_thuong_hieu: 5, id_chat_lieu: 3, ds_id_mau_sac: [1, 3, 10], chieu_dai_cm: 68, chieu_rong_cm: 67, chieu_cao_cm: 114, tai_trong_kg: 159, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 60 },
  { _id: 15, ten: 'Ghế công thái học Herman Miller Sayl', mo_ta: 'Lưng tựa 3D Intelligent Suspension thoáng khí độc đáo', gia: 18900000, gia_khuyen_mai: 17500000, so_luong_ton: 7, noi_bat: false, id_danh_muc: 3, id_thuong_hieu: 5, id_chat_lieu: 10, ds_id_mau_sac: [1, 2, 7], chieu_dai_cm: 62, chieu_rong_cm: 62, chieu_cao_cm: 103, tai_trong_kg: 150, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 60 },
  { _id: 16, ten: 'Ghế công thái học ErgoHome Lite S2', mo_ta: 'Thiết kế gọn nhẹ cho người vóc dáng châu Á, đệm lưới toàn phần', gia: 3600000, gia_khuyen_mai: null, so_luong_ton: 22, noi_bat: false, id_danh_muc: 3, id_thuong_hieu: 3, id_chat_lieu: 3, ds_id_mau_sac: [1, 3, 6], chieu_dai_cm: 62, chieu_rong_cm: 60, chieu_cao_cm: 116, tai_trong_kg: 125, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 36 },
  { _id: 17, ten: 'Ghế xoay lưới nhân viên Hòa Phát GL113', mo_ta: 'Ghế xoay văn phòng phổ biến, khung nhựa PP bền nhẹ', gia: 1150000, gia_khuyen_mai: 990000, so_luong_ton: 55, noi_bat: false, id_danh_muc: 4, id_thuong_hieu: 1, id_chat_lieu: 3, ds_id_mau_sac: [1, 6, 3], chieu_dai_cm: 56, chieu_rong_cm: 54, chieu_cao_cm: 98, tai_trong_kg: 110, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 12 },
  { _id: 18, ten: 'Ghế xoay bọc vải nỉ Xuân Hòa GM-32', mo_ta: 'Đệm mút dày bọc nỉ êm ái, bánh xe xoay 360 độ chống ồn', gia: 950000, gia_khuyen_mai: null, so_luong_ton: 48, noi_bat: false, id_danh_muc: 4, id_thuong_hieu: 2, id_chat_lieu: 9, ds_id_mau_sac: [1, 6, 7, 9], chieu_dai_cm: 54, chieu_rong_cm: 52, chieu_cao_cm: 95, tai_trong_kg: 100, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 12 },
  { _id: 19, ten: 'Ghế xoay lưng trung tay gấp gọn', mo_ta: 'Tay vịn gập 90 độ dễ dàng đẩy gọn vào gầm bàn', gia: 1450000, gia_khuyen_mai: 1320000, so_luong_ton: 31, noi_bat: true, id_danh_muc: 4, id_thuong_hieu: 3, id_chat_lieu: 10, ds_id_mau_sac: [1, 2, 3], chieu_dai_cm: 58, chieu_rong_cm: 56, chieu_cao_cm: 102, tai_trong_kg: 120, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 20, ten: 'Ghế phòng họp chân quỳ lưới đen', mo_ta: 'Khung thép mạ/sơn tĩnh điện chân quỳ cố định chống trượt', gia: 1100000, gia_khuyen_mai: null, so_luong_ton: 38, noi_bat: false, id_danh_muc: 4, id_thuong_hieu: 1, id_chat_lieu: 6, ds_id_mau_sac: [1, 3], chieu_dai_cm: 56, chieu_rong_cm: 55, chieu_cao_cm: 92, tai_trong_kg: 120, co_dieu_chinh_do_cao: false, thoi_gian_bao_hanh_thang: 12 },
  { _id: 21, ten: 'Ghế nhân viên bọc nỉ xanh navy', mo_ta: 'Ghế xoay tiêu chuẩn cho khối hành chính văn phòng', gia: 1050000, gia_khuyen_mai: 950000, so_luong_ton: 0, noi_bat: false, id_danh_muc: 4, id_thuong_hieu: 2, id_chat_lieu: 9, ds_id_mau_sac: [6, 3], chieu_dai_cm: 55, chieu_rong_cm: 53, chieu_cao_cm: 96, tai_trong_kg: 100, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 12 },
  { _id: 22, ten: 'Ghế xoay lưng cao tựa đầu Fami F-202', mo_ta: 'Lưng lưới cao nâng đỡ cổ vai gáy, chân thép mạ sáng', gia: 2200000, gia_khuyen_mai: null, so_luong_ton: 20, noi_bat: false, id_danh_muc: 4, id_thuong_hieu: 6, id_chat_lieu: 3, ds_id_mau_sac: [1, 3], chieu_dai_cm: 62, chieu_rong_cm: 60, chieu_cao_cm: 116, tai_trong_kg: 130, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 23, ten: 'Ghế giám đốc da PU Hòa Phát TQ09', mo_ta: 'Kiểu dáng bề thế, tay gỗ tự nhiên ốp da sang trọng', gia: 5400000, gia_khuyen_mai: 4950000, so_luong_ton: 14, noi_bat: true, id_danh_muc: 5, id_thuong_hieu: 1, id_chat_lieu: 4, ds_id_mau_sac: [1, 4], chieu_dai_cm: 72, chieu_rong_cm: 70, chieu_cao_cm: 128, tai_trong_kg: 150, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 12 },
  { _id: 24, ten: 'Ghế lãnh đạo da bò thật Executive E1', mo_ta: 'Bọc da bò nhập khẩu nguyên tấm, chân hợp kim nhôm đúc chịu lực', gia: 12800000, gia_khuyen_mai: 11900000, so_luong_ton: 6, noi_bat: true, id_danh_muc: 5, id_thuong_hieu: 3, id_chat_lieu: 5, ds_id_mau_sac: [1, 4, 8], chieu_dai_cm: 75, chieu_rong_cm: 72, chieu_cao_cm: 132, tai_trong_kg: 180, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 36 },
  { _id: 25, ten: 'Ghế giám đốc da PU ngả 150 độ', mo_ta: 'Tích hợp đệm gác chân nghỉ trưa tại văn phòng', gia: 4600000, gia_khuyen_mai: null, so_luong_ton: 16, noi_bat: false, id_danh_muc: 5, id_thuong_hieu: 4, id_chat_lieu: 4, ds_id_mau_sac: [1, 4, 3], chieu_dai_cm: 70, chieu_rong_cm: 68, chieu_cao_cm: 126, tai_trong_kg: 150, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 26, ten: 'Ghế chủ tịch da bò cao cấp Noble', mo_ta: 'Đệm mút đúc nguyên khối, ngả lưng khóa đa góc', gia: 15900000, gia_khuyen_mai: null, so_luong_ton: 5, noi_bat: false, id_danh_muc: 5, id_thuong_hieu: 5, id_chat_lieu: 5, ds_id_mau_sac: [1, 4], chieu_dai_cm: 76, chieu_rong_cm: 74, chieu_cao_cm: 135, tai_trong_kg: 180, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 60 },
  { _id: 27, ten: 'Bàn nâng hạ thông minh ErgoDesk Dual Motor 1m4', mo_ta: '2 motor nâng hạ êm ái 72-120cm, ghi nhớ 4 vị trí độ cao', gia: 7900000, gia_khuyen_mai: 7290000, so_luong_ton: 15, noi_bat: true, id_danh_muc: 6, id_thuong_hieu: 3, id_chat_lieu: 6, ds_id_mau_sac: [1, 2, 4, 5], chieu_dai_cm: 140, chieu_rong_cm: 70, chieu_cao_cm: 120, tai_trong_kg: 120, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 36 },
  { _id: 28, ten: 'Bàn nâng hạ mặt gỗ sồi tự nhiên 1m6', mo_ta: 'Kết hợp mặt gỗ sồi nguyên khối và khung nâng hạ điện tử cao cấp', gia: 10900000, gia_khuyen_mai: 9990000, so_luong_ton: 8, noi_bat: true, id_danh_muc: 6, id_thuong_hieu: 3, id_chat_lieu: 2, ds_id_mau_sac: [5, 4, 1], chieu_dai_cm: 160, chieu_rong_cm: 75, chieu_cao_cm: 122, tai_trong_kg: 140, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 36 },
  { _id: 29, ten: 'Bàn nâng hạ 1 motor nhỏ gọn 1m2', mo_ta: 'Giải pháp làm việc đứng ngồi linh hoạt tiết kiệm ngân sách', gia: 5400000, gia_khuyen_mai: 4990000, so_luong_ton: 21, noi_bat: false, id_danh_muc: 6, id_thuong_hieu: 6, id_chat_lieu: 1, ds_id_mau_sac: [1, 2, 5], chieu_dai_cm: 120, chieu_rong_cm: 60, chieu_cao_cm: 118, tai_trong_kg: 90, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 24 },
  { _id: 30, ten: 'Bàn nâng hạ cơ học tay quay 1m2', mo_ta: 'Điều chỉnh độ cao bằng tay quay cơ học bền bỉ không cần điện', gia: 3800000, gia_khuyen_mai: null, so_luong_ton: 17, noi_bat: false, id_danh_muc: 6, id_thuong_hieu: 2, id_chat_lieu: 6, ds_id_mau_sac: [1, 2, 3], chieu_dai_cm: 120, chieu_rong_cm: 60, chieu_cao_cm: 115, tai_trong_kg: 80, co_dieu_chinh_do_cao: true, thoi_gian_bao_hanh_thang: 12 },
];

const statuses = ['hoan_thanh', 'hoan_thanh', 'hoan_thanh', 'dang_giao', 'da_xac_nhan', 'cho_xac_nhan', 'da_huy'];

const buildOrders = () => {
  const orders = [];
  for (let i = 1; i <= 30; i += 1) {
    const user = usersData[2 + ((i - 1) % 9)]; // customers IDs 3..11
    const sp1 = sanPhamData[(i - 1) % sanPhamData.length];
    const sp2 = sanPhamData[(i + 5) % sanPhamData.length];

    const gia1 = sp1.gia_khuyen_mai || sp1.gia;
    const gia2 = sp2.gia_khuyen_mai || sp2.gia;
    const qty1 = (i % 3) + 1;
    const qty2 = 1;

    const items = [
      {
        id_san_pham: sp1._id,
        ten_san_pham: sp1.ten,
        id_mau_sac: sp1.ds_id_mau_sac[0] || 1,
        so_luong: qty1,
        don_gia: gia1,
        thanh_tien: gia1 * qty1,
      },
    ];
    if (i % 2 === 0) {
      items.push({
        id_san_pham: sp2._id,
        ten_san_pham: sp2.ten,
        id_mau_sac: sp2.ds_id_mau_sac[0] || 1,
        so_luong: qty2,
        don_gia: gia2,
        thanh_tien: gia2 * qty2,
      });
    }

    const tong_tien = items.reduce((sum, x) => sum + x.thanh_tien, 0);
    const month = ((i - 1) % 12) + 1;
    const day = Math.min(28, ((i * 2) % 28) + 1);
    const ngay_dat = new Date(Date.UTC(2026, month - 1, day, 9, 30, 0));

    orders.push({
      _id: i,
      ma_don_hang: `DH2026${String(i).padStart(4, '0')}`,
      id_user: user._id,
      chi_tiet_don_hang: items,
      tong_tien,
      nguoi_nhan: {
        ho_ten: user.ho_ten,
        so_dien_thoai: user.so_dien_thoai,
        dia_chi: user.dia_chi,
        email: user.email,
      },
      ghi_chu: i % 3 === 0 ? 'Giao giờ hành chính' : '',
      phuong_thuc_thanh_toan: i % 2 === 0 ? 'CHUYEN_KHOAN' : 'COD',
      trang_thai: statuses[(i - 1) % statuses.length],
      ngay_dat,
    });
  }
  return orders;
};

const sampleComments = [
  'Sản phẩm chắc chắn, ngồi làm việc cả ngày không bị đau lưng.',
  'Mặt bàn hoàn thiện mịn, khung thép sơn tĩnh điện rất cứng cáp.',
  'Giao hàng nhanh, lắp đặt dễ dàng theo hướng dẫn.',
  'Chất lượng vượt mong đợi trong tầm giá, rất đáng mua.',
  'Màu sắc đúng như mô tả, phù hợp không gian văn phòng hiện đại.',
];

const buildReviews = () => {
  const reviews = [];
  for (let i = 1; i <= 30; i += 1) {
    const product = sanPhamData[(i - 1) % sanPhamData.length];
    const user = usersData[2 + ((i - 1) % 9)];
    reviews.push({
      _id: i,
      id_san_pham: product._id,
      id_user: user._id,
      so_sao: i % 5 === 0 ? 4 : i % 7 === 0 ? 3 : 5,
      binh_luan: sampleComments[(i - 1) % sampleComments.length],
      trang_thai: true,
    });
  }
  return reviews;
};

async function runSeed() {
  try {
    await connectDB();

    await Promise.all([
      Counter.deleteMany({}),
      User.deleteMany({}),
      DanhMucSanPham.deleteMany({}),
      ThuongHieu.deleteMany({}),
      ChatLieu.deleteMany({}),
      MauSac.deleteMany({}),
      SanPham.deleteMany({}),
      DonHang.deleteMany({}),
      DanhGiaSanPham.deleteMany({}),
    ]);

    await DanhMucSanPham.insertMany(danhMucData);
    await ThuongHieu.insertMany(thuongHieuData);
    await ChatLieu.insertMany(chatLieuData);
    await MauSac.insertMany(mauSacData);

    // Dùng User.create để kích hoạt pre('save') hash mật khẩu
    for (const u of usersData) {
      await User.create(u);
    }

    await SanPham.insertMany(sanPhamData);

    const ordersData = buildOrders();
    await DonHang.insertMany(ordersData);

    const reviewsData = buildReviews();
    await DanhGiaSanPham.insertMany(reviewsData);

    // Cập nhật điểm đánh giá trung bình cho tất cả sản phẩm từ dữ liệu seed
    const ratingAgg = await DanhGiaSanPham.aggregate([
      { $match: { trang_thai: true } },
      {
        $group: {
          _id: '$id_san_pham',
          avgRating: { $avg: '$so_sao' },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    for (const item of ratingAgg) {
      await SanPham.findByIdAndUpdate(item._id, {
        diem_danh_gia_tb: Number(item.avgRating.toFixed(2)),
        so_luot_danh_gia: item.totalReviews,
      });
    }

    // Đồng bộ bộ đếm tự tăng
    await Promise.all([
      syncCounter('danh_muc_san_pham', danhMucData.length),
      syncCounter('thuong_hieu', thuongHieuData.length),
      syncCounter('chat_lieu', chatLieuData.length),
      syncCounter('mau_sac', mauSacData.length),
      syncCounter('users', usersData.length),
      syncCounter('san_pham', sanPhamData.length),
      syncCounter('don_hang', ordersData.length),
      syncCounter('danh_gia_san_pham', reviewsData.length),
    ]);

    console.log('Seed dữ liệu thành công:');
    console.log(`- danh_muc_san_pham: ${danhMucData.length}`);
    console.log(`- thuong_hieu: ${thuongHieuData.length}`);
    console.log(`- chat_lieu: ${chatLieuData.length}`);
    console.log(`- mau_sac: ${mauSacData.length}`);
    console.log(`- users: ${usersData.length}`);
    console.log(`- san_pham: ${sanPhamData.length}`);
    console.log(`- don_hang: ${ordersData.length}`);
    console.log(`- danh_gia_san_pham: ${reviewsData.length}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Lỗi seed dữ liệu:', err);
    process.exit(1);
  }
}

runSeed();
