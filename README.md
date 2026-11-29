# 🚀 devfolio - Portfolio Management Platform

**devfolio** adalah platform berbasis web yang memungkinkan pengguna untuk membuat, mengelola, dan membagikan portfolio profesional mereka secara instan. Dibangun dengan fokus pada kecepatan, estetika modern, dan kemudahan penggunaan.

---

## 🛠️ Tech Stack

Project ini menggunakan teknologi modern (Bleeding Edge) untuk performa dan skalabilitas:

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Bahasa**: [TypeScript](https://www.typescriptlang.org/)
- **Database & Auth**: [Supabase](https://supabase.com/) (PostgreSQL + GoTrue)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animations**: [Tailwind CSS Animate](https://github.com/jamiebuilds/tailwindcss-animate)
- **PDF**: [@react-pdf/renderer](https://react-pdf.org/) (CV, dirender di browser)
- **AI**: [OpenRouter](https://openrouter.ai/) (atau server OpenAI-compatible lain) lewat API route Next.js
- **Deployment**: Self-hosted (Node.js + PM2)

---

## 🏗️ Arsitektur Sistem

Aplikasi ini menggunakan arsitektur **Hybrid Rendering** yang mengoptimalkan *Server-Side Rendering* (SSR) dan *Client-Side Rendering* (CSR):

1.  **Server Components**: Digunakan untuk halaman publik dan dashboard utama guna mempercepat *Initial Page Load* dan optimasi SEO.
2.  **Client Components**: Digunakan untuk elemen interaktif seperti form input, toggle sidebar, dan autentikasi.
3.  **BaaS (Backend as a Service)**: Menggunakan Supabase untuk menangani seluruh logika backend (Auth, Database CRUD, dan Row Level Security) tanpa perlu server Node.js terpisah.
4.  **Middleware & Server Actions**: Mengatur alur autentikasi dan validasi data secara *secure* di sisi server.

---

## 📂 Struktur Folder

```text
portfolio-platform/
├── app/                    # Next.js App Router (Routing & Pages)
│   ├── auth/               # Folder untuk Autentikasi
│   │   ├── login/          # Halaman Login
│   │   ├── register/       # Halaman Pendaftaran
│   │   └── callback/       # OAuth Callback handler
│   ├── api/ai/             # AI: deskripsi dari GitHub & teks CV
│   ├── dashboard/          # Area Admin (Private)
│   │   ├── projects/       # Kelola Project
│   │   ├── experiences/    # Kelola Pengalaman Kerja
│   │   ├── skills/         # Kelola Tech Stack
│   │   ├── education/      # Kelola Pendidikan
│   │   ├── certifications/ # Kelola Sertifikasi
│   │   ├── cv/             # CV Builder (detail, varian, preview)
│   │   └── layout.tsx      # Sidebar & Shell Dashboard
│   ├── [username]/         # Dynamic Route Halaman Portfolio Publik
│   │   └── cv/             # CV publik + download PDF
│   ├── globals.css         # Custom CSS & Tailwind base
│   └── layout.tsx          # Root Layout (Fonts, Metadata)
├── components/             # Reusable UI Components
│   ├── dashboard/          # Komponen khusus Admin (Sidebar, Form, dll)
│   └── ui/                 # Komponen UI dasar (Buttons, Inputs, Cards)
├── lib/                    # Utilitas & Konfigurasi Library
│   ├── ai/                 # Pemanggilan AI (server only)
│   ├── cv/                 # Model CV, quality checks, PDF, helper AI
│   ├── supabase/           # Client & Server-side Supabase setup
│   └── types.ts            # TypeScript Definitions / Interfaces
├── public/                 # Static Assets (Images, Icons, Fonts)
├── supabase/               # Konfigurasi Database (Migrations, Seed)
├── .env.local.example      # Template Environment Variables
├── next.config.js          # Konfigurasi Next.js
└── tailwind.config.ts      # Konfigurasi Desain & Tema
```

---

## 🚀 Fitur Utama

### 1. Autentikasi Modern
- Login & Register via Email/Password.
- Integrasi **OAuth** (Google & Facebook).
- Proteksi route (Dashboard hanya untuk user yang login).

### 2. Dashboard Management
- **Profile Editor**: Ubah nama, bio, website, sosial media, koordinat Map, dan upload foto profil.
- **Project Manager**: Upload thumbnail, kategori (chip + filter), tech stack, featured, serta **generate deskripsi dengan AI dari README GitHub**.
- **Experience, Education & Certifications**: Riwayat kerja (dengan kategori), pendidikan (IPK, masih kuliah), dan sertifikat (credential URL).
- **Skill Tracker**: Level 0–100 dengan slider, icon, dan urutan tampil.
- **Toggle "In CV"**: Pilih item mana yang masuk ke CV langsung dari daftar.
- **Collapsible Sidebar**: Sidebar yang bisa dibuka-tutup untuk kenyamanan kerja (Desktop & Mobile).

- **Akun**: lupa/reset password lewat email, ganti password, export semua data (JSON), dan hapus akun permanen (Dashboard → Settings).
- **Legal**: halaman `/terms` dan `/privacy` (UU PDP). Isi `NEXT_PUBLIC_CONTACT_EMAIL` untuk alamat kontak.

### 3. CV Builder (ATS-friendly)
- CV satu kolom yang dibangun otomatis dari data portfolio, bisa diunduh sebagai PDF (teks bisa diseleksi).
- Detail khusus CV: headline, target role, ringkasan, bahasa yang dikuasai, judul section EN/ID, urutan pendidikan, sembunyikan nomor HP di CV publik.
- **AI menulis teks CV**: ringkasan dan bullet per project/experience, atau sekaligus semuanya (item yang diedit manual tidak pernah ditimpa, item yang tidak berubah dilewati).
- **Varian CV**: satu CV per jenis pekerjaan (`/username/cv?v=developer`) dengan pilihan project/experience sendiri.
- **Preview & quality checks**: jumlah halaman, kata klise, link sementara (ngrok/trycloudflare), tool yang tidak ada di data, bullet yang mirip, serta saran skill dari tech stack.

### 4. Public Portfolio
- URL unik untuk setiap pengguna: `devfolio.app/username`.
- Desain minimalis, elegan, dan responsif (Mobile Friendly).
- Integrasi Google Maps dinamis berdasarkan koordinat profil.
- Section Journey (pengalaman, pendidikan, sertifikasi) dan link ke CV publik `devfolio.app/username/cv`.

---

## ⚙️ Instalasi Lokal

1.  **Clone repository**:
    ```bash
    git clone https://github.com/username/portfolio-platform.git
    ```
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Setup Environment Variables**:
    Salin `.env.local.example` menjadi `.env.local` dan isi kredensial Supabase Anda. Isi `OPENROUTER_API_KEY` untuk mengaktifkan fitur AI (opsional).
4.  **Jalankan migration database** (Supabase Dashboard → SQL Editor), berurutan:
    `supabase/migrations/001_initial.sql`, `002_profiles_contact_and_map.sql`, `003_admin_features.sql`, `004_security_hardening.sql`, `005_plans_and_quotas.sql`, `006_account_deletion.sql`, `007_superadmin.sql`.
    Migration 003 membuat tabel education, certifications, CV, bucket storage `portfolio`, dan mengonversi level skill lama (1–5) ke 0–100.
5.  **Run development server**:
    ```bash
    npm run dev
    ```

---

## 💳 Paket (Free / Pro)

| | Free | Pro (Rp 29.000/bulan, Rp 249.000/tahun) |
|---|---|---|
| Project | 6 | Tanpa batas |
| Varian CV | 1 | 10 |
| AI per bulan | 5 | 100 |
| Storage gambar | 20 MB | 1 GB |
| Branding "Made with DevFolio" | Tampil | Tidak |

- Batasan dicek di **database** (migration 005: trigger, fungsi `consume_ai_credit`, policy storage), jadi tidak bisa dilewati lewat API.
- Data tidak dihapus saat turun paket; hanya penambahan baru yang dibatasi.
- Selama payment gateway belum terpasang, aktifkan Pro manual dari Supabase SQL Editor:
  ```sql
  select public.admin_set_plan('email@user.com', 'pro', 12); -- 12 bulan
  select public.admin_set_plan('email@user.com', 'free');    -- kembali ke Free
  ```
- Tombol "Upgrade to Pro" di halaman Billing mengarah ke `NEXT_PUBLIC_UPGRADE_URL` (misalnya link WhatsApp).
- Definisi tampilan paket ada di `lib/plans.ts`; samakan dengan tabel `plans` bila harga/batas diubah.

---

## 🛡️ Superadmin

- Halaman `/dashboard/admin` (menu **Superadmin** hanya muncul untuk admin; user lain mendapat 404).
- **Overview**: total user, user aktif, user Pro & konversi, Pro yang akan habis, akun ter-suspend, pemakaian AI, riwayat aksi admin.
- **Users**: cari (email/username/nama), filter paket & status, ubah paket (Free/Pro 1–24 bulan), suspend/unsuspend dengan alasan, reset kuota AI.
- **Suspend** menyembunyikan portfolio, CV, dan seluruh kontennya dari publik (juga lewat API) dan memblokir AI; pemilik tetap bisa login dan melihat alasannya.
- Semua aksi lewat fungsi database yang mengecek hak admin dan tercatat di audit log.
- Jadikan diri sendiri admin (sekali, di Supabase SQL Editor):
  ```sql
  select public.admin_grant('email-kamu@domain.com');
  select public.admin_revoke('email@domain.com'); -- mencabut
  ```

---

## 🔐 Keamanan

- **Akses data**: Row Level Security di semua tabel (baca publik, tulis hanya pemilik); file upload hanya ke folder `<user_id>/` di bucket `portfolio`.
- **Link buatan user** hanya dirender jika `http(s)` (`lib/safeUrl.ts`), dan database menolak skema `javascript:`/`data:` (migration 004).
- **Redirect** setelah login/OAuth hanya ke path internal (`safeRedirectPath`).
- **API AI**: wajib login, cek Origin, batas ukuran body, rate limit per user/IP (`AI_RATE_LIMIT_PER_HOUR`, in-memory untuk satu proses PM2).
- **Header**: CSP (frame-ancestors, object-src, base-uri, form-action), X-Frame-Options, nosniff, HSTS, Referrer-Policy, Permissions-Policy.
- **Session**: cookie Supabase `SameSite=Lax`, `Secure` otomatis di HTTPS.
- **Test**: `npm test` (helper keamanan). Jalankan `npm audit` secara berkala.

Pengaturan yang harus dilakukan di Supabase Dashboard (bukan di kode): rate limit & CAPTCHA Auth, panjang minimal password (≥ 8), dan Site URL/Redirect URLs ke domain sendiri.

---

## 📄 Lisensi
Project ini dibuat untuk keperluan portfolio pribadi. Silakan gunakan sebagai referensi belajar.

---
*Crafted with ❤️ by devfolio Team*
