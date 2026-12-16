# GeoSurvivor — Web Game Sinh Tồn Hình Học (Vampire Survivors Style)

Ứng dụng web game sinh tồn tự động tấn công (**Auto-Shooter / Bullet Heaven**) lấy cảm hứng từ *Vampire Survivors*, xây dựng với đồ họa **Hình học tối giản (Minimalist Geometric)** trên **HTML5 Canvas 2D**, hỗ trợ tài khoản người chơi, bảng xếp hạng toàn cầu và cửa hàng nâng cấp vĩnh viễn bằng Vàng.

---

## 1. Tính năng chính

- **Gameplay sinh tồn 60 FPS (`/play`):**
  - Điều khiển mượt bằng `WASD`, phím mũi tên hoặc kéo chuột/chạm màn hình.
  - **4 loại vũ khí tự động:** *Pulse Bolt*, *Orbit Blades*, *Shockwave Nova*, *Chain Spark* (nâng cấp tối đa cấp 5).
  - **4 loại quái vật theo đợt:** *Swarmer* (Tam giác đỏ), *Brute* (Hình vuông cam), *Dasher* (Hình thoi tím), và *Boss* (Lục giác phát sáng xuất hiện mỗi 60 giây).
  - **Hệ thống XP & Lên cấp:** Nhặt XP Gem để mở bảng chọn 1 trong 3 nâng cấp (hỗ trợ phím tắt `1`, `2`, `3`); nhặt Gold Coin tích lũy Vàng.
  - **Âm thanh tổng hợp Web Audio API:** Hiệu ứng âm thanh nhẹ không cần file ngoài, hỗ trợ tắt/bật tiếng (`M`).
  - **Chế độ Khách (Guest Mode):** Có thể vào chơi thử ngay cả khi chưa đăng nhập hoặc chưa cấu hình Supabase.
- **Đăng ký & Đăng nhập (`/auth`):** Xác thực Email/Mật khẩu qua **Supabase Auth**, tự động tạo hồ sơ người chơi (`profiles`).
- **Bảng xếp hạng toàn cầu (`/leaderboard`):** Sắp xếp theo **Điểm cao nhất** hoặc **Thời gian sinh tồn**, làm nổi bật Top 1–3 và tài khoản hiện tại.
- **Cửa hàng nâng cấp vĩnh viễn (`/shop`):** Dùng Vàng kiếm được trong trận để nâng cấp 5 chỉ số khởi đầu (*Vitality Core*, *Power Prism*, *Agility Vector*, *Magnet Field*, *Golden Ratio*). Đã thiết kế sẵn bảng `transactions` cho **Phase 2 (Nạp Vàng / Cổng thanh toán Sandbox)**.

---

## 2. Công nghệ sử dụng

- **Frontend / Full-stack:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS, Lucide Icons
- **Game Rendering & SFX:** HTML5 Canvas 2D, Web Audio API
- **Database & Auth:** Supabase (PostgreSQL, Auth, Row Level Security, PL/pgSQL RPC)
- **Deploy:** Vercel

---

## 3. Ánh xạ Kiến trúc MVC (Phục vụ Báo cáo Thực hành)

| Tầng MVC | Thư mục / File chính | Vai trò cụ thể |
| :--- | :--- | :--- |
| **Model** | `src/models/types.ts`, `src/models/gameEngineModel.ts`, `src/models/soundEngine.ts`, `src/models/supabaseClient.ts`, `src/models/supabaseServer.ts`, `src/models/repositories/*.ts`, `supabase/schema.sql` | Định nghĩa thực thể (`Profile`, `GameRun`, `ShopItem`, `UserUpgrade`, `Enemy`, `Player`), mô phỏng vật lý/sát thương trận đấu, và truy xuất CRUD / RPC với PostgreSQL |
| **View** | `src/app/page.tsx`, `src/app/play/page.tsx`, `src/app/auth/page.tsx`, `src/app/leaderboard/page.tsx`, `src/app/shop/page.tsx`, `src/components/*.tsx` | Hiển thị giao diện người dùng (React JSX + Tailwind CSS) và vẽ khung hình trò chơi trên `GameCanvas.tsx` dựa trên state/snapshot từ Model |
| **Controller** | `src/controllers/gameController.ts`, `src/controllers/authController.ts`, `src/controllers/shopController.ts`, `src/app/api/runs/route.ts`, `src/app/api/shop/purchase/route.ts` | Bắt sự kiện bàn phím/form/click, validate dữ liệu đầu vào, điều phối vòng lặp `requestAnimationFrame`, xác thực session và gọi RPC cập nhật Model |

### Ví dụ luồng hoạt động chuẩn (Data Flow)
1. **Người dùng thao tác trên View:** Bấm nút **Nâng cấp** tại `src/app/shop/page.tsx`.
2. **Controller tiếp nhận & xử lý:** `handlePurchaseUpgrade()` (`src/controllers/shopController.ts`) kiểm tra điều kiện vàng/cấp độ phía client rồi gửi `POST /api/shop/purchase` (`src/app/api/shop/purchase/route.ts`) để kiểm tra phiên đăng nhập và `itemId`.
3. **Cập nhật Model:** API Route gọi RPC `purchase_upgrade(p_item_id)` trong PostgreSQL (`supabase/schema.sql`) để khóa dòng `profiles`, trừ vàng và tăng cấp `user_upgrades` nguyên tử (atomic).
4. **View hiển thị lại kết quả mới:** Kết quả `{ newLevel, remainingGold }` trả về giúp `AuthProvider` & `ShopPage` cập nhật lại số dư vàng, thanh cấp độ và chỉ số meta ngay lập tức.

---

## 4. Hướng dẫn cài đặt & chạy cục bộ (Local)

### Bước 1: Yêu cầu môi trường
Đảm bảo máy đã cài **Node.js (LTS v20 trở lên)** và **Git**:
```powershell
node -v
npm -v
git --version
```
*(Nếu chưa cài, tải tại https://nodejs.org và https://git-scm.com hoặc chạy `winget install OpenJS.NodeJS.LTS` và `winget install Git.Git` trong PowerShell.)*

### Bước 2: Cài đặt thư viện
```powershell
cd "D:\DATA\HUTECH\TH LAP TRINH WEB\Lab02_NguyenHoangVu_24820200630"
npm install
```

### Bước 3: Thiết lập Supabase (Miễn phí)
1. Truy cập https://supabase.com → tạo một Project mới.
2. Vào **SQL Editor** → tạo query mới → dán toàn bộ nội dung file `supabase/schema.sql` và bấm **Run**.
3. **Tắt xác thực Email khi đăng ký (không cần OTP / link xác nhận):**
   - Vào **Authentication → Providers → Email** → tắt công tắc **Confirm email** (lưu ý: khác với *Email OTP*) rồi bấm **Save** ở cuối trang.
   - *(Khuyên dùng)* Vào **Authentication → Settings → Password** bật yêu cầu mật khẩu mạnh nếu muốn đồng bộ phía Supabase.
4. **Bật đăng nhập Google / GitHub (OAuth):**
   - Vào **Authentication → URL Configuration**:
     - **Site URL:** `http://localhost:3000` (hoặc domain Vercel sau khi deploy)
     - **Redirect URLs:** thêm `http://localhost:3000/auth/callback` và `https://<ten-du-an>.vercel.app/auth/callback`
   - Vào **Authentication → Providers → Google**: bật **Enable Sign in with Google**, dán **Client ID** và **Client Secret** lấy từ Google Cloud Console (Authorized redirect URI trên Google Cloud là `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Tương tự nếu muốn bật **GitHub** tại **Authentication → Providers → GitHub**.
5. Vào **Project Settings → API**, sao chép **Project URL** và **anon public key**.
6. Tạo file `.env.local` ở thư mục gốc dự án (dựa theo `.env.local.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```

### Bước 4: Chạy ứng dụng & kiểm tra build
```powershell
npm run dev
# Mở trình duyệt tại http://localhost:3000

# Kiểm tra TypeScript và Build production trước khi deploy:
npm run typecheck
npm run build
```

---

## 5. Hướng dẫn đẩy GitHub & Deploy lên Vercel

1. **Đẩy mã nguồn lên GitHub:**
   ```powershell
   git init
   git add .
   git commit -m "feat: GeoSurvivor minimalist survival web game with Next.js and Supabase"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. **Deploy lên Vercel:**
   - Truy cập https://vercel.com → **Add New Project** → chọn repository GitHub vừa đẩy.
   - Trong mục **Environment Variables**, thêm đúng 2 biến:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Bấm **Deploy** → nhận link công khai `https://<ten-du-an>.vercel.app` để kiểm thử và đưa vào báo cáo thực hành.
