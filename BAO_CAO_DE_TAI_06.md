# BÁO CÁO ĐỀ TÀI CUỐI MÔN – CHUYÊN ĐỀ BACK-END (NODE.JS)

## 1. Tên đề tài và danh sách thành viên
- **Tên đề tài**: ĐỀ TÀI 06 – WEBSITE BÁN BÀN GHẾ VĂN PHÒNG
- **Mã môn học**: MĐ501186
- **Sinh viên thực hiện**: Huỳnh Tấn Phát (MSSV: 501250508)

## 2. Mô tả đề tài
Xây dựng hệ thống Back-End REST API cho website kinh doanh bàn làm việc, ghế văn phòng, bàn họp, ghế công thái học, ghế giám đốc và bàn nâng hạ thông minh.
Ngoài các nghiệp vụ bán hàng chuẩn (tài khoản, giỏ hàng, đơn hàng, đánh giá, thống kê, upload ảnh, gửi email), hệ thống hỗ trợ quản lý **chất liệu**, **màu sắc**, thông số kích thước (`chieu_dai_cm`, `chieu_rong_cm`, `chieu_cao_cm`), tải trọng, khả năng điều chỉnh độ cao và chức năng mở rộng gợi ý bàn ghế theo diện tích không gian và ngân sách của khách hàng.

## 3. Danh sách chức năng
1. **Quản lý tài khoản & Xác thực**: Đăng ký, đăng nhập (JWT), đăng xuất, xem/cập nhật thông tin cá nhân, upload ảnh đại diện, đổi mật khẩu; Admin xem danh sách người dùng, phân quyền (`admin` / `khach_hang`), khóa/mở khóa tài khoản.
2. **Quản lý danh mục & thương hiệu**: CRUD đầy đủ, bật/tắt trạng thái hiển thị; thương hiệu có thêm `quoc_gia` và `chinh_sach_bao_hanh`.
3. **Quản lý chất liệu & màu sắc (2 Collection bổ sung)**: CRUD đầy đủ, bật/tắt trạng thái hiển thị, kiểm tra ràng buộc trước khi xóa.
4. **Quản lý sản phẩm**: CRUD sản phẩm, upload nhiều hình ảnh (Multer), quản lý tồn kho, đánh dấu sản phẩm nổi bật; tìm kiếm theo tên, lọc theo danh mục, thương hiệu, chất liệu, màu sắc, khoảng giá, kích thước (dài/rộng/cao), tải trọng, khả năng điều chỉnh độ cao, sắp xếp và phân trang.
5. **Quản lý giỏ hàng**: Xem giỏ hàng và tự tính tổng tiền, thêm sản phẩm (kiểm tra tồn kho), cập nhật số lượng, xóa từng sản phẩm, làm rỗng giỏ hàng.
6. **Quản lý đơn hàng & Email**: Tạo đơn hàng từ giỏ hàng, trừ tồn kho, làm rỗng giỏ, gửi Email xác nhận đơn hàng (Nodemailer); xem đơn hàng cá nhân, hủy đơn ở trạng thái chờ xác nhận (hoàn lại tồn kho); Admin xem tất cả đơn hàng và cập nhật trạng thái đơn hàng kèm gửi Email thông báo.
7. **Quản lý đánh giá sản phẩm**: Xem đánh giá theo sản phẩm, thêm/sửa/xóa đánh giá (kiểm tra quyền sở hữu), tự động tính lại `diem_danh_gia_tb` và `so_luot_danh_gia` trên sản phẩm.
8. **Thống kê (`countDocuments()` & Aggregation)**: Thống kê tổng quan, sản phẩm theo danh mục/thương hiệu, đơn hàng theo trạng thái, doanh thu hoàn thành theo tháng, và số lượng sản phẩm theo chất liệu.
9. **Chức năng mở rộng**: Gợi ý bàn ghế phù hợp với kích thước không gian (`chieu_dai_toi_da_cm`, `chieu_rong_toi_da_cm`, `chieu_cao_toi_da_cm`) và ngân sách (`ngan_sach_toi_da`).

## 4. Phân quyền sử dụng
| Nhóm chức năng | Khách chưa đăng nhập | Khách hàng (`khach_hang`) | Quản trị viên (`admin`) |
|---|---|---|---|
| Đăng ký / Đăng nhập | Có | Có | Có |
| Xem & cập nhật hồ sơ cá nhân, đổi mật khẩu | Không | Có | Có |
| Quản lý danh sách user, phân quyền, khóa tài khoản | Không | Không | Có |
| Xem danh mục, thương hiệu, chất liệu, màu sắc, sản phẩm, gợi ý | Có | Có | Có |
| Thêm/sửa/xóa/upload ảnh danh mục, thương hiệu, chất liệu, màu sắc, sản phẩm | Không | Không | Có |
| Giỏ hàng, tạo đơn hàng, xem/hủy đơn của chính mình | Không | Có | Có |
| Xem tất cả đơn hàng & cập nhật trạng thái đơn hàng | Không | Không | Có |
| Xem đánh giá sản phẩm | Có | Có | Có |
| Thêm đánh giá; sửa/xóa đánh giá của chính mình | Không | Có | Có (Admin được xóa mọi đánh giá) |
| Các API thống kê | Không | Không | Có |

## 5. Danh sách Collection và các Field
1. **`users`** (12 documents mẫu): `_id` (Number), `ho_ten`, `email`, `mat_khau`, `so_dien_thoai`, `dia_chi`, `anh_dai_dien`, `vai_tro`, `trang_thai`, `gio_hang` (`[{ id_san_pham, id_mau_sac, so_luong }]`), `createdAt`, `updatedAt`.
2. **`danh_muc_san_pham`** (6 documents mẫu): `_id` (Number), `ten`, `mo_ta`, `trang_thai`.
3. **`thuong_hieu`** (6 documents mẫu): `_id` (Number), `ten`, `mo_ta`, `quoc_gia` *(bổ sung)*, `chinh_sach_bao_hanh` *(bổ sung)*, `trang_thai`.
4. **`chat_lieu`** *(Collection bổ sung 1 - 10 documents mẫu)*: `_id` (Number), `ten`, `mo_ta`, `trang_thai`.
5. **`mau_sac`** *(Collection bổ sung 2 - 10 documents mẫu)*: `_id` (Number), `ten`, `ma_mau`, `trang_thai`.
6. **`san_pham`** (30 documents mẫu): `_id` (Number), `ten`, `mo_ta`, `gia`, `gia_khuyen_mai`, `so_luong_ton`, `hinh_anh`, `noi_bat`, `trang_thai`, `id_danh_muc`, `id_thuong_hieu`, `id_chat_lieu` *(bổ sung)*, `ds_id_mau_sac` *(bổ sung)*, `chieu_dai_cm` *(bổ sung)*, `chieu_rong_cm` *(bổ sung)*, `chieu_cao_cm` *(bổ sung)*, `tai_trong_kg` *(bổ sung)*, `co_dieu_chinh_do_cao` *(bổ sung)*, `thoi_gian_bao_hanh_thang` *(bổ sung)*, `diem_danh_gia_tb`, `so_luot_danh_gia`.
7. **`don_hang`** (30 documents mẫu): `_id` (Number), `ma_don_hang`, `id_user`, `chi_tiet_don_hang`, `tong_tien`, `nguoi_nhan`, `ghi_chu`, `phuong_thuc_thanh_toan`, `trang_thai`, `ngay_dat`.
8. **`danh_gia_san_pham`** (30 documents mẫu): `_id` (Number), `id_san_pham`, `id_user`, `so_sao`, `binh_luan`, `trang_thai`.

## 6. Sơ đồ mối liên hệ giữa các Collection
```mermaid
erDiagram
    USERS ||--o{ DON_HANG : dat_hang
    USERS ||--o{ DANH_GIA_SAN_PHAM : viet_danh_gia
    DANH_MUC_SAN_PHAM ||--o{ SAN_PHAM : phan_loai
    THUONG_HIEU ||--o{ SAN_PHAM : so_huu
    CHAT_LIEU ||--o{ SAN_PHAM : cau_tao
    MAU_SAC }o--o{ SAN_PHAM : mau_sac
    SAN_PHAM ||--o{ DANH_GIA_SAN_PHAM : duoc_danh_gia
    SAN_PHAM ||--o{ DON_HANG : chi_tiet
```

## 7. Danh sách API chính
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/me/avatar`, `PUT /api/auth/change-password`
- **Users (Admin)**: `GET /api/users`, `GET /api/users/:id`, `PUT /api/users/:id/role`, `PATCH /api/users/:id/status`
- **Danh mục / Thương hiệu / Chất liệu / Màu sắc**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/trang-thai`, `DELETE /:id` trên `/api/danh-muc`, `/api/thuong-hieu`, `/api/chat-lieu`, `/api/mau-sac`
- **Sản phẩm**: `GET /api/san-pham`, `GET /api/san-pham/goi-y`, `GET /api/san-pham/:id`, `POST /api/san-pham`, `PUT /api/san-pham/:id`, `DELETE /api/san-pham/:id`, `POST /api/san-pham/:id/upload`, `PATCH /api/san-pham/:id/ton-kho`, `PATCH /api/san-pham/:id/noi-bat`
- **Giỏ hàng**: `GET /api/gio-hang`, `POST /api/gio-hang`, `PUT /api/gio-hang/:id_san_pham`, `DELETE /api/gio-hang/:id_san_pham`, `DELETE /api/gio-hang`
- **Đơn hàng**: `POST /api/don-hang`, `GET /api/don-hang/cua-toi`, `GET /api/don-hang`, `GET /api/don-hang/:id`, `PATCH /api/don-hang/:id/trang-thai`, `PATCH /api/don-hang/:id/huy`
- **Đánh giá**: `GET /api/danh-gia`, `GET /api/danh-gia/san-pham/:id_san_pham`, `POST /api/danh-gia`, `PUT /api/danh-gia/:id`, `DELETE /api/danh-gia/:id`
- **Thống kê (Admin)**: `GET /api/thong-ke/tong-quan`, `GET /api/thong-ke/san-pham-theo-danh-muc`, `GET /api/thong-ke/don-hang-theo-trang-thai`, `GET /api/thong-ke/doanh-thu-theo-thang`, `GET /api/thong-ke/san-pham-theo-chat-lieu`

## 8. Những nội dung tự phát triển cho Đề tài 06
- Bổ sung 2 Collection `chat_lieu` và `mau_sac` cùng CRUD và kiểm tra ràng buộc khóa ngoại khi xóa.
- Bổ sung các trường đặc thù cho `san_pham` (`id_chat_lieu`, `ds_id_mau_sac`, `chieu_dai_cm`, `chieu_rong_cm`, `chieu_cao_cm`, `tai_trong_kg`, `co_dieu_chinh_do_cao`, `thoi_gian_bao_hanh_thang`) và `thuong_hieu` (`quoc_gia`, `chinh_sach_bao_hanh`).
- API tìm kiếm, lọc theo chất liệu, màu sắc, kích thước, tải trọng, khả năng điều chỉnh độ cao.
- API thống kê số lượng sản phẩm theo chất liệu bằng MongoDB Aggregation.
- Chức năng mở rộng `GET /api/san-pham/goi-y` tư vấn bàn ghế theo kích thước phòng và ngân sách.

## 9. Phân công công việc
- Huỳnh Tấn Phát (501250508): Thiết kế CSDL MongoDB, xây dựng toàn bộ API, tài liệu Swagger/Postman, seed dữ liệu và kiểm thử.

## 10. Đường dẫn GitHub và URL triển khai
- GitHub Repository: *(Cập nhật sau khi push lên GitHub)*
- URL triển khai (Render): *(Cập nhật sau khi deploy)*
