# Andev Studio

Platform kumpulan aplikasi HTML mandiri (*standalone*) untuk membantu perhitungan parameter analisis kimia di Departemen **Analytical Development (R&D / Non-Commercial)** sesuai standar Farmakope (FI VI / USP / ICH).

> **Catatan**: Proyek ini sepenuhnya terpisah dari proyek `UDT Studio`.

## Struktur Proyek (Portal + File Terpisah)

```text
andev-studio/
├── index.html          # Halaman Portal utama (menu pilih modul)
├── README.md           # Dokumentasi proyek
├── ROADMAP.md          # Peta rencana pengembangan 4 fase
├── assay.html          # [Fase 1] Penetapan Kadar (Assay) — HPLC / UV-Vis
├── dissolution.html    # [Fase 1] Disolusi Rutin (Q, S1/S2/S3)
├── cu-bu.html          # [Fase 2] Content Uniformity (USP <905>) & Blend Uniformity
└── impurity.html       # [Fase 3] Cemaran / Senyawa Sejenis (RRF, ICH Q3B)
```

## Prinsip Desain
1. **100% Client-Side & Standalone HTML**: Dapat dibuka langsung di browser tanpa instalasi server, menjaga kerahasiaan data formulasi R&D.
2. **Alur Kerja 5 Langkah Seragam**: Unggah Data -> Verifikasi -> Parameter -> Hasil & Evaluasi -> Ekspor PDF/Sheets.
3. **Terisolasi per Modul**: Pembaruan atau penambahan modul baru tidak mengganggu modul lain yang sudah terverifikasi.

## Penggunaan di Antigravity Remote Conversation
1. Hubungkan repositori GitHub `Andev-Studio` (atau folder Google Drive `Andev-Studio`) pada sesi **Remote Conversation** di Antigravity.
2. Mulai pengembangan modul pertama (misal `assay.html`) dengan melampirkan contoh berkas *raw data* instrumen (PDF/CSV) dan format laporan lab.
