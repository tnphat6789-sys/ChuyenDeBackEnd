# Back-End Website Bán Bàn Ghế Văn Phòng (Đề tài 06)

Dự án Back-End REST API xây dựng bằng **Node.js, Express, MongoDB, Mongoose**, phục vụ môn học **Chuyên đề Back-End (MĐ501186)**.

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
├── src/
│   ├── config/             # Kết nối MongoDB, Nodemailer, Swagger spec
│   ├── controllers/        # Xử lý logic nghiệp vụ
│   ├── errors/             # Custom Error classes
│   ├── middlewares/        # Auth JWT, Error Handler, Not Found, Upload Multer
│   ├── models/             # 8 Mongoose Models + Counter tự tăng
│   ├── routes/             # REST API Routers
│   ├── seed/               # Script tạo dữ liệu mẫu MongoDB
│   └── utils/              # asyncHandler, numericId, crudFactory, crudRouter
├── tests/                  # Kiểm thử tích hợp API
├── uploads/                # Thư mục lưu hình ảnh upload
├── .env.example
├── BAO_CAO_DE_TAI_06.md    # Báo cáo tổng hợp đề tài
├── package.json
└── server.js
```

## Hướng dẫn cài đặt và chạy
1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Tạo file `.env` từ `.env.example` (mặc định kết nối `mongodb://127.0.0.1:27017/ban_ghe_van_phong`, có thể đổi sang MongoDB Atlas URI khi triển khai).
3. Khởi tạo dữ liệu mẫu vào MongoDB:
   ```bash
   npm run seed
   ```
4. Khởi động server:
   ```bash
   npm start
   ```
5. Truy cập tài liệu Swagger UI tại: `http://localhost:5000/api-docs`
6. Chạy kiểm thử tự động:
   ```bash
   npm test
   ```

## Tài khoản mẫu (Mật khẩu mặc định: `123456`)
- **Admin**: `admin@officefurniture.vn`
- **Khách hàng**: `khoi.nguyen@demo.local`
