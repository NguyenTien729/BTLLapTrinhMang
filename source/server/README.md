# PTITChat Server

Express, MongoDB/Mongoose và Socket.IO dùng chung server HTTP cổng 5000.
Hướng dẫn toàn hệ thống, API và sự kiện nằm trong [README gốc](../../README.md).

## Cài đặt và chạy

Từ thư mục gốc repository:

```powershell
cd source/server
npm ci
Copy-Item .env.example .env
```

Sửa .env: MONGO_URI đến MongoDB local/Atlas; JWT_SECRET ngẫu nhiên ít nhất 32 byte;
CLIENT_ORIGIN=http://localhost:5173 khi chạy Vite. Khởi động MongoDB rồi chạy:

```powershell
npm run dev
```

npm start chạy không watch. GET http://localhost:5000/api/health kiểm tra HTTP.

## Cấu trúc

- server.js: kết nối database, khởi tạo HTTP/Socket.IO và xử lý shutdown.
- src/app.js: Express, middleware, route và xử lý lỗi.
- src/controllers, routes, models, services: xử lý API và nghiệp vụ.
- src/socket: JWT handshake, chat, presence và thông báo.
- src/middleware: xác thực, upload và giới hạn sự kiện.
- src/seeds: script tạo dữ liệu mẫu; chỉ chạy trên database demo chủ động lựa chọn.
- config/db.js và src/config/db.js: cấu hình database hiện có, giữ tương thích.
- uploads: tệp runtime, không commit nội dung người dùng.
- test và src/tests: kiểm thử tự động.
- demo-server: module legacy độc lập, không cần cho ứng dụng chính.

## Kiểm thử

```powershell
npm test
npm run test:socket
npm run test:all
```

Bộ mặc định có test legacy, dùng chung dependencies đã khai báo ở module server.
Test tích hợp tự tạo và xóa database ptitchat_test_* riêng. Nếu không đặt
MONGODB_URI_TEST, mongodb-memory-server tải binary vào .mongodb-binaries ở gốc.

## Docker

Từ thư mục gốc, cấu hình .env theo .env.example rồi chạy docker compose up --build -d.
Compose truyền biến môi trường trực tiếp và mount named volume uploads.

## Tài liệu bổ sung

- [Bạn bè và Người lạ](FRIENDS.md)
- [Hiệu năng](PERFORMANCE.md)
- [Bảo mật](SECURITY.md)
