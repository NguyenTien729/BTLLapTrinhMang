# PTITChat Frontend

## Kết bạn và tin nhắn Người lạ

- Nút **Kết bạn** nằm trong hồ sơ người dùng và phần đầu hội thoại trực tiếp.
- Vào **Danh bạ** để xem bạn bè, lời mời nhận được và lời mời đã gửi. Có thể đồng ý,
  từ chối, hủy lời mời hoặc hủy kết bạn.
- Hội thoại mới giữa hai người chưa kết bạn chỉ xuất hiện trong **Người lạ** ở
  phía người nhận; phía chủ động gửi vẫn thấy trong **Tất cả**. Người lạ có số tin
  chưa đọc riêng và bị loại khỏi bộ lọc Tất cả/Chưa đọc.
- Mở hoặc đọc tin không chấp nhận hội thoại. Trả lời bằng văn bản, ảnh, video hoặc
  tệp sẽ chuyển hội thoại sang Tất cả, nhưng không tự kết bạn. Đồng ý kết bạn cũng
  chuyển hội thoại sang Tất cả. Hủy kết bạn không chuyển hội thoại đã chấp nhận lại
  thành Người lạ. Chat nhóm giữ nguyên.
- Các hội thoại cũ được coi là đã chấp nhận, không cần chạy migration sửa dữ liệu.
- Thông báo có nút **Mở cuộc trò chuyện** và chọn đúng bộ lọc. Các tab đang mở cập
  nhật qua Socket.IO; reconnect tải lại quan hệ bạn bè và trạng thái hội thoại.

## Cấu trúc mã nguồn

```text
src/
├── components/
│   ├── chat/       # ChatWindow, ChatHeader, MessageList, MessageBubble,
│   │               # MessageInput, TypingIndicator, AttachmentPreview,
│   │               # MessageText, các tệp đính kèm và DetailsPanel
│   ├── sidebar/    # Sidebar, ConversationItem, NavigationRail
│   └── common/     # Avatar, IconButton, Brand, Modal, PrivateImage,
│                   # AuthForm và AppModals
├── hooks/
│   ├── useChat.js      # Phối hợp state hội thoại và các hook chuyên trách
│   ├── useSession.js   # Phiên đăng nhập
│   ├── useSocket.js    # Kết nối, sự kiện realtime và reconnect
│   ├── useMessages.js  # Cursor lịch sử và đồng bộ thay đổi
│   ├── usePresence.js  # Trạng thái online và cập nhật người dùng
│   └── useOutbox.js    # Hàng đợi gửi tin, xác nhận và gửi lại
├── services/       # API, Socket.IO, chuyển đổi dữ liệu và nhận diện link
├── pages/          # Login, Register
├── utils/          # Định dạng dữ liệu và đọc localStorage
└── App.jsx         # State màn hình, hành động và ghép các khối giao diện
```

`ChatWindow` nhận các phần header, danh sách tin và ô nhập qua props dạng React
element, để không phải truyền toàn bộ state qua nhiều tầng. Các component giao
diện nhận dữ liệu và callback; các hook phụ trách kết nối và đồng bộ dữ liệu.
`useChat` giữ nguyên API cho phần ứng dụng và bộ test hiện có.

Chưa có tính năng gọi điện/WebRTC nên chưa tạo `components/call/` và
`useWebRTC.js`. Thêm các module đó khi triển khai tính năng gọi điện.

Gửi ảnh hoặc video: bấm nút biểu tượng ảnh, chọn ảnh hoặc MP4, WebM, OGV, MOV
(tối đa 25 MB), rồi bấm gửi. Video tự tải và hiển thị trình phát ngay trong
tin nhắn; bấm Play để phát hoặc dùng nút tải xuống. Khả năng phát phụ thuộc codec trình duyệt hỗ
trợ; ứng dụng không chuyển mã video. Ảnh và video đều được tải qua xác thực.

React + Vite + Tailwind CSS. Giao diện dùng API và Socket.IO của backend MongoDB cổng 5000.

Từ thư mục gốc, cài và khởi động backend theo `../README.md`, sau đó:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở `http://localhost:5173`, đăng ký bằng email rồi tìm bạn bè để tạo hội thoại/nhóm. Vite chuyển tiếp `/api`, `/uploads`, `/socket.io` tới backend. Không có tài khoản mẫu mặc định trong MongoDB.

```powershell
npm.cmd test
npm.cmd run build
```

Test giao diện cần dependencies của cả backend và frontend; chạy React với Express, Socket.IO và MongoDB tạm. Xem README ở thư mục gốc để cấu hình môi trường, chạy Docker Compose và mô tả API.

$env:Path = "C:\Users\Lenovo\npm;$env:Path"
node -v
npm.cmd -v
