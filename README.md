# CampusCare — Student Portal (Next.js + TypeScript + Supabase + CSS)

Portal aspirasi dan pengaduan mahasiswa berbasis **Next.js App Router**, **TypeScript**, **Supabase (PostgreSQL & Storage)**, dan **CSS** dengan identitas visual *Lunar Brand Palette* (`#060817`, `#16254F`, `#667D9D`, `#ACBBC6`, `#ECECEC`).

## Fitur Utama Modul Mahasiswa (Student User)
- **Beranda & Flowchart Decision (`Wanna complaint?`)**: Ringkasan statistik pengaduan, akses cepat pengajuan keluhan, laporan terbaru, dan infografis 4 langkah penanganan.
- **Buat Pengaduan (`Fill the complaint form` & `Upload the proof`)**: Pemilihan kategori, rincian kronologi, dan unggah foto/PDF bukti (*drag & drop* ke Supabase Storage atau preview lokal).
- **Riwayat & Filter Pengaduan (`Complaint History`)**: Filter status (*Pending*, *In Progress*, *Resolved*) dan pencarian berdasarkan `#ID` atau kata kunci.
- **Pelacakan Status & Feedback (`See the Complaint Status` & `Give feedback`)**: Timeline progres 3 tahap, simulasi uji alur status (`Pending` → `In Progress` → `Resolved`), lampiran bukti, serta formulir rating bintang 1–5 dan ulasan ketika laporan selesai.
- **Informasi Akun & Ganti Akun (`Profile & Switch Account`)**: Klik badge profil di navbar untuk melihat detail kemahasiswaan, mengedit profil/kata sandi, atau beralih instan antar akun demo mahasiswa.

## Cara Menjalankan

### 1. Instalasi Dependencies
```bash
npm install
```

### 2. Setup Database Supabase
1. Buat project baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor** di dashboard Supabase Anda.
3. Salin dan jalankan isi file `supabase/schema.sql`.
4. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

*(Catatan: Jika `.env.local` belum diisi, CampusCare tetap dapat dijalankan langsung menggunakan **Demo Mode** dengan data awal tersimpan di browser.)*

### 3. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000` di browser Anda.
