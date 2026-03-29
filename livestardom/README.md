# Streaming App Backend

Backend cho ứng dụng streaming sử dụng Node.js, Express.js và MongoDB.

## Cấu trúc Project

```
streaming-app-backend/
├── src/
│   ├── config/
│   │   └── database.js          # Cấu hình kết nối MongoDB
│   ├── controllers/
│   │   ├── authController.js    # Controller xử lý authentication
│   │   ├── userController.js    # Controller xử lý user
│   │   ├── channelController.js # Controller xử lý channel
│   │   ├── streamController.js  # Controller xử lý stream
│   │   └── followController.js  # Controller xử lý follow
│   ├── models/
│   │   ├── User.js             # Model User
│   │   ├── Channel.js          # Model Channel
│   │   ├── Stream.js           # Model Stream
│   │   └── Follow.js           # Model Follow
│   ├── routes/
│   │   ├── auth.js             # Routes authentication
│   │   ├── users.js            # Routes user
│   │   ├── channels.js         # Routes channel
│   │   ├── streams.js          # Routes stream
│   │   └── follows.js          # Routes follow
│   ├── middleware/             # Middleware (auth, validation, etc.)
│   └── server.js               # File server chính
├── .env.example                # File cấu hình môi trường mẫu
├── package.json                # Dependencies và scripts
└── README.md                   # Tài liệu project
```

## Phase 1 Features

- **Channel pages**: Trang kênh streamer với thông tin, lịch stream
- **Simple chat room**: Chat room cơ bản cho mỗi stream
- **User profiles**: Profile streamer và viewer
- **Stream discovery/browse page**: Trang khám phá các stream đang live
- **Basic video embed**: Nhúng video stream vào trang web
- **Follow system**: Follow streamer yêu thích

## Cài đặt

1. Copy file .env.example thành .env và cấu hình các biến môi trường
2. Cài đặt dependencies: `npm install`
3. Chạy server: `npm run dev`

## Công nghệ sử dụng

- **Backend**: Node.js, Express.js
- **Database**: MongoDB với Mongoose
- **Authentication**: JWT
- **Real-time**: Socket.io (cho chat)