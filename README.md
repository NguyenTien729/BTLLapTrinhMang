# PTITChat — Nhóm 13

Đồ án môn Lập trình mạng, Học viện Công nghệ Bưu chính Viễn thông (PTIT).
Ứng dụng nhắn tin thời gian thực với React, Express, MongoDB và Socket.IO.

## Thông tin nhóm

| STT | Họ và tên        | MSSV       | Phụ trách                                                                      |
| --- | ---------------- | ---------- | ------------------------------------------------------------------------------ |
| 1   | Ngô Bùi Tùng     | B23DCCN900 | Fullstack, thiết kế CSDL, API hội thoại/tin nhắn, upload, tích hợp và kiểm thử |
| 2   | Nguyễn Mạnh Tiến | B23DCCN820 | Backend, xác thực và quản lý người dùng                                        |
| 3   | Trần Đăng Ninh   | B23DCCN634 | Backend, Socket.IO và trạng thái trực tuyến                                    |
| 4   | Nguyễn Hoàng Sơn | B23DCCN721 | Frontend và giao diện người dùng                                               |

Tên nhóm: Nhóm 13. Chủ đề: Ứng dụng nhắn tin thời gian thực PTITChat.
Thông tin email thành viên cần được nhóm bổ sung trước khi nộp.
Danh sách trên giữ nguyên từ dự án hiện tại; nhóm cần xác minh với giảng viên về giới hạn tối đa 3 sinh viên trong INSTRUCTION.md.

## Mô tả hệ thống

Client gọi REST API để đăng ký, đăng nhập, quản lý hồ sơ, hội thoại, bạn bè,
lịch sử tin nhắn và tệp đính kèm. Socket.IO xác thực bằng JWT và đồng bộ tin nhắn,
trạng thái đã đọc, đang nhập, online/offline và thông báo giữa các phiên.
Express và Socket.IO dùng chung HTTP server cổng 5000; MongoDB lưu dữ liệu.

![Kiến trúc hệ thống](statics/diagram.svg)

Chức năng chính:

- Đăng ký, đăng nhập bằng email và mật khẩu; quản lý hồ sơ.
- Chat trực tiếp và chat nhóm; trả lời, sửa, thu hồi và tìm kiếm tin nhắn.
- Chống trùng tin nhắn bằng clientTempId; đồng bộ khi kết nối lại.
- Kết bạn, lời mời kết bạn và phân loại hội thoại Người lạ.
- Gửi ảnh, video và tài liệu tối đa 25 MB/tệp; tải tệp có xác thực.
- Hiển thị trạng thái trực tuyến, đang nhập, đã đọc và thông báo.
- Giao diện sáng/tối.

## Công nghệ sử dụng

| Thành phần | Công nghệ                                                 | Vai trò                                                     |
| ---------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| Client     | React 19, Vite 6, Tailwind CSS 4                          | Giao diện web                                               |
| Server     | Node.js 22, Express 4                                     | REST API và HTTP server                                     |
| Realtime   | Socket.IO 4                                               | Sự kiện hai chiều, xác nhận và reconnect                    |
| Database   | MongoDB 6, Mongoose 8                                     | Lưu người dùng, hội thoại, tin nhắn, bạn bè và metadata tệp |
| Xác thực   | JWT, bcryptjs                                             | Token và băm mật khẩu                                       |
| Upload     | Multer                                                    | Nhận tệp multipart/form-data                                |
| Triển khai | Docker Compose, Nginx                                     | MongoDB, server và client                                   |
| Kiểm thử   | Node test runner, Supertest, jsdom, mongodb-memory-server | API, realtime và React                                      |

## Cấu trúc dự án

```text
BTLLapTrinhMang/
├── README.md
├── INSTRUCTION.md             # Nguyên bản hướng dẫn của giảng viên
├── .gitignore
├── .env.example               # Cấu hình Docker Compose
├── docker-compose.yml
├── statics/
│   ├── diagram.svg            # Sơ đồ kiến trúc
│   └── screenshots/           # Bổ sung ảnh demo thực tế trước khi nộp
└── source/
    ├── .gitignore
    ├── client/
    │   ├── README.md
    │   ├── src/               # components, hooks, pages, services, utils
    │   ├── tests/
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── vite.config.js
    │   ├── Dockerfile
    │   └── nginx.conf
    ├── server/
    │   ├── README.md
    │   ├── src/               # config, controllers, middleware, models,
    │   │                      # routes, services, socket, seeds, tests
    │   ├── config/
    │   ├── test/
    │   ├── uploads/           # Dữ liệu runtime, không commit
    │   ├── demo-server/       # Server legacy, không dùng cho ứng dụng chính
    │   ├── server.js
    │   ├── .env.example
    │   ├── package.json
    │   ├── package-lock.json
    │   └── Dockerfile
    └── tools/
        └── PTITChat.postman_collection.json
```

Các tên service Docker `backend` và `frontend` được giữ để Nginx tiếp tục phân giải
đúng địa chỉ nội bộ. Đường dẫn mã nguồn là source/server và source/client.

## Hướng dẫn chạy dự án

### 1. Chuẩn bị

Clone repository của nhóm và mở terminal tại thư mục gốc BTLLapTrinhMang.
Cần Node.js 22.13 trở lên, npm và MongoDB local/Atlas; hoặc Docker có Compose v2.
Các lệnh dưới đây dùng PowerShell. Nếu PowerShell chặn npm.ps1, dùng npm.cmd.

### 2. Chạy server local

```powershell
cd source/server
npm ci
Copy-Item .env.example .env
```

Sửa source/server/.env:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ptitchat
JWT_SECRET=replace-this-with-a-random-secret-of-at-least-32-bytes
CLIENT_ORIGIN=http://localhost:5173
```

Thay JWT_SECRET bằng chuỗi ngẫu nhiên riêng ít nhất 32 byte. Với Atlas, dùng URI
của bạn và cấu hình quyền truy cập tương ứng. Khởi động MongoDB trước, sau đó:

```powershell
npm run dev
```

Kiểm tra tại http://localhost:5000/api/health. Dùng npm start để chạy không watch.
Không có tài khoản mẫu mặc định; có thể đăng ký trực tiếp từ giao diện.

### 3. Chạy client local

Mở terminal thứ hai từ thư mục gốc:

```powershell
cd source/client
npm ci
npm run dev
```

Mở http://localhost:5173. Vite proxy /api, /uploads và /socket.io đến server cổng 5000.
Nếu Vite chọn cổng khác do cổng bận, cập nhật CLIENT_ORIGIN và khởi động lại server.

### 4. Chạy Docker

Từ thư mục gốc, tạo .env nếu chưa có:

```powershell
Copy-Item .env.example .env
```

Đặt JWT_SECRET riêng trong .env, giữ CLIENT_ORIGIN=http://localhost:8080 rồi chạy:

```powershell
docker compose config --quiet
docker compose up --build -d
```

Mở http://localhost:8080. Compose chạy MongoDB, backend cổng 5000 và frontend
Nginx cổng 8080. MongoDB và uploads dùng named volume để giữ dữ liệu qua lần khởi động.
Không cần cấu hình source/server/.env khi chạy bằng Compose.

```powershell
docker compose logs -f backend
docker compose down
```

### 5. Build và kiểm thử

Từ thư mục gốc:

```powershell
cd source/server
npm ci
npm test
npm run test:socket
cd ../client
npm ci
npm test
npm run build
```

Test tích hợp dùng MongoDB tạm với tên database riêng. Lần chạy đầu cần tải binary
MongoDB vào .mongodb-binaries ở gốc; hoặc đặt MONGODB_URI_TEST đến MongoDB phục vụ
kiểm thử. Test frontend tích hợp cần dependencies của cả client và server.

Bộ test mặc định bao gồm test legacy test/chat-server.test.mjs; module legacy dùng
cùng dependencies ở source/server. Server legacy chạy bằng npm run server:legacy
từ source/server, mặc định cổng 3001; không cần cho ứng dụng chính.
Dùng npm run test:all để chạy bộ mặc định và bộ socket trong src/tests.

## Giao tiếp và giao thức

REST API dùng HTTP với JSON; upload dùng multipart/form-data. Các endpoint bảo vệ
yêu cầu Authorization: Bearer <JWT>. Socket.IO dùng auth.token trong handshake;
Socket.IO có thể dùng WebSocket hoặc HTTP long-polling tùy quá trình kết nối.

| Method            | Endpoint                         | Input chính                                     | Output / mục đích         |
| ----------------- | -------------------------------- | ----------------------------------------------- | ------------------------- |
| GET               | /api/health                      | Không                                           | Trạng thái server         |
| POST              | /api/auth/register               | username, email, password, displayName          | Tài khoản và token        |
| POST              | /api/auth/login                  | email, password                                 | Tài khoản và token        |
| GET               | /api/auth/me                     | Bearer token                                    | Người dùng hiện tại       |
| GET / PATCH / PUT | /api/users/me                    | Token, hồ sơ khi cập nhật                       | Hồ sơ người dùng          |
| GET               | /api/users và /api/users/search  | q khi tìm kiếm                                  | Danh sách người dùng      |
| GET / POST        | /api/conversations               | Dữ liệu hội thoại trực tiếp khi tạo             | Danh sách hoặc hội thoại  |
| POST              | /api/conversations/group         | Dữ liệu tên nhóm, thành viên                    | Nhóm chat                 |
| PATCH             | /api/conversations/:id           | Thông tin nhóm/thành viên                       | Hội thoại đã cập nhật     |
| GET               | /api/messages/:conversationId    | Tham số phân trang                              | Lịch sử tin nhắn          |
| POST              | /api/messages                    | conversationId, text, attachments, clientTempId | Tin nhắn mới              |
| PATCH / DELETE    | /api/messages/:id                | text khi sửa                                    | Sửa hoặc thu hồi tin nhắn |
| GET               | /api/messages/search             | q và điều kiện hội thoại                        | Tin nhắn phù hợp          |
| POST              | /api/uploads                     | Tệp multipart                                   | Metadata và URL tệp       |
| GET               | /uploads/:filename               | Token và quyền truy cập                         | Nội dung tệp              |
| GET               | /api/friends                     | Token                                           | Danh sách bạn bè          |
| GET / POST        | /api/friends/requests            | recipientId khi gửi                             | Lời mời kết bạn           |
| POST              | /api/friends/requests/:id/accept | Token                                           | Chấp nhận lời mời         |
| DELETE            | /api/friends/requests/:id        | Token                                           | Hủy hoặc từ chối lời mời  |
| DELETE            | /api/friends/:userId             | Token                                           | Hủy kết bạn               |

| Sự kiện Socket.IO                           | Chiều           | Nội dung                        |
| ------------------------------------------- | --------------- | ------------------------------- |
| conversation:join / conversation:leave      | Client → Server | Tham gia/rời room hội thoại     |
| message:send                                | Client → Server | Gửi tin, có callback xác nhận   |
| message:new                                 | Server → Client | Tin nhắn mới                    |
| message:edit / message:revoke               | Client → Server | Sửa/thu hồi tin                 |
| message:edited / message:revoked            | Server → Client | Đồng bộ sửa/thu hồi             |
| message:seen                                | Hai chiều       | Cập nhật trạng thái đã đọc      |
| typing:start / typing:stop                  | Hai chiều       | Trạng thái đang nhập            |
| presence:list                               | Server → Client | Danh sách người dùng trực tuyến |
| user:online / user:offline                  | Server → Client | Thay đổi trạng thái hiện diện   |
| conversation:updated / conversation:removed | Server → Client | Thay đổi hội thoại              |
| friends:changed                             | Server → Client | Yêu cầu đồng bộ quan hệ bạn bè  |
| notification:new                            | Server → Client | Thông báo tin nhắn              |
| auth:expired                                | Server → Client | Token hết hạn, ngắt kết nối     |

Bộ Postman ở source/tools/PTITChat.postman_collection.json được giữ từ dự án cũ;
đối chiếu route trong source/server/src/routes khi bổ sung request mới.

## Kết quả thực nghiệm

Kiểm tra sau khi chuyển cấu trúc ngày 13/12/2026 (Node.js 22.20.0):

| Kiểm tra                 | Kết quả                              |
| ------------------------ | ------------------------------------ |
| Client npm run build     | Đạt                                  |
| Client npm test          | 11/11 test đạt                       |
| Server npm run test:all  | 42/45 test đạt                       |
| File đã chuyển           | Đủ 118 file được Git theo dõi        |
| Liên kết Markdown nội bộ | Đạt                                  |
| Docker runtime           | Chưa chạy: môi trường chưa có Docker |

Ba test chưa đạt ở source/server/test/auth.test.js: hai test đăng ký mock
User.exists/User.create trong khi controller dùng findOne và instance.save;
test hồ sơ mock findById bằng Promise thay vì query có select.
Bộ test này cũng còn giả định khác về chuẩn hóa username và kiểm tra mật khẩu.
Chưa sửa nghiệp vụ tài khoản hoặc viết lại bộ test này trong lần chuyển cấu trúc.

Kịch bản demo để nhóm ghi nhận kết quả trên môi trường của mình:

1. Đăng ký hai tài khoản bằng hai phiên trình duyệt, đăng nhập và tìm người dùng.
2. Gửi lời mời kết bạn, chấp nhận và tạo hội thoại trực tiếp.
3. Gửi tin nhắn hai chiều, kiểm tra đang nhập, đã đọc, sửa và thu hồi.
4. Tạo nhóm, quản lý thành viên và gửi ảnh/video/tài liệu.
5. Ngắt rồi nối mạng, kiểm tra đồng bộ và không nhân đôi tin nhắn.
6. Khởi động bằng Docker và kiểm tra dữ liệu còn sau docker compose down/up.

Bổ sung ảnh chụp thật vào statics/screenshots cùng môi trường, ngày chạy và kết quả.
Không coi danh sách kịch bản trên là bằng chứng kiểm thử đã đạt.

## Hướng phát triển thêm

- Bổ sung gọi điện thoại/video bằng WebRTC.
- Lưu tệp trên object storage và hỗ trợ triển khai nhiều server với adapter dùng chung.
- Bổ sung CI để tự động chạy kiểm thử và build.

## Ghi chú

- Giữ nguyên INSTRUCTION.md của repository mẫu.
- Không commit .env, token, mật khẩu, uploads, node_modules hoặc cache MongoDB.
- Tài liệu module: [client](source/client/README.md), [server](source/server/README.md).
- Chi tiết triển khai: [bạn bè](source/server/FRIENDS.md),
  [hiệu năng](source/server/PERFORMANCE.md), [bảo mật](source/server/SECURITY.md).

## Tài liệu tham khảo

- [Repository mẫu môn học](https://github.com/hungdn1701/jnp-project-starter)
- [Hướng dẫn của giảng viên](INSTRUCTION.md)
- [Socket.IO](https://socket.io/docs/v4/)
- [Express](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/docs/)
- [Vite](https://vite.dev/guide/)

cd C:\Users\Lenovo\BTLLapTrinhMang
$env:Path = "C:\Users\Lenovo\npm;$env:Path"
cd source/server
npm.cmd run dev

cd C:\Users\Lenovo\BTLLapTrinhMang
$env:Path = "C:\Users\Lenovo\npm;$env:Path"
cd source/client
npm.cmd run dev
