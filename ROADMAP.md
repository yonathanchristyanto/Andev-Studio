# Peta Rencana Pengembangan: Transformasi UDT Studio Menjadi Platform Analytical Development (Andev Studio)

> [!IMPORTANT]
> **Konteks Strategis (Non-Commercial / R&D Scope)**
> Karena sampel yang dianalisis adalah sampel pengembangan (**R&D / Formulasi / Trial / Stabilitas / Pra-BE**) dan **bukan untuk perilisan bets komersial (QC Release)**, pendekatan pengembangan platform ini berpegang pada prinsip **Fit-for-Purpose** dan **Phase-Appropriate Data Integrity**. Fokus utama adalah **kecepatan iterasi, fleksibilitas metode, nol kesalahan transkripsi (*zero transcription error*), dan kemudahan perbandingan antar-formula**, tanpa terbebani birokrasi dan biaya tinggi sistem LIMS QC komersial.

---

## 1. Visi Arsitektur Ekosistem

Mengubah aplikasi tunggal (*single-purpose*) seperti UDT Studio menjadi ekosistem modular (**Andev Studio**) di mana seluruh perhitungan rutin departemen Analytical Development berbagi satu mesin kalkulasi, satu standar parser instrumen, dan satu format pelaporan yang seragam.

```mermaid
flowchart LR
    F1["Fase 1: Fondasi & Quick Wins\n(UDT, Disolusi Rutin, Assay)"] --> F2["Fase 2: Keseragaman\n(Content & Blend Uniformity)"]
    F2 --> F3["Fase 3: Profil Kemurnian & Tren\n(Impurities & Stability)"]
    F3 --> F4["Fase 4: Validasi & Integrasi\n(VMA & Koneksi ELN/Stok)"]
```

---

## 2. Peta Rencana Modul Analitik (Product Roadmap)

Pengembangan dibagi menjadi **4 Fase** berdasarkan frekuensi penggunaan harian di lab Andev dan tingkat kerumitan rumus farmakope (FI VI / USP / ICH).

### Fase 1: Fondasi & *Quick Wins* (Bulan 1–3)
*Target: Mengamankan 60–70% beban perhitungan rutin harian analis.*

| Modul | Cakupan Perhitungan & Otomatisasi | Manfaat Utama bagi AD |
| :--- | :--- | :--- |
| **UDT / Profil Disolusi** *(Sudah Ada)* | Profil disolusi multi-pH, kalkulasi $f_2$, %RSD, grafik komparatif Uji vs Inovator. | Menjadi *baseline* standar antarmuka dan pelaporan. |
| **Disolusi Rutin** *(Single / Multi-Point)* | Evaluasi nilai $Q$, penentuan otomatis tahap penerimaan **$S_1, S_2, S_3$** (USP <711> / FI VI), koreksi volume sampling. | Mempercepat evaluasi *screening* formula cepat di tahap awal formulasi. |
| **Penetapan Kadar (Assay)** | Kalkulasi % kadar dari raw data UV-Vis maupun area HPLC, koreksi potensi WS, koreksi kadar air/anhidrat, bobot rata-rata sediaan, serta evaluasi otomatis **SST** (*System Suitability Test*: %RSD injeksi standar, *bracketing*, *recovery* standar kontrol). | Menghilangkan salah ketik faktor pengenceran dan luas area kromatogram. |

### Fase 2: Keseragaman Sediaan & Proses (Bulan 4–6)
*Target: Mendukung langsung kolaborasi tim Analitik dengan tim Formulasi saat scale-up & optimasi proses pencampuran.*

| Modul | Cakupan Perhitungan & Otomatisasi | Manfaat Utama bagi AD |
| :--- | :--- | :--- |
| **Content Uniformity (CU)** | Perhitungan otomatis *Acceptance Value* ($AV = \|M - \bar{X}\| + k \cdot s$), pemilihan otomatis konstanta $k$ ($2.4$ untuk $n=10$, $2.0$ untuk $n=30$) dan nilai acuan $M$ sesuai **USP <905> / FI VI**, serta status $L_1 \le 15.0$ / $L_2 \le 25.0$. | Menghindari kesalahan logika bersyarat pada rumus $M$ yang sering keliru di Excel manual. |
| **Blend Uniformity (BU)** | Pemetaan sampel berdasarkan lokasi *blender/mixer* (Atas, Tengah, Bawah, Kiri, Kanan, Dead-spot), kalkulasi Mean, %RSD, Min–Max per titik dan keseluruhan, serta **visualisasi peta panas (*heatmap*) homogenitas**. | Tim Formulasi dapat langsung melihat titik mana di mesin *mixing* yang belum homogen. |

### Fase 3: Cemaran & Studi Stabilitas (Bulan 7–9)
*Target: Menangani analisis kromatografi kompleks dan pemantauan jangka panjang.*

| Modul | Cakupan Perhitungan & Otomatisasi | Manfaat Utama bagi AD |
| :--- | :--- | :--- |
| **Cemaran / Impurities (Related Substances)** | Kalkulasi % cemaran *specified* (dengan **Relative Response Factor / RRF**), *unspecified impurities*, *total impurities*, pemfilteran otomatis terhadap *reporting threshold* (**ICH Q3B**), serta kalkulasi **Mass Balance** (Assay + Total Impurities) untuk uji *Forced Degradation*. | Mengurangi drastis waktu olah data peak HPLC yang berjumlah puluhan per sampel. |
| **Stability Tracker (Trial & Registrasi)** | Agregasi hasil Assay, Disolusi, dan Cemaran lintas interval waktu ($T_0, T_1, T_3, T_6, \dots$ bulan) pada kondisi penyimpanan ($40^\circ\text{C}/75\%\text{RH}$, $30^\circ\text{C}/75\%\text{RH}$), grafik tren degradasi, dan peringatan dini *Out-of-Trend* (OOT). | Memudahkan perbandingan stabilitas beberapa kandidat formula dalam satu layar. |

### Fase 4: Validasi Metode & Integrasi Ekosistem (Bulan 10–12)
*Target: Menyelesaikan dokumen pendukung registrasi dan memangkas input preparasi.*

| Modul | Cakupan Perhitungan & Otomatisasi | Manfaat Utama bagi AD |
| :--- | :--- | :--- |
| **Validasi / Verifikasi Metode (VMA)** | Template kalkulasi terpadu sesuai **ICH Q2(R2)**: Linearitas ($r, r^2$, *slope*, *%y-intercept*, plot residual), Akurasi (% *recovery* pada 3 level), Presisi (*repeatability* & *intermediate precision*), LOD/LOQ, serta ringkasan *robustness*. | Mempersingkat waktu penyusunan laporan VMA dari hitungan hari menjadi hitungan jam. |
| **Integrasi ELN & Master Database** | Tarik otomatis data `% Potensi WS`, `ED`, dan bobot timbang (misal dari modul `pharma-eln` atau Google Sheet kartu stok) ke seluruh modul perhitungan tanpa ketik ulang. | Menutup celah terakhir kesalahan manusia (*human error*) di tahap preparasi. |

---

## 3. Peta Rencana Teknis & Arsitektur Aplikasi (Technical Roadmap)

Saat ini, UDT Studio dibangun sebagai *single-file HTML* (monolitik). Pendekatan ini sangat cepat untuk prototipe awal, tetapi akan sulit dirawat (*maintainability bottleneck*) jika sudah mencakup 6–8 modul.

```mermaid
flowchart TD
    subgraph Instrumen ["1. Sumber Raw Data Instrumen"]
        I1["UV-Vis (Cary 60, UVProbe)"]
        I2["HPLC / UHPLC (Empower, OpenLAB, LabSolutions)"]
        I3["Timbangan (Sartorius CSV / USB)"]
    end

    subgraph Core ["2. Shared Core Engine (TypeScript / Modular JS)"]
        P["Universal Instrument Parser"]
        C["Verified Pharmacopoeia Math Engine\n(f2, AV, SST, RRF, Regresi)"]
        R["Report & Export Engine\n(PDF Print, Excel, Google Sheets)"]
    end

    subgraph Modules ["3. Modul Antarmuka (Plug-and-Play)"]
        M1["UDT & Disolusi"]
        M2["Assay"]
        M3["CU & BU"]
        M4["Impurities & Stability"]
        M5["VMA"]
    end

    subgraph Storage ["4. Penyimpanan Data R&D"]
        S1["Client-Side / Local JSON"]
        S2["Google Workspace / Intranet DB"]
    end

    Instrumen --> P
    P --> C
    C --> Modules
    Modules --> R
    R --> Storage
```

### Tahapan Evolusi Teknis

1. **Tahap T1 — Refactoring ke Arsitektur Modular (Bulan 1–2)**
   * **Memisahkan Engine & UI**: Memecah kode menjadi komponen terpisah (`parsers/`, `calculators/`, `exporters/`, `modules/`).
   * **Adopsi Build Tool Ringan (Vite + TypeScript)**: TypeScript sangat direkomendasikan untuk aplikasi kalkulasi ilmiah guna mencegah bug tipe data (misal perbedaan tanda koma/titik desimal, pembulatan angka signifikan farmakope, atau nilai `NaN`/`null`).
   * **Keamanan & Privasi Data R&D**: Tetap memproses seluruh perhitungan secara ***client-side*** (di browser komputer lab) agar data formulasi rahasia tidak perlu dikirim ke server pihak ketiga.

2. **Tahap T2 — Pengembangan *Universal Instrument Parser* (Bulan 2–5)**
   * Membuat *adapter* pembaca berkas ekspor standar (CSV, TXT, XML, atau PDF tabel) dari perangkat lunak instrumen yang ada di lab (seperti Agilent Cary WinUV, Agilent OpenLAB/ChemStation, Waters Empower, Shimadzu LabSolutions).
   * Menyediakan fitur **Auto-Detection Format**: analis cukup *drag-and-drop* file hasil instrumen, sistem otomatis mengenali asal alat, puncak (*peak*) standar vs sampel, waktu retensi (*RT*), dan luas area.

3. **Tahap T3 — Strategi Penyimpanan & Sinkronisasi Data (Bulan 5–8)**
   * Memilih salah satu dari dua jalur sesuai kebijakan IT perusahaan:
     * **Jalur A (Cloud Ringan — Google Workspace)**: Cocok jika lab sudah rutin menggunakan Google Sheets/Drive. Menggunakan Google Sheets sebagai *master database* (Kartu Stok WS, Master Report) dan Google Drive sebagai arsip JSON/PDF sesi.
     * **Jalur B (On-Premise / Intranet Lab)**: Menggunakan server lokal ringan (**FastAPI / Node.js + SQLite/PostgreSQL**) di jaringan LAN kantor jika kebijakan IT melarang data R&D keluar ke internet.

4. **Tahap T4 — *Fit-for-Purpose Software Verification* (Berkelanjutan)**
   * **Automated Unit Testing**: Setiap rumus farmakope (misal rumus $f_2$, $AV$ pada CU, RRF pada Impurities, regresi VMA) diuji secara otomatis menggunakan *golden dataset* (perhitungan manual terverifikasi Supervisor / contoh resmi USP/FI) setiap kali ada pembaruan kode.
   * **Version Tagging & Formula Lock**: Setiap cetakan laporan PDF otomatis mencantumkan nomor versi aplikasi (misal `AndevStudio v1.4.0`), *timestamp*, dan nama analis agar tetap tertelusur saat audit internal maupun penyiapan dokumen registrasi.

---

## 4. Peta Rencana Pengguna, Alur Kerja & Tata Kelola (User & Governance Roadmap)

Aplikasi yang canggih secara teknis sering gagal dipakai di lab jika tidak diiringi dengan perencanaan pengguna dan kebiasaan kerja (*workflow*).

### A. Pemetaan Peran Pengguna (*User Roles*)

| Peran | Kebutuhan Utama | Interaksi dengan Aplikasi |
| :--- | :--- | :--- |
| **Analis AD** *(Pengguna Utama)* | Cepat, minim ketik manual, langsung tahu jika ada SST gagal atau outlier. | Unggah raw data, pilih metode/WS, verifikasi pemetaan sampel, ekspor laporan PDF/Sheets. |
| **Supervisor / Reviewer AD** | Yakin angka benar tanpa harus hitung ulang di kalkulator/Excel satu per satu. | Melihat tampilan ringkas, memeriksa *traceability* raw data ke hasil akhir, mengecek flag *warning* (OOS/OOT/SST). |
| **Tim Formulasi** *(Penerima Hasil)* | Perbandingan visual antar-formula yang jelas dan langsung ke inti kesimpulan. | Menerima laporan PDF standar, grafik komparatif disolusi, atau *heatmap* Blend Uniformity. |
| **Admin Lab / System Champion** | Mudah memperbarui master metode, rumus baru, atau daftar WS. | Mengelola template parameter, *golden dataset* verifikasi, dan menampung masukan tim. |

### B. Strategi Adopsi & Perubahan Kebiasaan Kerja (*Change Management*)

1. **Standarisasi Penamaan Sampel di Instrumen (*Sequence Naming Convention*)**
   * Kunci otomatisasi 100% di lab adalah keseragaman nama sampel saat analis mengetik *sequence* di HPLC/UV-Vis (contoh: `STD_1`, `ASSAY_F1_1`, `CU_01`, `BU_TOP_1`, `IMP_SPL_1`).
   * *Aksi*: Buat poster panduan 1 halaman di dekat komputer HPLC & UV-Vis.
2. **Uji Coba Paralel (*Parallel Run*)**
   * Setiap modul baru (misal Assay atau CU) dijalankan paralel dengan Excel lama pada 3–5 analisis nyata selama 2 minggu.
   * Jika hasil identik 100% hingga desimal terakhir, modul dinyatakan **"Verified for AD Use"** dan Excel lama dipensiunkan untuk parameter tersebut.
3. **Pengembangan Bertahap Berbasis *Pain Point***
   * Jangan meluncurkan semua modul sekaligus. Rilis satu per satu agar analis tidak kewalahan belajar, dimulai dari parameter dengan volume pekerjaan tertinggi atau rumus paling rawan salah ketik.

### C. Tata Kelola Data R&D (*Lightweight Governance*)

* **Ketertelusuran Raw Data**: Raw data asli dari instrumen (CSV/PDF) disimpan pada folder terstruktur (`Tahun/Nama_Produk/Parameter/`) dan tidak pernah dimodifikasi (*read-only*).
* **Template Metode Terpusat**: Parameter tetap per produk (panjang gelombang, faktor pengenceran standar, RRF cemaran, spesifikasi) dapat disimpan sebagai berkas template JSON/preset agar analis tidak menginput ulang saat menguji formula lanjutan dari produk yang sama.
* **Backup Berkala**: Sinkronisasi otomatis harian/mingguan arsip proyek ke Google Drive departemen atau *Shared Network Drive* kantor.

---

## 5. Ringkasan Linimasa Implementasi (12 Bulan)

| Kuartal | Fokus Modul Analitik | Fokus Teknis | Fokus Pengguna & Tata Kelola |
| :--- | :--- | :--- | :--- |
| **Q1 (Bln 1–3)** | Stabilisasi UDT + Rilis **Disolusi Rutin** & **Assay** | Refactoring ke arsitektur modular + *Unit Testing* rumus inti | Standarisasi penamaan *sequence* UV-Vis & HPLC + *Parallel Run* Assay |
| **Q2 (Bln 4–6)** | Rilis **Content Uniformity (CU)** & **Blend Uniformity (BU)** | *Universal Parser* untuk output HPLC utama di lab | *Parallel Run* CU/BU + format laporan visual untuk tim Formulasi |
| **Q3 (Bln 7–9)** | Rilis **Impurities (RS)** & **Stability Tracker** | Integrasi penyimpanan terpusat (Google Sheets / Intranet DB) + *Preset* Metode | Pelatihan olah data *peak* cemaran & pemantauan tren stabilitas |
| **Q4 (Bln 10–12)** | Rilis **VMA** & **Integrasi ELN / Kartu Stok** | Koneksi penuh lintas modul + audit versi & dokumentasi verifikasi internal | Evaluasi penghematan jam kerja lab & standardisasi SOP internal AD |
