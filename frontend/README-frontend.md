# Hướng Dẫn Chạy Frontend Livestardom

## Yêu Cầu

- Node.js 18+
- Backend chạy ở port 5000 (nhánh dev)

## Cài Đặt

1. cd frontend
2. npm install
3. Copy .env.example thành .env.local và điền NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SOCKET_URL

## Chạy Dev

npm run dev

- Mở http://localhost:3000

## Build

npm run build
npm run start

## Notes

- Dark mode: Toggle qua uiStore
- Realtime: Socket auto reconnect
- API: Sử dụng TanStack Query cho fetching

## Giải Thích Thư Mục

Dưới đây là giải thích ngắn gọn về cấu trúc thư mục trong src/:

- **app/**: Chứa các trang và layout của ứng dụng Next.js (App Router). Ví dụ: layout.tsx, page.tsx (trang chủ), (auth)/login/page.tsx, stream/[id]/page.tsx, dashboard/go-live/page.tsx.
- **components/**: Các component UI tái sử dụng, như Header.tsx, Sidebar.tsx, MobileNav.tsx, StreamCard.tsx, ChatBox.tsx, PlayerPlaceholder.tsx. Sử dụng shadcn/ui và Tailwind cho styling.
- **hooks/**: Các custom hook, như useSocket.ts cho quản lý socket.io với auto-reconnect và typing indicator.
- **lib/**: Các utility functions và config, như api.ts (Axios instance với JWT interceptor), socket.ts (socket.io config), queryClient.ts (TanStack Query client).
- **stores/**: Các Zustand stores cho global state, như authStore.ts (quản lý token), userStore.ts (dữ liệu user), uiStore.ts (UI state như dark mode).
- **types/**: Định nghĩa các TypeScript types/interface, như AuthState, UserState, Stream, Message để đảm bảo type safety.
- **constants/**: Các hằng số cố định, như API endpoints, socket events, categories.

Cấu trúc này giúp code sạch sẽ, dễ maintain và scale.

## Gợi Ý Tính Năng Tiếp Theo

Dựa trên nền tảng hiện tại, đây là một số tính năng nên triển khai tiếp theo để hoàn thiện dự án live stream:

- **Chat realtime chi tiết**: Thêm emoji support, moderation (ban user), lịch sử chat khi join muộn, và tích hợp với backend để lưu trữ tin nhắn.
- **Player HLS đầy đủ**: Triển khai HLS.js thực thụ với controls (play/pause, volume, fullscreen), xử lý lỗi stream, và fallback cho non-HLS browsers.
- **Follow system**: Thêm nút follow/unfollow cho streamer, danh sách followed streams ở sidebar, notifications realtime khi streamer go live.
- **User profile**: Trang profile với edit info, upload avatar, xem lịch sử streams.
- **Search và categories**: Tìm kiếm streams, filter theo category, trending section ở trang chủ.
- **Analytics cho creator**: Dashboard hiển thị viewer stats, revenue (nếu có donation), stream performance.

Nếu cần implement tính năng nào, cứ bảo anh nhé!
