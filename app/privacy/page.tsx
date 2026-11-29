// app/privacy/page.tsx
import type { Metadata } from 'next'
import LegalPage, { Contact } from '@/components/legal/LegalPage'

export const metadata: Metadata = { title: 'Kebijakan Privasi', description: 'Bagaimana DevFolio mengumpulkan dan menggunakan data pribadi.' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Kebijakan Privasi" updated="29 November 2026">
      <p>Kebijakan ini menjelaskan data pribadi apa yang dikumpulkan DevFolio, untuk apa digunakan, dan hak-hakmu sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).</p>

      <h2>1. Data yang kami kumpulkan</h2>
      <ul>
        <li><strong>Data akun:</strong> email, username, password (disimpan dalam bentuk hash oleh penyedia autentikasi kami), dan data dari Google/Facebook jika kamu masuk dengan akun tersebut (nama, foto profil, email).</li>
        <li><strong>Konten portfolio dan CV:</strong> nama, bio, foto, kontak, alamat/lokasi, pengalaman, pendidikan, sertifikat, proyek, dan keahlian yang kamu isi sendiri.</li>
        <li><strong>Data penggunaan:</strong> catatan pemakaian fitur AI (jenis dan waktu permintaan) untuk menghitung kuota, serta data teknis seperti alamat IP untuk keamanan dan pembatasan penyalahgunaan.</li>
        <li><strong>Data langganan:</strong> paket, masa berlaku, dan referensi transaksi. Data kartu atau rekening tidak disimpan oleh kami.</li>
      </ul>

      <h2>2. Data yang bersifat publik</h2>
      <p>Konten yang kamu isi untuk portfolio dan CV (termasuk email, nomor telepon, dan alamat jika kamu mengisinya) <strong>dapat dilihat siapa saja</strong> melalui halaman publikmu. Isi hanya informasi yang memang ingin kamu bagikan. Nomor telepon di CV dapat disembunyikan dari CV publik melalui pengaturan CV.</p>

      <h2>3. Tujuan penggunaan</h2>
      <ul>
        <li>Menyediakan Layanan: menampilkan portfolio, membuat CV, dan menjalankan fitur AI.</li>
        <li>Keamanan: mencegah penipuan, spam, dan penyalahgunaan.</li>
        <li>Mengelola paket dan pembayaran.</li>
        <li>Menghubungimu tentang akun atau perubahan penting Layanan.</li>
      </ul>

      <h2>4. Pihak ketiga</h2>
      <ul>
        <li><strong>Supabase</strong> sebagai penyimpanan database, autentikasi, dan file.</li>
        <li><strong>Penyedia model AI</strong>: saat kamu memakai fitur AI, isi proyek/pengalaman yang relevan dikirim ke penyedia model AI untuk diproses.</li>
        <li><strong>GitHub</strong>: saat kamu membuat deskripsi dari repositori, kami membaca README publik repositori tersebut.</li>
        <li><strong>Google Maps</strong>: jika kamu mengisi lokasi, peta disematkan di halaman publikmu.</li>
        <li><strong>Penyedia pembayaran</strong> (jika tersedia) untuk memproses transaksi.</li>
      </ul>
      <p>Kami tidak menjual data pribadimu.</p>

      <h2>5. Penyimpanan dan keamanan</h2>
      <p>Data disimpan selama akunmu aktif. Akses data dibatasi per akun dengan row-level security, koneksi dienkripsi (HTTPS), dan password tidak pernah disimpan dalam bentuk asli. Tidak ada sistem yang 100% aman; segera beri tahu kami jika menemukan masalah keamanan.</p>

      <h2>6. Hak-hakmu</h2>
      <ul>
        <li><strong>Akses dan salinan data:</strong> unduh semua datamu dari Dashboard → Settings → Export your data.</li>
        <li><strong>Perbaikan:</strong> ubah datamu kapan saja dari dashboard.</li>
        <li><strong>Penghapusan:</strong> hapus akun beserta seluruh datanya dari Dashboard → Settings → Delete account.</li>
        <li><strong>Penarikan persetujuan dan keberatan:</strong> hubungi kami di <Contact />.</li>
      </ul>

      <h2>7. Cookie</h2>
      <p>Kami hanya memakai cookie yang diperlukan agar kamu tetap masuk (cookie sesi). Kami tidak memakai cookie iklan.</p>

      <h2>8. Anak-anak</h2>
      <p>Layanan ditujukan untuk pengguna berusia 17 tahun ke atas, atau yang lebih muda dengan persetujuan orang tua/wali.</p>

      <h2>9. Perubahan dan kontak</h2>
      <p>Kami dapat memperbarui kebijakan ini dan akan mencantumkan tanggal pembaruan di halaman ini. Pertanyaan atau permintaan terkait data pribadi dapat dikirim ke <Contact />.</p>
    </LegalPage>
  )
}
