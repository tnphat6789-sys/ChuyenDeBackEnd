const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'API Website Bán Bàn Ghế Văn Phòng (Đề tài 06)',
    version: '1.0.0',
    description:
      'REST API Back-End sử dụng Node.js, Express, MongoDB, Mongoose, JWT, Multer, Nodemailer và Swagger UI.',
  },
  servers: [
    { url: 'http://localhost:5000', description: 'Local Development Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  tags: [
    { name: 'Auth', description: 'Đăng ký, đăng nhập, thông tin cá nhân & đổi mật khẩu' },
    { name: 'Users', description: 'Quản lý tài khoản & phân quyền (Admin)' },
    { name: 'DanhMuc', description: 'Quản lý danh mục sản phẩm' },
    { name: 'ThuongHieu', description: 'Quản lý thương hiệu (bổ sung quốc gia, chính sách bảo hành)' },
    { name: 'ChatLieu', description: 'Quản lý chất liệu nội thất (Collection bổ sung 1)' },
    { name: 'MauSac', description: 'Quản lý màu sắc sản phẩm (Collection bổ sung 2)' },
    { name: 'SanPham', description: 'Quản lý sản phẩm bàn ghế văn phòng, tìm kiếm, lọc & gợi ý không gian' },
    { name: 'GioHang', description: 'Quản lý giỏ hàng của người dùng' },
    { name: 'DonHang', description: 'Đặt hàng, theo dõi, cập nhật trạng thái & gửi email' },
    { name: 'DanhGia', description: 'Đánh giá sản phẩm & tính điểm trung bình' },
    { name: 'ThongKe', description: 'Thống kê tổng quan & Aggregation (Admin)' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Auth'],
        summary: 'Kiểm tra trạng thái hoạt động của API',
        responses: { 200: { description: 'API hoạt động bình thường' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Đăng ký tài khoản khách hàng',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ho_ten', 'email', 'mat_khau'],
                properties: {
                  ho_ten: { type: 'string', example: 'Nguyễn Văn An' },
                  email: { type: 'string', example: 'an.nguyen@example.com' },
                  mat_khau: { type: 'string', example: '123456' },
                  so_dien_thoai: { type: 'string', example: '0901234567' },
                  dia_chi: { type: 'string', example: '123 Lê Lợi, Q.1, TP.HCM' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Đăng ký thành công' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Đăng nhập nhận JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'mat_khau'],
                properties: {
                  email: { type: 'string', example: 'admin@officefurniture.vn' },
                  mat_khau: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Đăng nhập thành công' } },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Đăng xuất',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Đăng xuất thành công' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Xem thông tin cá nhân',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Thông tin người dùng hiện tại' } },
      },
      put: {
        tags: ['Auth'],
        summary: 'Cập nhật thông tin cá nhân',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  ho_ten: { type: 'string' },
                  so_dien_thoai: { type: 'string' },
                  dia_chi: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
    },
    '/api/auth/change-password': {
      put: {
        tags: ['Auth'],
        summary: 'Đổi mật khẩu',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['mat_khau_cu', 'mat_khau_moi'],
                properties: {
                  mat_khau_cu: { type: 'string', example: '123456' },
                  mat_khau_moi: { type: 'string', example: '654321' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Đổi mật khẩu thành công' } },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'Danh sách người dùng (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'vai_tro', in: 'query', schema: { type: 'string', enum: ['admin', 'khach_hang'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách người dùng' } },
      },
    },
    '/api/users/{id}/role': {
      put: {
        tags: ['Users'],
        summary: 'Phân quyền người dùng (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { vai_tro: { type: 'string', enum: ['admin', 'khach_hang'] } },
              },
            },
          },
        },
        responses: { 200: { description: 'Cập nhật vai trò thành công' } },
      },
    },
    '/api/users/{id}/status': {
      patch: {
        tags: ['Users'],
        summary: 'Khóa / mở khóa tài khoản (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { trang_thai: { type: 'boolean' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Cập nhật trạng thái thành công' } },
      },
    },
    '/api/danh-muc': {
      get: { tags: ['DanhMuc'], summary: 'Danh sách danh mục sản phẩm', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['DanhMuc'],
        summary: 'Thêm danh mục (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ten'],
                properties: { ten: { type: 'string' }, mo_ta: { type: 'string' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/danh-muc/{id}': {
      get: {
        tags: ['DanhMuc'],
        summary: 'Chi tiết danh mục',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      put: {
        tags: ['DanhMuc'],
        summary: 'Cập nhật danh mục (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      delete: {
        tags: ['DanhMuc'],
        summary: 'Xóa danh mục (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/thuong-hieu': {
      get: { tags: ['ThuongHieu'], summary: 'Danh sách thương hiệu', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['ThuongHieu'],
        summary: 'Thêm thương hiệu (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ten'],
                properties: {
                  ten: { type: 'string' },
                  quoc_gia: { type: 'string' },
                  chinh_sach_bao_hanh: { type: 'string' },
                  mo_ta: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/chat-lieu': {
      get: { tags: ['ChatLieu'], summary: 'Danh sách chất liệu', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['ChatLieu'],
        summary: 'Thêm chất liệu (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ten'],
                properties: { ten: { type: 'string' }, mo_ta: { type: 'string' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/chat-lieu/{id}': {
      get: {
        tags: ['ChatLieu'],
        summary: 'Chi tiết chất liệu',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      put: {
        tags: ['ChatLieu'],
        summary: 'Cập nhật chất liệu (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      delete: {
        tags: ['ChatLieu'],
        summary: 'Xóa chất liệu (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/mau-sac': {
      get: { tags: ['MauSac'], summary: 'Danh sách màu sắc', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['MauSac'],
        summary: 'Thêm màu sắc (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ten', 'ma_mau'],
                properties: { ten: { type: 'string' }, ma_mau: { type: 'string', example: '#1E293B' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/mau-sac/{id}': {
      get: {
        tags: ['MauSac'],
        summary: 'Chi tiết màu sắc',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      put: {
        tags: ['MauSac'],
        summary: 'Cập nhật màu sắc (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      delete: {
        tags: ['MauSac'],
        summary: 'Xóa màu sắc (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/san-pham': {
      get: {
        tags: ['SanPham'],
        summary: 'Tìm kiếm, lọc, sắp xếp và phân trang bàn ghế văn phòng',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'id_danh_muc', in: 'query', schema: { type: 'integer' } },
          { name: 'id_thuong_hieu', in: 'query', schema: { type: 'integer' } },
          { name: 'id_chat_lieu', in: 'query', schema: { type: 'integer' } },
          { name: 'id_mau_sac', in: 'query', schema: { type: 'integer' } },
          { name: 'gia_min', in: 'query', schema: { type: 'number' } },
          { name: 'gia_max', in: 'query', schema: { type: 'number' } },
          { name: 'chieu_dai_min', in: 'query', schema: { type: 'number' } },
          { name: 'chieu_dai_max', in: 'query', schema: { type: 'number' } },
          { name: 'chieu_rong_min', in: 'query', schema: { type: 'number' } },
          { name: 'chieu_rong_max', in: 'query', schema: { type: 'number' } },
          { name: 'tai_trong_min', in: 'query', schema: { type: 'number' } },
          { name: 'co_dieu_chinh_do_cao', in: 'query', schema: { type: 'boolean' } },
          { name: 'noi_bat', in: 'query', schema: { type: 'boolean' } },
          { name: 'sort', in: 'query', schema: { type: 'string', example: '-gia' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
        ],
        responses: { 200: { description: 'Danh sách sản phẩm' } },
      },
      post: {
        tags: ['SanPham'],
        summary: 'Thêm sản phẩm mới (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/san-pham/goi-y': {
      get: {
        tags: ['SanPham'],
        summary: 'Mở rộng Đề tài 06: Gợi ý bàn ghế theo kích thước không gian và ngân sách',
        parameters: [
          { name: 'chieu_dai_toi_da_cm', in: 'query', schema: { type: 'number', example: 140 } },
          { name: 'chieu_rong_toi_da_cm', in: 'query', schema: { type: 'number', example: 80 } },
          { name: 'chieu_cao_toi_da_cm', in: 'query', schema: { type: 'number', example: 125 } },
          { name: 'ngan_sach_toi_da', in: 'query', schema: { type: 'number', example: 5000000 } },
          { name: 'id_danh_muc', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Danh sách sản phẩm gợi ý' } },
      },
    },
    '/api/san-pham/{id}': {
      get: {
        tags: ['SanPham'],
        summary: 'Chi tiết sản phẩm',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      put: {
        tags: ['SanPham'],
        summary: 'Cập nhật sản phẩm (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      delete: {
        tags: ['SanPham'],
        summary: 'Xóa sản phẩm (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/san-pham/{id}/upload': {
      post: {
        tags: ['SanPham'],
        summary: 'Upload hình ảnh sản phẩm (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  hinh_anh: { type: 'array', items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Upload thành công' } },
      },
    },
    '/api/san-pham/{id}/hinh-anh': {
      delete: {
        tags: ['SanPham'],
        summary: 'Xóa một hình ảnh khỏi sản phẩm và thư mục uploads (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['imagePath'],
                properties: {
                  imagePath: { type: 'string', example: '/uploads/1797900018700-meobeo.jpg' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Xóa hình ảnh thành công' } },
      },
    },
    '/api/gio-hang': {
      get: { tags: ['GioHang'], summary: 'Xem giỏ hàng', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['GioHang'],
        summary: 'Thêm sản phẩm vào giỏ hàng',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['id_san_pham', 'so_luong'],
                properties: {
                  id_san_pham: { type: 'integer', example: 1 },
                  id_mau_sac: { type: 'integer', example: 1 },
                  so_luong: { type: 'integer', example: 2 },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'OK' } },
      },
      delete: { tags: ['GioHang'], summary: 'Làm rỗng giỏ hàng', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/gio-hang/{id_san_pham}': {
      put: {
        tags: ['GioHang'],
        summary: 'Cập nhật số lượng trong giỏ',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id_san_pham', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      delete: {
        tags: ['GioHang'],
        summary: 'Xóa một sản phẩm khỏi giỏ',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id_san_pham', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/don-hang': {
      post: {
        tags: ['DonHang'],
        summary: 'Tạo đơn hàng từ giỏ hàng và gửi Email xác nhận',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Đặt hàng thành công' } },
      },
      get: {
        tags: ['DonHang'],
        summary: 'Danh sách tất cả đơn hàng (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/don-hang/cua-toi': {
      get: {
        tags: ['DonHang'],
        summary: 'Lịch sử đơn hàng của khách hàng đang đăng nhập',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/don-hang/{id}/trang-thai': {
      patch: {
        tags: ['DonHang'],
        summary: 'Cập nhật trạng thái đơn hàng (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/don-hang/{id}/huy': {
      patch: {
        tags: ['DonHang'],
        summary: 'Hủy đơn hàng (khi đang chờ xác nhận)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/danh-gia': {
      get: { tags: ['DanhGia'], summary: 'Danh sách đánh giá sản phẩm', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['DanhGia'],
        summary: 'Thêm đánh giá sản phẩm',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/danh-gia/admin': {
      get: {
        tags: ['DanhGia'],
        summary: 'Danh sách toàn bộ đánh giá gồm cả đã ẩn (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id_san_pham', in: 'query', schema: { type: 'integer' } },
          { name: 'so_sao', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
          { name: 'trang_thai', in: 'query', schema: { type: 'boolean' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string', example: '-createdAt' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách đánh giá cho Admin' } },
      },
    },
    '/api/danh-gia/{id}/trang-thai': {
      patch: {
        tags: ['DanhGia'],
        summary: 'Ẩn / hiện đánh giá và tự tính lại điểm trung bình sản phẩm (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  trang_thai: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Cập nhật trạng thái đánh giá thành công' } },
      },
    },
    '/api/danh-gia/san-pham/{id_san_pham}': {
      get: {
        tags: ['DanhGia'],
        summary: 'Xem đánh giá theo sản phẩm',
        parameters: [{ name: 'id_san_pham', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/thong-ke/tong-quan': {
      get: { tags: ['ThongKe'], summary: 'Thống kê tổng quan (countDocuments + doanh thu)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/thong-ke/san-pham-theo-danh-muc': {
      get: { tags: ['ThongKe'], summary: 'Thống kê sản phẩm theo danh mục hoặc thương hiệu', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/thong-ke/don-hang-theo-trang-thai': {
      get: { tags: ['ThongKe'], summary: 'Thống kê đơn hàng theo trạng thái', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/thong-ke/doanh-thu-theo-thang': {
      get: { tags: ['ThongKe'], summary: 'Thống kê giá trị đơn hàng hoàn thành theo tháng', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/thong-ke/san-pham-theo-chat-lieu': {
      get: { tags: ['ThongKe'], summary: 'Thống kê số lượng sản phẩm theo chất liệu (Đề tài 06)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
  },
};

module.exports = swaggerDocument;
