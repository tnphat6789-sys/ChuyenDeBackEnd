# Website Bán Bàn Ghế Văn Phòng

Ứng dụng bán bàn ghế văn phòng gồm giao diện web và REST API, xây dựng bằng Node.js, Express, MongoDB và Mongoose cho đề tài Chuyên đề Back-End (MĐ501186).

## Tính năng

- Duyệt, tìm kiếm và lọc sản phẩm; gợi ý sản phẩm theo kích thước không gian và ngân sách.
- Đăng ký, đăng nhập, xác thực JWT và phân quyền khách hàng/quản trị viên.
- Quản lý giỏ hàng, đặt hàng, theo dõi trạng thái đơn hàng và gửi email thông báo (SMTP tùy chọn).
- Quản trị sản phẩm, tồn kho, ảnh sản phẩm, danh mục, thương hiệu, chất liệu và màu sắc.
- Quản lý và ẩn/hiện đánh giá; điểm đánh giá sản phẩm được cập nhật theo các đánh giá đang hiển thị.
- Thống kê tổng quan, đơn hàng, doanh thu và sản phẩm.
- Giao diện web cho cửa hàng và quản trị; API được mô tả bằng Swagger và có Postman collection.

## Công nghệ

- Node.js, Express, MongoDB, Mongoose
- JWT, bcryptjs
- Helmet, CORS, express-rate-limit
- Multer (upload ảnh), Nodemailer (email)
- Swagger UI, Node.js test runner

## Yêu cầu

- Node.js 18 trở lên và npm
- MongoDB Community Server đang chạy trên máy, hoặc MongoDB Atlas
- MongoDB Compass là tùy chọn để xem/quản lý dữ liệu; Compass không thay thế MongoDB Server

## Cài đặt và chạy

1. Tải mã nguồn bằng Git:

   ```bash
   git clone https://github.com/tnphat6789-sys/ChuyenDeBackEnd.git
   cd ChuyenDeBackEnd
   ```

   Hoặc tải ZIP từ GitHub, giải nén rồi mở thư mục dự án trong VS Code.

2. Cài thư viện:

   ```bash
   npm install
   ```

3. Tạo file `.env` từ `.env.example`.

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   macOS/Linux:

   ```bash
   cp .env.example .env
   ```

   Mặc định dự án kết nối tới MongoDB local:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/ban_ghe_van_phong
   ```

   Đảm bảo MongoDB Server đang chạy. Có thể thay `MONGODB_URI` bằng connection string của MongoDB Atlas. Hãy đặt `JWT_SECRET` thành một chuỗi ngẫu nhiên riêng; không đưa file `.env` lên GitHub. SMTP không bắt buộc khi chạy local; nếu chưa cấu hình, email được giả lập và ghi preview ra terminal.

4. Tạo dữ liệu mẫu và chạy ứng dụng:

   ```bash
   npm run seed
   npm start
   ```

   **Lưu ý:** `npm run seed` xóa dữ liệu hiện có trong database được cấu hình rồi tạo lại dữ liệu mẫu. Chỉ chạy trên database thử nghiệm hoặc database mới.

5. Mở:

   - Website: `http://localhost:5000`
   - Swagger API: `http://localhost:5000/api-docs`
   - Health check: `http://localhost:5000/api/health`

Chạy chế độ tự khởi động lại khi sửa code:

```bash
npm run dev
```

## API chính

Các API đều có tiền tố `/api`. Xem Swagger UI hoặc Postman collection để biết đầy đủ request/response và quyền truy cập.

| Nhóm | Đường dẫn |
| --- | --- |
| Xác thực | `/api/auth` |
| Sản phẩm | `/api/san-pham` |
| Giỏ hàng | `/api/gio-hang` |
| Đơn hàng | `/api/don-hang` |
| Đánh giá | `/api/danh-gia` |
| Thống kê | `/api/thong-ke` |
| Người dùng | `/api/users` |

Một số thao tác quản trị bổ sung: xóa ảnh sản phẩm `DELETE /api/san-pham/:id/hinh-anh`, quản lý đánh giá tại `/api/danh-gia/admin`, và đổi trạng thái đánh giá tại `PATCH /api/danh-gia/:id/trang-thai`. Chỉ tài khoản admin được phép dùng các thao tác quản trị.

## Dữ liệu mẫu và kiểm thử

Tài khoản được tạo bởi seed (mật khẩu mặc định `123456`, chỉ dùng local):

- Admin: `admin@officefurniture.vn`
- Khách hàng: `khoi.nguyen@demo.local`

Chạy kiểm thử tích hợp:

```bash
npm test
```

Kiểm thử cần MongoDB đang chạy và database có dữ liệu mẫu. Không chạy seed trên database có dữ liệu cần giữ vì seed sẽ xóa và tạo lại dữ liệu.

## Cấu trúc dự án

```text
├── postman/                 # Postman Collection
├── public/                  # Giao diện web, CSS và JavaScript
├── src/
│   ├── config/              # MongoDB, email, Swagger
│   ├── controllers/         # Xử lý nghiệp vụ
│   ├── errors/              # Lớp lỗi ứng dụng
│   ├── middlewares/         # Xác thực, xử lý lỗi, upload
│   ├── models/              # Mongoose models
│   ├── routes/              # REST API routes
│   ├── seed/                # Dữ liệu mẫu
│   └── utils/               # Hàm dùng chung
├── tests/                   # Kiểm thử API
├── uploads/                 # Ảnh được tải lên
├── .env.example
├── package.json
└── server.js
```
