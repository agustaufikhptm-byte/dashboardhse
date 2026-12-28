# Dashboard HSE Real Time (Streamlit)

Langkah upload ke GitHub dan deploy gratis di Streamlit Community Cloud:

1. Buat repository baru di [github.com](https://github.com/new) (misalnya `dashboard-hse-realtime`).
2. Upload dua file berikut ke root repository tersebut:
   - `app.py`
   - `requirements.txt`
3. Buka [share.streamlit.io](https://share.streamlit.io) dan masuk menggunakan akun GitHub Anda.
4. Klik **Create app** → pilih repository `dashboard-hse-realtime` → Branch `main` → Main file path: `app.py` → klik **Deploy**.

### Akun Login Awal
- `admin` / `hse2026`
- `inspector` / `k3wtp`
- `intake` / `k3intake`

### Menjalankan di Komputer Lokal
```bash
pip install -r requirements.txt
streamlit run app.py
```

> Catatan: Pada Streamlit Community Cloud gratis, file lokal (`data/*.json`) dapat ter-reset ketika aplikasi tertidur atau di-redeploy. Gunakan tombol **Download Laporan Excel (.xlsx)** secara berkala sebagai arsip permanen.
