# GeoSurvivor — Web Game Sinh Tồn & Hệ Thống Phân Quyền RBAC (Firebase + Next.js)

Ứng dụng web game sinh tồn phong cách **Vampire Survivors** (HTML5 Canvas 2D, 60 FPS) kết hợp **Cửa hàng Vật phẩm / Gói nạp**, **Quản lý Đơn hàng**, và **Phân quyền 3 vai trò (Admin – User – Khách hàng)** sử dụng **Firebase Authentication & Cloud Firestore**, triển khai trên **Vercel**.

*(Bản Lab02 cũ dùng Supabase được lưu nguyên vẹn tại nhánh Git `lab02-supabase`.)*

---

## 1. Kiến trúc Phân quyền (RBAC) & Sitemap 19 Routes

| Nhóm quyền | Đường dẫn (Route) | Chức năng chính |
| :--- | :--- | :--- |
| **Công khai & Xác thực** | `/`, `/explore`, `/items/[id]`, `/login`, `/register`, `/403` | Trang chủ, Khám phá danh mục (tìm kiếm & lọc từ Firestore), Chi tiết vật phẩm, Đăng nhập (tự điều hướng theo role), Đăng ký (mặc định `customer`, mật khẩu mạnh), Trang từ chối quyền 403 |
| **Game GeoSurvivor** | `/play`, `/leaderboard`, `/shop` | Đấu trường sinh tồn 60 FPS, Bảng xếp hạng Top 50 (`game_runs`), Nâng cấp chỉ số bằng Vàng |
| **Khách hàng (`customer`, `user`, `admin`)** | `/checkout`, `/my-orders`, `/profile` | Đặt mua vật phẩm (`orders` trạng thái `pending`), Xem tiến độ & hủy đơn `pending`, Sửa hồ sơ cá nhân |
| **Nhân viên (`user`, `admin`)** | `/staff/dashboard`, `/staff/items`, `/staff/orders` | Bàn làm việc nghiệp vụ, Thêm/Sửa vật phẩm (**ẩn nút Xóa** với `user`), Xử lý trạng thái đơn (`pending → processing → completed`) |
| **Quản trị viên (chỉ `admin`)** | `/admin/dashboard`, `/admin/users`, `/admin/items`, `/admin/orders` | Thống kê dữ liệu thật, Đổi role (`customer ↔ user ↔ admin`) & Khóa/Mở tài khoản (`active ↔ locked`), Full CRUD vật phẩm (có Xóa & nút tạo 6 vật phẩm mẫu), Quản lý & xóa đơn lỗi |

---

## 2. Hướng dẫn thiết lập Firebase (Từng bước)

### Bước 1: Tạo dự án & Web App trên Firebase Console
1. Truy cập https://console.firebase.google.com → **Create a project**.
2. Ở **Project Overview**, bấm biểu tượng **Web (`</>`)** → đăng ký app và sao chép 6 giá trị trong `firebaseConfig`.

### Bước 2: Bật Authentication (Email/Password)
1. Vào **Build → Authentication → Get started**.
2. Thẻ **Sign-in method** → bật **Email/Password** → bấm **Save**.

### Bước 3: Khởi tạo Cloud Firestore & Dán Security Rules
1. Vào **Build → Firestore Database → Create database** → chọn region **`asia-southeast1` (Singapore)** → **Start in test mode** → **Create**.
2. Chuyển sang thẻ **Rules** trong Firestore Database → copy toàn bộ nội dung file `firestore.rules` ở thư mục gốc dự án dán vào và bấm **Publish**.

### Bước 4: Cấu hình biến môi trường cục bộ (`.env.local`)
Tạo file `.env.local` dựa theo `.env.local.example`:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ten-du-an.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ten-du-an
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ten-du-an.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef
```

### Bước 5: Tạo 3 tài khoản kiểm thử bắt buộc
1. Đăng ký bình thường qua trang `/register`:
   - `admin@demo.com` / `Admin@123456`
   - `staff@demo.com` / `Staff@123456`
   - `customer@demo.com` / `Customer@123456`
2. Vào **Firebase Console → Firestore Database → collection `users`**, tìm document của `admin@demo.com` và sửa trường `role` từ `"customer"` thành **`"admin"`**.
3. Đăng nhập lại bằng `admin@demo.com` → vào `/admin/users` chuyển quyền `staff@demo.com` thành **`user`**, sau đó vào `/admin/items` bấm **"Tạo 6 vật phẩm mẫu"** để nạp dữ liệu khởi tạo.

---

## 3. Deploy lên Vercel & Cấp phép Domain
1. Đẩy mã nguồn lên GitHub (file `.gitignore` đã chặn `.env.local`).
2. Vào **Vercel → Settings → Environment Variables**, thêm đủ 6 biến `NEXT_PUBLIC_FIREBASE_*` ở trên.
3. Vào thẻ **Deployments** → bấm `...` ở bản mới nhất → **Redeploy**.
4. Vào **Firebase Console → Authentication → Settings → Authorized domains** → bấm **Add domain** và thêm tên miền Vercel của bạn (VD: `geo-survivor-tau.vercel.app`) → **Save**.

---

## 4. Lệnh chạy & kiểm tra cục bộ
```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```
