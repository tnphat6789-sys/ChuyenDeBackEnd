# Back-End Website Bán Bàn Ghế Văn Phòng (Đề tài 06)

Dự án Back-End REST API kèm giao diện demo xây dựng bằng **Node.js, Express, MongoDB, Mongoose**, phục vụ môn học **Chuyên đề Back-End (MĐ501186)**.

## Công nghệ sử dụng
- **Runtime & Framework**: Node.js, Express
- **Cơ sở dữ liệu**: MongoDB (Local hoặc MongoDB Atlas) & Mongoose
- **Xác thực & Phân quyền**: JWT (`jsonwebtoken`), `bcryptjs`
- **Bảo mật**: `helmet`, `cors`, `express-rate-limit`
- **Upload & Email**: `multer`, `nodemailer`
- **Tài liệu API**: Swagger UI (`/api-docs`) & Postman Collection (`postman/DeTai06_BanGheVanPhong.postman_collection.json`)

## Cấu trúc thư mục
```text
├── postman/                # Postman Collection v2.1
├── public/                 # Giao diện Web demo (HTML, CSS, JS)
│   ├── css/
│   ├── js/
│   └── index.html
├── src/
│   ├── config/             # Kết nối MongoDB, Nodemailer, Swagger spec
│   ├── controllers/        # Xử lý logic nghiệp vụ
│   ├── errors/             # Custom Error classes
│   ├── middlewares/        # Auth JWT, Error Handler, Not Found, Upload Multer
│   ├── models/             # 8 Mongoose Models + Counter tự tăng
│   ├── routes/             # REST API Routers
│   ├── seed/               # Script tạo dữ liệu mẫu MongoDB
│   ├── utils/              # asyncHandler, numericId, crudFactory, crudRouter
│   └── app.js              # Khởi tạo Express app và middleware
├── tests/                  # Kiểm thử tích hợp API
├── uploads/                # Thư mục lưu hình ảnh upload
├── .env.example
├── package.json
└── server.js
```

## Hướng dẫn cài đặt và chạy

### 1. Cài đặt thư viện
```bash
npm install
```

### 2. Cấu hình biến môi trường
Tạo file `.env` từ `.env.example`:
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

Cập nhật `MONGODB_URI` trong `.env`:
- **MongoDB Local (mặc định):**
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/ban_ghe_van_phong
  ```
- **MongoDB Atlas:**
  ```env
  MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ban_ghe_van_phong
  ```
  *(Lưu ý: không commit file `.env` lên GitHub. File này đã được loại trừ trong `.gitignore`.)*

### 3. Nạp dữ liệu mẫu vào MongoDB
```bash
npm run seed
```
*(Lưu ý: lệnh này sẽ xóa dữ liệu cũ trong các collection liên quan và tạo lại dữ liệu mẫu.)*

### 4. Khởi động server
```bash
# Chế độ thường
npm start

# Chế độ phát triển (tự restart khi sửa file)
npm run dev
```

### 5. Đường dẫn chính
- **Giao diện Web demo**: `http://localhost:5000`
- **Swagger UI**: `http://localhost:5000/api-docs`
- **Thông tin API**: `http://localhost:5000/api-info`
- **Health check**: `http://localhost:5000/api/health`

### 6. Chạy kiểm thử tự động
```bash
npm test
```

## Các nhóm API chính
- `/api/auth` — Đăng ký, đăng nhập, đăng xuất, hồ sơ cá nhân, ảnh đại diện, đổi mật khẩu
- `/api/users` — Quản lý người dùng (Admin)
- `/api/danh-muc` — Danh mục sản phẩm
- `/api/thuong-hieu` — Thương hiệu
- `/api/chat-lieu` — Chất liệu
- `/api/mau-sac` — Màu sắc
- `/api/san-pham` — Sản phẩm, tìm kiếm/lọc, gợi ý, tồn kho, upload ảnh
- `/api/gio-hang` — Giỏ hàng
- `/api/don-hang` — Đặt hàng, tra cứu và cập nhật trạng thái đơn hàng
- `/api/danh-gia` — Đánh giá sản phẩm
- `/api/thong-ke` — Thống kê tổng quan, sản phẩm, đơn hàng, doanh thu (Admin)

Chi tiết request/response và xác thực JWT xem trực tiếp tại `/api-docs` hoặc import Postman Collection trong thư mục `postman/`.

## Tài khoản mẫu (Mật khẩu mặc định: `123456`)
- **Admin**: `admin@officefurniture.vn`
- **Quản lý (Admin)**: `manager@officefurniture.vn`
- **Khách hàng**: `khoi.nguyen@demo.local`
