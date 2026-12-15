# HanWord — Hệ thống học từ vựng tiếng Hàn (Supabase + Auth)

Ứng dụng học từ vựng tiếng Hàn cá nhân hóa sử dụng **React + TypeScript + Tailwind CSS + Supabase (Auth & PostgreSQL)**.

## Tính năng chính
- **Đăng ký / Đăng nhập / Đăng xuất** bảo mật với Supabase Auth (tự động lưu phiên, phân tách dữ liệu từng người dùng qua Row Level Security).
- **Dashboard tổng quan**: Theo dõi mục tiêu hằng ngày, chuỗi ngày học liên tiếp (Streak), số từ đến hạn ôn và tiến độ từng chủ đề.
- **Flashcards & SRS (SM-2)**: Lật thẻ 3D, phát âm tiếng Hàn chuẩn (`ko-KR`, hỗ trợ nghe chậm 0.6x), phím tắt (`Space`, `A`, `1–4`), tự động tính lịch ôn lại.
- **Quiz & Luyện gõ Hangul**: 3 chế độ luyện tập gồm *Trắc nghiệm nghĩa*, *Nghe & Chọn*, và *Gõ chữ Hangul*.
- **Kho từ vựng**: Tạo/xóa bộ từ vựng, thêm/sửa/xóa từ, tìm kiếm & lọc theo trạng thái học, nạp nhanh 40 từ mẫu TOPIK I.

## Hướng dẫn cài đặt & chạy dự án

### 1. Thiết lập Supabase
1. Tạo project mới tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor → New Query**, dán toàn bộ nội dung file [`supabase/schema.sql`](supabase/schema.sql) và nhấn **Run**.
3. *(Khuyên dùng khi test nhanh)*: Vào **Authentication → Providers → Email** và tắt **Confirm email** nếu muốn đăng ký xong vào học ngay.

### 2. Cấu hình biến môi trường
Tạo file `.env` ở thư mục gốc (dựa theo `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Cài đặt & khởi chạy
```bash
npm install
npm run dev
```
