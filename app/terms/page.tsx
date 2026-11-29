// app/terms/page.tsx
import type { Metadata } from 'next'
import LegalPage, { Contact } from '@/components/legal/LegalPage'

export const metadata: Metadata = { title: 'Syarat & Ketentuan', description: 'Syarat dan ketentuan penggunaan DevFolio.' }

export default function TermsPage() {
  return (
    <LegalPage title="Syarat & Ketentuan" updated="29 November 2026">
      <p>Dengan membuat akun atau menggunakan DevFolio (&quot;Layanan&quot;), kamu setuju dengan syarat berikut. Jika tidak setuju, mohon tidak menggunakan Layanan.</p>

      <h2>1. Akun</h2>
      <ul>
        <li>Kamu bertanggung jawab menjaga kerahasiaan password dan semua aktivitas di akunmu.</li>
        <li>Data pendaftaran harus benar. Satu orang boleh memiliki lebih dari satu akun selama tidak untuk menyalahgunakan paket gratis.</li>
        <li>Username yang menyesatkan, meniru orang atau merek lain, atau melanggar hukum dapat kami ubah atau tangguhkan.</li>
      </ul>

      <h2>2. Konten milikmu</h2>
      <ul>
        <li>Konten yang kamu unggah (teks, gambar, tautan, CV) tetap milikmu. Kamu memberi kami izin terbatas untuk menyimpan dan menampilkannya agar Layanan berfungsi, termasuk di halaman portfolio publikmu.</li>
        <li>Kamu menjamin berhak atas konten tersebut dan isinya benar. Teks yang dibuat dengan fitur AI adalah draf; kamu wajib memeriksa kebenarannya sebelum digunakan.</li>
      </ul>

      <h2>3. Larangan</h2>
      <ul>
        <li>Phishing, penipuan, malware, spam, atau tautan berbahaya.</li>
        <li>Konten yang melanggar hukum, hak kekayaan intelektual, privasi orang lain, atau mengandung ujaran kebencian.</li>
        <li>Mencoba membobol, membebani, atau melewati batasan teknis Layanan (termasuk batasan paket dan kuota AI).</li>
      </ul>
      <p>Pelanggaran dapat menyebabkan konten dihapus atau akun ditangguhkan tanpa pemberitahuan sebelumnya.</p>

      <h2>4. Paket berbayar</h2>
      <ul>
        <li>Fitur dan batasan setiap paket tercantum di halaman harga. Harga dapat berubah; perubahan tidak berlaku untuk periode yang sudah dibayar.</li>
        <li>Paket Pro berlaku untuk periode yang dibayar. Setelah berakhir, akun kembali ke paket Free tanpa menghapus data, namun penambahan konten dibatasi sesuai paket Free.</li>
        <li>Pengembalian dana ditangani kasus per kasus. Hubungi kami di <Contact />.</li>
      </ul>

      <h2>5. Ketersediaan Layanan</h2>
      <p>Kami berusaha menjaga Layanan tetap berjalan, namun Layanan disediakan &quot;sebagaimana adanya&quot; tanpa jaminan bebas gangguan. Simpan salinan data pentingmu; kamu dapat mengekspornya kapan saja dari halaman Settings.</p>

      <h2>6. Batasan tanggung jawab</h2>
      <p>Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung, termasuk hilangnya peluang kerja, akibat penggunaan Layanan atau konten yang dibuat dengan fitur AI.</p>

      <h2>7. Penghentian</h2>
      <p>Kamu dapat menghapus akun kapan saja dari halaman Settings. Kami dapat menghentikan akun yang melanggar syarat ini.</p>

      <h2>8. Hukum yang berlaku</h2>
      <p>Syarat ini diatur oleh hukum Republik Indonesia. Kami dapat memperbarui syarat ini dan akan mencantumkan tanggal pembaruan di halaman ini.</p>

      <h2>9. Kontak</h2>
      <p>Pertanyaan tentang syarat ini dapat dikirim ke <Contact />.</p>
    </LegalPage>
  )
}
