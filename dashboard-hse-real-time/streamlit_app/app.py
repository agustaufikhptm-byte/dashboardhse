"""
Dashboard HSE Real Time (Versi Python Streamlit)
-------------------------------------------------
Siap diunggah ke GitHub dan di-deploy gratis di Streamlit Community Cloud (share.streamlit.io).
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import io
import json
import math
import os
import secrets
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import openpyxl
from openpyxl.drawing.image import Image as XLImage
from openpyxl.drawing.spreadsheet_drawing import AnchorMarker, OneCellAnchor
from openpyxl.drawing.xdr import XDRPositiveSize2D
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import pandas as pd
from PIL import Image
import plotly.graph_objects as go
import requests
import streamlit as st

# ---------------------------------------------------------------------------
# Konfigurasi Halaman & Gaya Tampilan
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="Dashboard HSE Real Time",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)
REPORTS_FILE = DATA_DIR / "hse_reports.json"
ACCOUNTS_FILE = DATA_DIR / "hse_accounts.json"
PERSONNEL_FILE = DATA_DIR / "hse_personnel.json"

KATEGORI_OPTIONS = [
    "Unsafe Condition (IPA)",
    "Unsafe Action (IPA)",
    "Unsafe Condition (Proyek)",
    "Unsafe Action (Proyek)",
    "Housekeeping (HK)",
    "Others (OTH)",
]

LOKASI_OPTIONS = ["WTP", "Intake"]
STATUS_OPTIONS = ["Open", "Close"]
PIC_OPTIONS = ["HSE", "MTC", "Produksi", "Laboratorium", "Logistik", "HOSS"]

DEFAULT_PERSONNEL = [
    "Agus Taufik",
    "Budi Santoso",
    "Siti Rahma",
    "Dedi Kurniawan",
    "Rina Wijaya",
    "Hendra Saputra",
]

DESKRIPSI_TEMPLATES = [
    "Rembesan air pada sambungan flange pipa sehingga lantai licin.",
    "Kabel ekstensi / selang tidak tergulung rapi dan menghalangi jalur inspeksi.",
    "Pekerja tidak menggunakan APD lengkap (helm / sepatu safety) saat bekerja.",
    "Pagar pengaman / handrail tangga korosi dan perlu penguatan.",
    "Tumpahan bahan kimia ringan di area dosing tanpa tanda peringatan.",
    "Peralatan kerja diletakkan sembarangan setelah aktivitas pemeliharaan.",
    "Penerangan lampu area panel pompa redup / padam.",
    "Label identifikasi jalur pipa atau wadah bahan kimia mulai pudar.",
]

KETERANGAN_TEMPLATES = [
    "Menunggu jadwal perbaikan tim terkait.",
    "Area telah diberi rambu peringatan sementara.",
    "Sudah diperbaiki dan diverifikasi bersama supervisor.",
    "Dalam proses pengadaan material pengganti.",
    "Telah dilakukan briefing K3 kepada pekerja terkait.",
    "Perlu pemantauan lanjutan pada inspeksi shift berikutnya.",
]

HSE_GLOSSARY = [
    {
        "Kode": "UC",
        "Kepanjangan": "Unsafe Condition",
        "Pengertian": "Kondisi tidak aman pada lingkungan, fasilitas, atau peralatan kerja.",
    },
    {
        "Kode": "UA",
        "Kepanjangan": "Unsafe Action",
        "Pengertian": "Tindakan atau perilaku pekerja yang tidak aman.",
    },
    {
        "Kode": "HK",
        "Kepanjangan": "Housekeeping",
        "Pengertian": "Kondisi kebersihan, kerapian, dan keteraturan area kerja.",
    },
    {
        "Kode": "OTH",
        "Kepanjangan": "Others (Other Findings)",
        "Pengertian": "Temuan lainnya yang tidak termasuk kategori UC, UA, atau HK.",
    },
]

PIC_DESCRIPTIONS = {
    "HSE": "Health, Safety, and Environment — pengawasan keselamatan kerja dan lingkungan.",
    "MTC": "Maintenance — pemeliharaan mekanikal, elektrikal, perpipaan, dan fasilitas.",
    "Produksi": "Operasional pengolahan air bersih, dosing, filtrasi, dan pompa distribusi.",
    "Laboratorium": "Pengujian kualitas air, pengelolaan reagen, dan alat ukur laboratorium.",
    "Logistik": "Penyimpanan material, bahan kimia, suku cadang, dan arus barang gudang.",
    "HOSS": (
        "Human Operation Service Support — fungsi pendukung dalam departemen SDM atau HR "
        "yang memastikan operasional harian terkait karyawan berjalan lancar, efisien, "
        "dan sesuai kebijakan perusahaan."
    ),
}

DEFAULT_ACCOUNTS = [
    {
        "username": "admin",
        "password": "hse2026",
        "full_name": "Agus Taufik",
        "role": "Koordinator HSE / HOSS",
    },
    {
        "username": "inspector",
        "password": "k3wtp",
        "full_name": "Budi Santoso",
        "role": "Inspektor K3 WTP",
    },
    {
        "username": "intake",
        "password": "k3intake",
        "full_name": "Siti Rahma",
        "role": "Petugas K3 Intake",
    },
]

INITIAL_REPORTS = [
    {
        "id": "hse-seed-001",
        "uploaded_at": "2026-12-20T08:15:00",
        "nama_user": "Agus Taufik",
        "tanggal": "2026-12-20",
        "deskripsi": "Rembesan air pada sambungan flange valve biru di jalur inspeksi WTP.",
        "kategori": "Unsafe Condition (IPA)",
        "lokasi": "WTP",
        "lokasi_deskripsi": "Jalur inspeksi valve biru dekat bak clarifier",
        "foto_before_b64": None,
        "foto_after_b64": None,
        "status": "Close",
        "pic": "MTC",
        "tanggal_rencana": "2026-12-21",
        "due_date": "2026-12-22",
        "keterangan": "Gasket flange sudah diganti, area dikeringkan dan diberi marka kuning.",
    },
    {
        "id": "hse-seed-002",
        "uploaded_at": "2026-12-22T09:40:00",
        "nama_user": "Siti Rahma",
        "tanggal": "2026-12-22",
        "deskripsi": "Selang air dan peralatan kerja belum tergulung rapi dekat pondasi pompa No. 3.",
        "kategori": "Housekeeping (HK)",
        "lokasi": "Intake",
        "lokasi_deskripsi": "Rumah pompa No. 3",
        "foto_before_b64": None,
        "foto_after_b64": None,
        "status": "Open",
        "pic": "Produksi",
        "tanggal_rencana": "2026-12-28",
        "due_date": "2026-12-30",
        "keterangan": "Menunggu penataan ulang selang ke rak penyimpanan.",
    },
    {
        "id": "hse-seed-003",
        "uploaded_at": "2026-12-24T13:20:00",
        "nama_user": "Budi Santoso",
        "tanggal": "2026-12-24",
        "deskripsi": "Kontraktor proyek mengecat pagar clarifier tanpa safety line pembatas area.",
        "kategori": "Unsafe Action (Proyek)",
        "lokasi": "WTP",
        "lokasi_deskripsi": "Pagar atas unit clarifier",
        "foto_before_b64": None,
        "foto_after_b64": None,
        "status": "Open",
        "pic": "HSE",
        "tanggal_rencana": "2026-12-27",
        "due_date": "2026-12-29",
        "keterangan": "Teguran lisan telah diberikan saat inspeksi lapangan.",
    },
]

# ---------------------------------------------------------------------------
# Logo K3 SVG Resmi (Roda Gigi 11 Gerigi + Palang Hijau)
# ---------------------------------------------------------------------------
def build_k3_logo_svg(size: int = 44) -> str:
    teeth = 11
    cx, cy = 50.0, 50.0
    outer_r, root_r, inner_r = 45.0, 37.0, 29.0
    parts = []
    for i in range(teeth):
        base = (i * 2 * math.pi) / teeth - math.pi / 2
        step = (2 * math.pi) / teeth
        pts = [
            (root_r, base - step * 0.28),
            (outer_r, base - step * 0.16),
            (outer_r, base + step * 0.16),
            (root_r, base + step * 0.28),
        ]
        for idx, (r, a) in enumerate(pts):
            x = cx + r * math.cos(a)
            y = cy + r * math.sin(a)
            cmd = "M" if (i == 0 and idx == 0) else "L"
            parts.append(f"{cmd} {x:.2f} {y:.2f}")
    parts.append("Z")
    path_d = " ".join(parts)
    return (
        f'<svg width="{size}" height="{size}" viewBox="0 0 100 100" '
        f'xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logo K3">'
        f'<circle cx="50" cy="50" r="49" fill="#FFFFFF"/>'
        f'<path d="{path_d}" fill="#0E8A4F"/>'
        f'<circle cx="50" cy="50" r="{inner_r}" fill="#FFFFFF"/>'
        f'<rect x="40" y="27" width="20" height="46" rx="2" fill="#0E8A4F"/>'
        f'<rect x="27" y="40" width="46" height="20" rx="2" fill="#0E8A4F"/>'
        f"</svg>"
    )


def render_brand_header(subtitle: str = "", size: int = 44, dark_text: bool = True) -> None:
    color = "#14231D" if dark_text else "#FFFFFF"
    sub_color = "#55665E" if dark_text else "rgba(255,255,255,0.75)"
    sub_html = (
        f'<div style="font-size:12px;color:{sub_color};margin-top:2px;">{subtitle}</div>'
        if subtitle
        else ""
    )
    st.markdown(
        f"""
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
            <div style="flex-shrink:0;line-height:0;">{build_k3_logo_svg(size)}</div>
            <div>
                <div style="font-size:{22 if size >= 40 else 16}px;font-weight:700;color:{color};line-height:1.2;">
                    Dashboard HSE Real Time
                </div>
                {sub_html}
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# Keamanan Password & Utilitas Penyimpanan (Supabase + Fallback JSON Lokal)
# ---------------------------------------------------------------------------
def hash_password(plain: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.scrypt(
        plain.encode("utf-8"),
        salt=bytes.fromhex(salt),
        n=16384,
        r=8,
        p=1,
    )
    return f"scrypt${salt}${dk.hex()}"


def verify_password(plain: str, account: dict[str, Any]) -> bool:
    stored_hash = account.get("password_hash")
    if isinstance(stored_hash, str) and stored_hash.startswith("scrypt$"):
        parts = stored_hash.split("$")
        if len(parts) != 3:
            return False
        _, salt_hex, expected_hex = parts
        try:
            dk = hashlib.scrypt(
                plain.encode("utf-8"),
                salt=bytes.fromhex(salt_hex),
                n=16384,
                r=8,
                p=1,
            )
            return hmac.compare_digest(dk.hex(), expected_hex)
        except ValueError:
            return False
    # Kompatibilitas untuk data JSON lokal lama sebelum migrasi ke Supabase
    legacy = account.get("password")
    if isinstance(legacy, str):
        return hmac.compare_digest(plain, legacy)
    return False


def sanitize_account(account: dict[str, Any]) -> dict[str, Any]:
    return {
        "username": account["username"],
        "full_name": account["full_name"],
        "role": account["role"],
    }


def _normalize_supabase_url(raw_url: str) -> str:
    cleaned = raw_url.strip().rstrip("/")
    for suffix in ("/rest/v1", "/rest"):
        if cleaned.endswith(suffix):
            cleaned = cleaned[: -len(suffix)].rstrip("/")
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("https", "http") or not parsed.netloc:
        return ""
    if parsed.scheme == "http" and parsed.hostname not in ("localhost", "127.0.0.1"):
        return ""
    return f"{parsed.scheme}://{parsed.netloc}"


def get_supabase_config() -> tuple[str, str] | None:
    raw_url = ""
    raw_key = ""
    try:
        raw_url = str(st.secrets.get("SUPABASE_URL", "")).strip()
        raw_key = str(st.secrets.get("SUPABASE_KEY", "")).strip()
    except Exception:
        pass
    if not raw_url:
        raw_url = os.environ.get("SUPABASE_URL", "").strip()
    if not raw_key:
        raw_key = os.environ.get("SUPABASE_KEY", "").strip()
    base_url = _normalize_supabase_url(raw_url)
    if not base_url or not raw_key:
        return None
    return base_url, raw_key


def _sb_headers(key: str, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {
        "apikey": key,
        "Content-Type": "application/json",
    }
    # Legacy JWT keys (anon/service_role) memakai Authorization Bearer;
    # sb_secret_/sb_publishable_ dikirim lewat header apikey saja.
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    if extra:
        headers.update(extra)
    return headers


def _sb_request(
    method: str,
    table: str,
    params: dict[str, str] | None = None,
    payload: Any = None,
    prefer: str | None = None,
) -> Any:
    cfg = get_supabase_config()
    if not cfg:
        return None
    base_url, key = cfg
    url = f"{base_url}/rest/v1/{table}"
    extra = {"Prefer": prefer} if prefer else None
    resp = requests.request(
        method=method,
        url=url,
        headers=_sb_headers(key, extra),
        params=params,
        json=payload,
        timeout=15,
    )
    resp.raise_for_status()
    if resp.text.strip():
        return resp.json()
    return None


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        path.write_text(json.dumps(default, ensure_ascii=False, indent=2), encoding="utf-8")
        return json.loads(json.dumps(default))
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return json.loads(json.dumps(default))


def save_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _default_accounts_hashed() -> list[dict[str, Any]]:
    return [
        {
            "username": a["username"],
            "password_hash": hash_password(a["password"]),
            "full_name": a["full_name"],
            "role": a["role"],
        }
        for a in DEFAULT_ACCOUNTS
    ]


def load_reports_data() -> list[dict[str, Any]]:
    if get_supabase_config():
        rows = _sb_request(
            "GET",
            "hse_reports",
            params={"select": "*", "order": "uploaded_at.asc"},
        )
        if not rows:
            _sb_request(
                "POST",
                "hse_reports",
                payload=INITIAL_REPORTS,
                prefer="resolution=ignore-duplicates",
            )
            return json.loads(json.dumps(INITIAL_REPORTS))
        return rows
    return load_json(REPORTS_FILE, INITIAL_REPORTS)


def upsert_report_data(report: dict[str, Any]) -> None:
    if get_supabase_config():
        _sb_request(
            "POST",
            "hse_reports",
            params={"on_conflict": "id"},
            payload=report,
            prefer="resolution=merge-duplicates",
        )
    else:
        existing = st.session_state.reports
        idx = next((i for i, r in enumerate(existing) if r["id"] == report["id"]), None)
        if idx is None:
            existing.append(report)
        else:
            existing[idx] = report
        save_json(REPORTS_FILE, existing)


def delete_report_data(report_id: str) -> None:
    if get_supabase_config():
        _sb_request("DELETE", "hse_reports", params={"id": f"eq.{report_id}"})
    else:
        st.session_state.reports = [r for r in st.session_state.reports if r["id"] != report_id]
        save_json(REPORTS_FILE, st.session_state.reports)


def load_accounts_data() -> list[dict[str, Any]]:
    if get_supabase_config():
        rows = _sb_request("GET", "hse_accounts", params={"select": "*"})
        if not rows:
            seeded = _default_accounts_hashed()
            _sb_request(
                "POST",
                "hse_accounts",
                params={"on_conflict": "username"},
                payload=seeded,
                prefer="resolution=ignore-duplicates",
            )
            return seeded
        return rows
    return load_json(ACCOUNTS_FILE, _default_accounts_hashed())


def save_account_data(account: dict[str, Any]) -> None:
    if get_supabase_config():
        _sb_request(
            "POST",
            "hse_accounts",
            payload=account,
        )
    else:
        st.session_state.accounts.append(account)
        save_json(ACCOUNTS_FILE, st.session_state.accounts)


def load_personnel_data() -> list[str]:
    if get_supabase_config():
        rows = _sb_request("GET", "hse_personnel", params={"select": "name"})
        if not rows:
            _sb_request(
                "POST",
                "hse_personnel",
                payload=[{"name": n} for n in DEFAULT_PERSONNEL],
                prefer="resolution=ignore-duplicates",
            )
            return list(DEFAULT_PERSONNEL)
        return [r["name"] for r in rows if r.get("name")]
    return load_json(PERSONNEL_FILE, DEFAULT_PERSONNEL)


def add_personnel_data(name: str) -> None:
    cleaned = name.strip()
    if not cleaned:
        return
    if get_supabase_config():
        _sb_request(
            "POST",
            "hse_personnel",
            payload={"name": cleaned},
            prefer="resolution=ignore-duplicates",
        )
    else:
        if cleaned not in st.session_state.personnel:
            st.session_state.personnel.insert(0, cleaned)
            save_json(PERSONNEL_FILE, st.session_state.personnel)


def sort_reports(reports: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(
        reports,
        key=lambda r: r.get("uploaded_at") or r.get("tanggal") or "",
    )


def format_tgl(tgl: str | None) -> str:
    if not tgl:
        return "-"
    try:
        dt = datetime.strptime(tgl[:10], "%Y-%m-%d")
        bulan = [
            "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
            "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
        ]
        return f"{dt.day:02d} {bulan[dt.month - 1]} {dt.year}"
    except Exception:
        return str(tgl)


def image_bytes_to_b64(raw_bytes: bytes | None, max_width: int = 900) -> str | None:
    if not raw_bytes:
        return None
    try:
        img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        if img.width > max_width:
            ratio = max_width / img.width
            img = img.resize((max_width, int(img.height * ratio)), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=76)
        return base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception:
        return None


def b64_to_bytes(b64_str: str | None) -> bytes | None:
    if not b64_str:
        return None
    try:
        return base64.b64decode(b64_str)
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Ekspor Laporan ke Excel (.xlsx) dengan Foto Center & % Pemenuhan
# ---------------------------------------------------------------------------
EMU_PER_PX = 9525
PHOTO_COL_WIDTH = 24
PHOTO_ROW_HEIGHT_PT = 99
PHOTO_CELL_WIDTH_PX = round(PHOTO_COL_WIDTH * 7 + 5)
PHOTO_CELL_HEIGHT_PX = round(PHOTO_ROW_HEIGHT_PT * (96 / 72))
MAX_PHOTO_W_PX = 152
MAX_PHOTO_H_PX = 114


def attach_centered_photo(ws, col_idx_0: int, row_idx_0: int, raw_bytes: bytes) -> bool:
    try:
        img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        scale = min(MAX_PHOTO_W_PX / max(1, img.width), MAX_PHOTO_H_PX / max(1, img.height))
        draw_w = max(1, round(img.width * scale))
        draw_h = max(1, round(img.height * scale))

        buf = io.BytesIO()
        img.resize((draw_w * 2, draw_h * 2), Image.Resampling.LANCZOS).save(
            buf, format="JPEG", quality=82
        )
        buf.seek(0)

        xl_img = XLImage(buf)
        xl_img.width = draw_w
        xl_img.height = draw_h

        offset_x_px = max(0, round((PHOTO_CELL_WIDTH_PX - draw_w) / 2))
        offset_y_px = max(0, round((PHOTO_CELL_HEIGHT_PX - draw_h) / 2))

        marker = AnchorMarker(
            col=col_idx_0,
            colOff=offset_x_px * EMU_PER_PX,
            row=row_idx_0,
            rowOff=offset_y_px * EMU_PER_PX,
        )
        size = XDRPositiveSize2D(cx=draw_w * EMU_PER_PX, cy=draw_h * EMU_PER_PX)
        xl_img.anchor = OneCellAnchor(_from=marker, ext=size)
        ws.add_image(xl_img)
        return True
    except Exception:
        return False


def build_excel_bytes(reports: list[dict[str, Any]]) -> bytes:
    ordered = sort_reports(reports)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Laporan Temuan HSE"
    ws.freeze_panes = "A6"

    col_widths = {
        1: 6,
        2: 20,
        3: 15,
        4: 38,
        5: PHOTO_COL_WIDTH,
        6: PHOTO_COL_WIDTH,
        7: 26,
        8: 22,
        9: 12,
        10: 16,
        11: 16,
        12: 15,
        13: 32,
    }
    for c_idx, width in col_widths.items():
        ws.column_dimensions[get_column_letter(c_idx)].width = width

    thin_dark = Side(border_style="thin", color="0A4329")
    thin_light = Side(border_style="thin", color="D5DDD9")
    header_border = Border(top=thin_dark, left=thin_dark, right=thin_dark, bottom=thin_dark)
    data_border = Border(top=thin_light, left=thin_light, right=thin_light, bottom=thin_light)

    # Judul
    ws.merge_cells("A1:M1")
    title = ws["A1"]
    title.value = "LAPORAN TEMUAN — DASHBOARD HSE REAL TIME (K3)"
    title.font = Font(name="Calibri", size=15, bold=True, color="FFFFFF")
    title.fill = PatternFill("solid", fgColor="0E5A38")
    title.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[1].height = 34

    # Subtitle ringkasan
    total_count = len(ordered)
    open_count = sum(1 for r in ordered if r.get("status") == "Open")
    close_count = sum(1 for r in ordered if r.get("status") == "Close")
    pemenuhan = (close_count / total_count) if total_count > 0 else 0.0
    export_time = datetime.now().strftime("%d %b %Y %H:%M")

    ws.merge_cells("A2:M2")
    sub = ws["A2"]
    sub.value = (
        f"Diunduh: {export_time}  |  Total Temuan: {total_count}  |  Open: {open_count}  |  "
        f"Close: {close_count}  |  % Pemenuhan: {pemenuhan * 100:.1f}%  |  Urut: Tanggal Upload"
    )
    sub.font = Font(name="Calibri", size=10, italic=True, color="142720")
    sub.fill = PatternFill("solid", fgColor="E7F4EE")
    sub.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[2].height = 22
    ws.row_dimensions[3].height = 8

    # Header gabungan
    for rng in [
        "A4:A5", "B4:B5", "C4:C5", "D4:D5", "E4:F4",
        "G4:G5", "H4:H5", "I4:I5", "J4:J5", "K4:K5", "L4:L5", "M4:M5",
    ]:
        ws.merge_cells(rng)

    headers = {
        "A4": "No",
        "B4": "Nama User",
        "C4": "Tanggal",
        "D4": "Deskripsi",
        "E4": "Foto (Before dan After)",
        "E5": "Before",
        "F5": "After",
        "G4": "Kategori",
        "H4": "Lokasi",
        "I4": "Status",
        "J4": "PIC",
        "K4": "Tanggal Rencana",
        "L4": "Due Date",
        "M4": "Keterangan",
    }
    for ref, label in headers.items():
        ws[ref].value = label

    for r in (4, 5):
        ws.row_dimensions[r].height = 22 if r == 4 else 20
        for c in range(1, 14):
            cell = ws.cell(row=r, column=c)
            cell.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
            fill_hex = "146F47" if (r == 5 and c in (5, 6)) else "0E5A38"
            cell.fill = PatternFill("solid", fgColor=fill_hex)
            cell.alignment = Alignment(vertical="center", horizontal="center", wrap_text=True)
            cell.border = header_border

    # Baris data
    for idx, item in enumerate(ordered):
        row_num = 6 + idx
        before_bytes = b64_to_bytes(item.get("foto_before_b64"))
        after_bytes = b64_to_bytes(item.get("foto_after_b64"))
        has_photo = bool(before_bytes or after_bytes)
        ws.row_dimensions[row_num].height = PHOTO_ROW_HEIGHT_PT if has_photo else 34

        lokasi_txt = item.get("lokasi", "-")
        lok_desc = (item.get("lokasi_deskripsi") or "").strip()
        if lok_desc:
            lokasi_txt = f"{lokasi_txt}\n({lok_desc})"

        row_values = [
            idx + 1,
            item.get("nama_user", "-"),
            format_tgl(item.get("tanggal")),
            item.get("deskripsi", "-"),
            "" if before_bytes else "Tidak ada foto",
            "" if after_bytes else "Tidak ada foto",
            item.get("kategori", "-"),
            lokasi_txt,
            item.get("status", "Open"),
            item.get("pic", "-"),
            format_tgl(item.get("tanggal_rencana")),
            format_tgl(item.get("due_date")),
            item.get("keterangan") or "-",
        ]
        stripe_hex = "F7FAF8" if idx % 2 == 1 else "FFFFFF"

        for c_idx, val in enumerate(row_values, start=1):
            cell = ws.cell(row=row_num, column=c_idx, value=val)
            cell.font = Font(name="Calibri", size=10, color="14231D")
            cell.fill = PatternFill("solid", fgColor=stripe_hex)
            cell.border = data_border
            horiz = "center" if c_idx in (1, 3, 5, 6, 8, 9, 10, 11, 12) else "left"
            cell.alignment = Alignment(vertical="center", horizontal=horiz, wrap_text=True)

        if not before_bytes:
            ws.cell(row=row_num, column=5).font = Font(name="Calibri", size=9, italic=True, color="7A8B83")
        if not after_bytes:
            ws.cell(row=row_num, column=6).font = Font(name="Calibri", size=9, italic=True, color="7A8B83")

        status_cell = ws.cell(row=row_num, column=9)
        if item.get("status") == "Close":
            status_cell.font = Font(name="Calibri", size=10, bold=True, color="166534")
            status_cell.fill = PatternFill("solid", fgColor="DCFCE7")
        else:
            status_cell.font = Font(name="Calibri", size=10, bold=True, color="854D0E")
            status_cell.fill = PatternFill("solid", fgColor="FEF9C3")

        if before_bytes:
            attach_centered_photo(ws, 4, row_num - 1, before_bytes)
        if after_bytes:
            attach_centered_photo(ws, 5, row_num - 1, after_bytes)

    # Ringkasan % Pemenuhan dengan rumus Excel aktif
    data_start = 6
    data_end = 5 + total_count
    sum_row = data_end + 2
    ws.row_dimensions[data_end + 1].height = 12

    ws.merge_cells(f"H{sum_row}:J{sum_row}")
    s_title = ws[f"H{sum_row}"]
    s_title.value = "RINGKASAN PEMENUHAN HSE"
    s_title.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    s_title.fill = PatternFill("solid", fgColor="0E5A38")
    s_title.alignment = Alignment(vertical="center", horizontal="center")
    for c in (8, 9, 10):
        ws.cell(row=sum_row, column=c).border = header_border
    ws.row_dimensions[sum_row].height = 22

    summary_items = [
        ("Total Temuan", f"=COUNTA(A{data_start}:A{data_end})" if total_count else 0, "#,##0", "FFFFFF", "14231D"),
        ("Status Open", f'=COUNTIF(I{data_start}:I{data_end},"Open")' if total_count else 0, "#,##0", "FEF9C3", "854D0E"),
        ("Status Close", f'=COUNTIF(I{data_start}:I{data_end},"Close")' if total_count else 0, "#,##0", "DCFCE7", "166534"),
        (
            "% Pemenuhan",
            f"=IF(J{sum_row + 1}=0,0,J{sum_row + 3}/J{sum_row + 1})" if total_count else 0,
            "0.0%",
            "E7F4EE",
            "0E5A38",
        ),
    ]

    for offset, (lbl, formula, num_fmt, bg, fg) in enumerate(summary_items, start=1):
        rr = sum_row + offset
        ws.merge_cells(f"H{rr}:I{rr}")
        lc = ws[f"H{rr}"]
        lc.value = lbl
        lc.font = Font(name="Calibri", size=10, bold=(lbl == "% Pemenuhan"), color=fg)
        lc.fill = PatternFill("solid", fgColor=bg)
        lc.alignment = Alignment(vertical="center", horizontal="left", indent=1)
        lc.border = data_border
        ws.cell(row=rr, column=9).border = data_border

        vc = ws[f"J{rr}"]
        vc.value = formula
        vc.number_format = num_fmt
        vc.font = Font(name="Calibri", size=10, bold=True, color=fg)
        vc.fill = PatternFill("solid", fgColor=bg)
        vc.alignment = Alignment(vertical="center", horizontal="center")
        vc.border = data_border
        ws.row_dimensions[rr].height = 22

    ws.auto_filter.ref = "A5:M5"

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()


# ---------------------------------------------------------------------------
# Inisialisasi Session State
# ---------------------------------------------------------------------------
def init_state() -> None:
    if "current_user" not in st.session_state:
        st.session_state.current_user = None
    try:
        if get_supabase_config():
            st.session_state.accounts = load_accounts_data()
            st.session_state.personnel = load_personnel_data()
            st.session_state.reports = load_reports_data()
        else:
            if "accounts" not in st.session_state:
                st.session_state.accounts = load_accounts_data()
            if "personnel" not in st.session_state:
                st.session_state.personnel = load_personnel_data()
            if "reports" not in st.session_state:
                st.session_state.reports = load_reports_data()
    except Exception as exc:
        st.error(f"Gagal terhubung ke database Supabase: {exc}")
        if "accounts" not in st.session_state:
            st.session_state.accounts = load_json(ACCOUNTS_FILE, _default_accounts_hashed())
        if "personnel" not in st.session_state:
            st.session_state.personnel = load_json(PERSONNEL_FILE, DEFAULT_PERSONNEL)
        if "reports" not in st.session_state:
            st.session_state.reports = load_json(REPORTS_FILE, INITIAL_REPORTS)


# ---------------------------------------------------------------------------
# CSS Ringan untuk Sidebar Hijau Tua & Tampilan Bersih
# ---------------------------------------------------------------------------
def inject_styles() -> None:
    st.markdown(
        """
        <style>
        .stApp { background-color: #FFFFFF; }
        section[data-testid="stSidebar"] { background-color: #0E1C17; }
        section[data-testid="stSidebar"] * { color: #F1F5F3; }
        section[data-testid="stSidebar"] .stRadio label {
            padding: 6px 8px;
            border-radius: 6px;
        }
        div[data-testid="stMetric"] {
            background: #FFFFFF;
            border: 1px solid #DFE5E1;
            border-radius: 10px;
            padding: 14px 16px;
        }
        button[kind="primary"],
        button[kind="primaryFormSubmit"],
        button[data-testid="stBaseButton-primary"],
        button[data-testid="stBaseButton-primaryFormSubmit"],
        button[data-testid="baseButton-primary"],
        button[data-testid="baseButton-primaryFormSubmit"] {
            background-color: #2563EB !important;
            border-color: #2563EB !important;
            color: #FFFFFF !important;
        }
        button[kind="primary"]:hover,
        button[kind="primaryFormSubmit"]:hover,
        button[data-testid="stBaseButton-primary"]:hover,
        button[data-testid="stBaseButton-primaryFormSubmit"]:hover,
        button[data-testid="baseButton-primary"]:hover,
        button[data-testid="baseButton-primaryFormSubmit"]:hover {
            background-color: #1D4ED8 !important;
            border-color: #1D4ED8 !important;
            color: #FFFFFF !important;
        }
        button[kind="primary"] p,
        button[kind="primaryFormSubmit"] p,
        button[data-testid="stBaseButton-primary"] p,
        button[data-testid="stBaseButton-primaryFormSubmit"] p {
            color: #FFFFFF !important;
        }
        input[aria-label="Username"],
        input[placeholder="Masukkan username"],
        input[aria-label="Nama Lengkap"],
        input[placeholder="Contoh: Hendra Saputra"],
        input[aria-label="Username Baru"] {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%2331333F' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 12px center !important;
            background-size: 18px 18px !important;
            padding-right: 40px !important;
        }
        section[data-testid="stSidebar"] .stRadio label p {
            color: #FFFFFF !important;
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
            margin: 0 !important;
        }
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(1) p::before,
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(2) p::before,
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(3) p::before,
        section[data-testid="stSidebar"] button p::before {
            content: "";
            display: inline-block;
            width: 17px;
            height: 17px;
            flex-shrink: 0;
            background-repeat: no-repeat;
            background-size: contain;
            background-position: center;
        }
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(1) p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/%3E%3Cpolyline points='9 22 9 12 15 12 15 22'/%3E%3C/svg%3E");
        }
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(2) p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E%3Cpolyline points='14 2 14 8 20 8'/%3E%3Cline x1='16' y1='13' x2='8' y2='13'/%3E%3Cline x1='16' y1='17' x2='8' y2='17'/%3E%3Cpolyline points='10 9 9 9 8 9'/%3E%3C/svg%3E");
        }
        section[data-testid="stSidebar"] div[role="radiogroup"] label:nth-of-type(3) p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z'/%3E%3Cpath d='M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z'/%3E%3C/svg%3E");
        }
        section[data-testid="stSidebar"] button {
            background-color: #000000 !important;
            border: 1px solid #3F3F46 !important;
            color: #FFFFFF !important;
        }
        section[data-testid="stSidebar"] button:hover {
            background-color: #262626 !important;
            border-color: #FFFFFF !important;
            color: #FFFFFF !important;
        }
        section[data-testid="stSidebar"] button p {
            color: #FFFFFF !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
            margin: 0 !important;
        }
        section[data-testid="stSidebar"] button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/%3E%3Cpolyline points='16 17 21 12 16 7'/%3E%3Cline x1='21' y1='12' x2='9' y2='12'/%3E%3C/svg%3E");
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# Halaman Login
# ---------------------------------------------------------------------------
def render_login() -> None:
    left, center, right = st.columns([1, 1.4, 1])
    with center:
        with st.container(border=True):
            render_brand_header("Sistem Pelaporan & Pemantauan K3 (WTP & Intake)", size=48)
            tab_login, tab_reg = st.tabs(["Masuk Akun", "Daftar Akun Baru"])

            with tab_login:
                with st.form("login_form"):
                    username = st.text_input("Username", placeholder="Masukkan username")
                    password = st.text_input("Password", type="password", placeholder="Masukkan password")
                    submitted = st.form_submit_button("Masuk", type="primary", use_container_width=True)
                    if submitted:
                        u = username.strip().lower()
                        p = password.strip()
                        found = next(
                            (
                                a
                                for a in st.session_state.accounts
                                if a["username"].lower() == u and verify_password(p, a)
                            ),
                            None,
                        )
                        if found:
                            st.session_state.current_user = sanitize_account(found)
                            if found["full_name"] not in st.session_state.personnel:
                                add_personnel_data(found["full_name"])
                                st.session_state.personnel.insert(0, found["full_name"])
                            st.rerun()
                        else:
                            st.error("Username atau password tidak sesuai.")

                st.caption("Akun contoh: `admin` / `hse2026` · `inspector` / `k3wtp` · `intake` / `k3intake`")

            with tab_reg:
                with st.form("register_form"):
                    full_name = st.text_input("Nama Lengkap", placeholder="Contoh: Hendra Saputra")
                    role = st.selectbox(
                        "Jabatan / Unit",
                        ["Inspektor K3", "PIC HSE", "PIC MTC", "PIC Produksi", "PIC Laboratorium", "PIC Logistik", "PIC HOSS"],
                    )
                    new_user = st.text_input("Username Baru")
                    new_pass = st.text_input("Password Baru", type="password")
                    reg_btn = st.form_submit_button("Daftar & Masuk", type="primary", use_container_width=True)
                    if reg_btn:
                        u = new_user.strip().lower()
                        if not full_name.strip() or not u or len(new_pass.strip()) < 4:
                            st.error("Lengkapi nama lengkap, username, dan password minimal 4 karakter.")
                        elif any(a["username"].lower() == u for a in st.session_state.accounts):
                            st.error("Username sudah terdaftar.")
                        else:
                            acc = {
                                "username": u,
                                "password_hash": hash_password(new_pass.strip()),
                                "full_name": full_name.strip(),
                                "role": role,
                            }
                            save_account_data(acc)
                            if acc not in st.session_state.accounts:
                                st.session_state.accounts.append(acc)
                            if acc["full_name"] not in st.session_state.personnel:
                                add_personnel_data(acc["full_name"])
                                st.session_state.personnel.insert(0, acc["full_name"])
                            st.session_state.current_user = sanitize_account(acc)
                            st.rerun()


# ---------------------------------------------------------------------------
# Halaman Home
# ---------------------------------------------------------------------------
def render_home() -> None:
    hdr_col, btn_col = st.columns([4, 1])
    with hdr_col:
        render_brand_header("Home — Data Temuan HSE Real Time", size=40)
    with btn_col:
        if st.button("Muat Ulang Data", use_container_width=True):
            st.rerun()
    reports = sort_reports(st.session_state.reports)

    total = len(reports)
    open_c = sum(1 for r in reports if r.get("status") == "Open")
    close_c = sum(1 for r in reports if r.get("status") == "Close")
    wtp_c = sum(1 for r in reports if r.get("lokasi") == "WTP")
    intake_c = sum(1 for r in reports if r.get("lokasi") == "Intake")
    pct = (close_c / total * 100) if total else 0.0

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total Temuan", total)
    c2.metric("Status Open", open_c)
    c3.metric("Status Close", close_c, f"{pct:.1f}% Pemenuhan")
    c4.metric("WTP / Intake", f"{wtp_c} / {intake_c}")

    # Grafik Status Open (Kuning Muda #FDE047) & Status Close (Hijau Muda #86EFAC)
    col_g1, col_g2 = st.columns(2)
    with col_g1:
        st.subheader("Temuan per Kategori")
        kat_labels = ["UC (IPA)", "UA (IPA)", "UC (Proyek)", "UA (Proyek)", "HK", "OTH"]
        open_vals = [sum(1 for r in reports if r["kategori"] == k and r["status"] == "Open") for k in KATEGORI_OPTIONS]
        close_vals = [sum(1 for r in reports if r["kategori"] == k and r["status"] == "Close") for k in KATEGORI_OPTIONS]
        fig_kat = go.Figure(
            data=[
                go.Bar(name="Open", x=kat_labels, y=open_vals, marker_color="#FDE047"),
                go.Bar(name="Close", x=kat_labels, y=close_vals, marker_color="#86EFAC"),
            ]
        )
        fig_kat.update_layout(barmode="stack", height=290, margin=dict(l=10, r=10, t=20, b=20), yaxis=dict(dtick=1))
        st.plotly_chart(fig_kat, use_container_width=True)

    with col_g2:
        st.subheader("Distribusi Temuan per PIC")
        pic_open = [sum(1 for r in reports if r["pic"] == p and r["status"] == "Open") for p in PIC_OPTIONS]
        pic_close = [sum(1 for r in reports if r["pic"] == p and r["status"] == "Close") for p in PIC_OPTIONS]
        fig_pic = go.Figure(
            data=[
                go.Bar(name="Open", x=PIC_OPTIONS, y=pic_open, marker_color="#FDE047"),
                go.Bar(name="Close", x=PIC_OPTIONS, y=pic_close, marker_color="#86EFAC"),
            ]
        )
        fig_pic.update_layout(barmode="stack", height=290, margin=dict(l=10, r=10, t=20, b=20), yaxis=dict(dtick=1))
        st.plotly_chart(fig_pic, use_container_width=True)

    # Filter & Unduh Excel
    st.subheader("Daftar Data Laporan yang Sudah Diupload")
    f1, f2, f3, f4 = st.columns([1.4, 1, 1, 1])
    search_q = f1.text_input("Cari temuan", placeholder="Nama user, deskripsi, lokasi...")
    f_status = f2.selectbox("Filter Status", ["Semua"] + STATUS_OPTIONS)
    f_lokasi = f3.selectbox("Filter Lokasi", ["Semua"] + LOKASI_OPTIONS)
    f_pic = f4.selectbox("Filter PIC", ["Semua"] + PIC_OPTIONS)

    filtered = []
    for idx, r in enumerate(reports, start=1):
        if f_status != "Semua" and r.get("status") != f_status:
            continue
        if f_lokasi != "Semua" and r.get("lokasi") != f_lokasi:
            continue
        if f_pic != "Semua" and r.get("pic") != f_pic:
            continue
        if search_q:
            hay = " ".join(
                str(r.get(k, ""))
                for k in ("nama_user", "deskripsi", "kategori", "lokasi", "lokasi_deskripsi", "pic", "keterangan")
            ).lower()
            if search_q.lower() not in hay:
                continue
        filtered.append((idx, r))

    if reports:
        excel_bytes = build_excel_bytes(reports)
        st.download_button(
            label=f"Download Laporan Excel (.xlsx) — {len(reports)} data",
            data=excel_bytes,
            file_name=f"Laporan_HSE_RealTime_{date.today().isoformat()}.xlsx",
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    if not filtered:
        st.info("Belum ada data yang sesuai dengan filter.")
        return

    table_rows = []
    for no, r in filtered:
        lok = r.get("lokasi", "-")
        if r.get("lokasi_deskripsi"):
            lok = f"{lok} ({r['lokasi_deskripsi']})"
        table_rows.append(
            {
                "No": no,
                "Nama User": r.get("nama_user"),
                "Tanggal": format_tgl(r.get("tanggal")),
                "Deskripsi": r.get("deskripsi"),
                "Foto Before": "Ada" if r.get("foto_before_b64") else "-",
                "Foto After": "Ada" if r.get("foto_after_b64") else "-",
                "Kategori": r.get("kategori"),
                "Lokasi": lok,
                "Status": r.get("status"),
                "PIC": r.get("pic"),
                "Tanggal Rencana": format_tgl(r.get("tanggal_rencana")),
                "Due Date": format_tgl(r.get("due_date")),
                "Keterangan": r.get("keterangan") or "-",
            }
        )
    st.dataframe(pd.DataFrame(table_rows), use_container_width=True, hide_index=True)

    # Kelola / Edit Laporan Terpilih
    with st.expander("Lihat Foto / Ubah Status / Hapus Laporan"):
        options = {f"#{no} — {r['nama_user']} ({r['kategori']})": r for no, r in filtered}
        selected_label = st.selectbox("Pilih laporan", list(options.keys()))
        sel = options[selected_label]

        p_col1, p_col2 = st.columns(2)
        with p_col1:
            st.caption("Foto Before")
            if sel.get("foto_before_b64"):
                st.image(b64_to_bytes(sel["foto_before_b64"]), use_container_width=True)
            else:
                st.write("Belum ada foto Before.")
        with p_col2:
            st.caption("Foto After")
            if sel.get("foto_after_b64"):
                st.image(b64_to_bytes(sel["foto_after_b64"]), use_container_width=True)
            else:
                st.write("Belum ada foto After.")

        up_status = st.selectbox("Ubah Status", STATUS_OPTIONS, index=STATUS_OPTIONS.index(sel["status"]))
        up_pic = st.selectbox("Ubah PIC", PIC_OPTIONS, index=PIC_OPTIONS.index(sel["pic"]) if sel["pic"] in PIC_OPTIONS else 0)
        up_rencana = st.date_input(
            "Tanggal Rencana",
            value=datetime.strptime(sel["tanggal_rencana"], "%Y-%m-%d").date()
            if sel.get("tanggal_rencana")
            else None,
            key=f"edit_renc_{sel['id']}",
        )
        up_due = st.date_input(
            "Due Date",
            value=datetime.strptime(sel["due_date"], "%Y-%m-%d").date()
            if sel.get("due_date")
            else None,
            key=f"edit_due_{sel['id']}",
        )
        up_ket = st.text_input("Keterangan", value=sel.get("keterangan", ""), key=f"edit_ket_{sel['id']}")
        up_after_file = st.file_uploader("Upload / Ganti Foto After", type=["jpg", "jpeg", "png"], key=f"edit_af_{sel['id']}")

        b1, b2 = st.columns(2)
        if b1.button("Simpan Perubahan", type="primary", use_container_width=True):
            sel["status"] = up_status
            sel["pic"] = up_pic
            sel["tanggal_rencana"] = up_rencana.isoformat() if up_rencana else ""
            sel["due_date"] = up_due.isoformat() if up_due else ""
            sel["keterangan"] = up_ket.strip()
            if up_after_file is not None:
                sel["foto_after_b64"] = image_bytes_to_b64(up_after_file.getvalue())
            upsert_report_data(sel)
            st.success("Perubahan laporan berhasil disimpan.")
            st.rerun()

        if b2.button("Hapus Laporan", use_container_width=True):
            delete_report_data(sel["id"])
            st.success("Laporan telah dihapus.")
            st.rerun()


# ---------------------------------------------------------------------------
# Halaman Input Laporan
# ---------------------------------------------------------------------------
def render_input() -> None:
    render_brand_header("Input Laporan HSE", size=40)
    current = st.session_state.current_user

    # Tambah nama user baru ke drop-down
    with st.expander("+ Tambah Nama User Baru ke Drop-down"):
        add_col1, add_col2 = st.columns([3, 1])
        new_person = add_col1.text_input("Nama personil baru", label_visibility="collapsed", placeholder="Ketik nama personil...")
        if add_col2.button("Tambah Nama", use_container_width=True):
            cleaned = new_person.strip()
            if cleaned and cleaned not in st.session_state.personnel:
                add_personnel_data(cleaned)
                st.session_state.personnel.append(cleaned)
                st.success(f"Nama '{cleaned}' ditambahkan ke drop-down.")
                st.rerun()

    personnel_opts = list(dict.fromkeys([current["full_name"]] + st.session_state.personnel))

    # Pilihan foto Before/After & Kamera HP di luar form agar preview langsung muncul
    st.subheader("1. Upload Photo Temuan (Before & After)")
    photo_slot = st.selectbox("Pilih Slot Foto", ["Before", "After"])
    src_mode = st.radio(
        "Sumber Foto",
        ["Kamera HP / Webcam", "Upload dari Galeri / File"],
        horizontal=True,
    )

    if "draft_before" not in st.session_state:
        st.session_state.draft_before = None
    if "draft_after" not in st.session_state:
        st.session_state.draft_after = None

    if src_mode == "Kamera HP / Webcam":
        cam_photo = st.camera_input(f"Ambil Foto {photo_slot}")
        if cam_photo is not None:
            b64 = image_bytes_to_b64(cam_photo.getvalue())
            if photo_slot == "Before":
                st.session_state.draft_before = b64
            else:
                st.session_state.draft_after = b64
    else:
        up_photo = st.file_uploader(
            f"Upload Foto {photo_slot}",
            type=["jpg", "jpeg", "png", "webp"],
            key=f"uploader_{photo_slot}",
        )
        if up_photo is not None:
            b64 = image_bytes_to_b64(up_photo.getvalue())
            if photo_slot == "Before":
                st.session_state.draft_before = b64
            else:
                st.session_state.draft_after = b64

    pv1, pv2 = st.columns(2)
    with pv1:
        st.caption("Preview Foto Before")
        if st.session_state.draft_before:
            st.image(b64_to_bytes(st.session_state.draft_before), use_container_width=True)
            if st.button("Hapus Foto Before"):
                st.session_state.draft_before = None
                st.rerun()
        else:
            st.write("Belum ada foto Before.")
    with pv2:
        st.caption("Preview Foto After")
        if st.session_state.draft_after:
            st.image(b64_to_bytes(st.session_state.draft_after), use_container_width=True)
            if st.button("Hapus Foto After"):
                st.session_state.draft_after = None
                st.rerun()
        else:
            st.write("Belum ada foto After.")

    st.divider()
    st.subheader("2. Tabel Formulir Input Temuan")
    with st.form("input_laporan_form", clear_on_submit=True):
        nama_user = st.selectbox("Nama User", personnel_opts)
        tanggal = st.date_input("Tanggal", value=date.today())

        tpl_desc = st.selectbox(
            "Template Deskripsi Cepat (Opsional)",
            [""] + DESKRIPSI_TEMPLATES,
            format_func=lambda x: "-- Pilih template (opsional) --" if x == "" else x,
        )
        deskripsi = st.text_area("Deskripsi Temuan", placeholder="Jelaskan temuan lapangan secara jelas...")

        kategori = st.selectbox("Kategori", KATEGORI_OPTIONS)
        lokasi = st.selectbox("Lokasi", LOKASI_OPTIONS)
        lokasi_deskripsi = st.text_input(
            "Deskripsi Lokasi (Manual)",
            placeholder="Misal: Ruang pompa No. 3, jalur inspeksi clarifier...",
        )

        status = st.selectbox("Status", STATUS_OPTIONS)
        pic = st.selectbox("PIC", PIC_OPTIONS)
        tanggal_rencana = st.date_input("Tanggal Rencana", value=None)
        due_date = st.date_input("Due Date (Bebas diisi kapan saja)", value=None)

        tpl_ket = st.selectbox(
            "Template Keterangan Cepat (Opsional)",
            [""] + KETERANGAN_TEMPLATES,
            format_func=lambda x: "-- Pilih keterangan (opsional) --" if x == "" else x,
        )
        keterangan = st.text_input("Keterangan", placeholder="Catatan tambahan bila diperlukan...")

        submit = st.form_submit_button("Simpan Laporan Temuan", type="primary", use_container_width=True)
        if submit:
            final_desc = deskripsi.strip() or tpl_desc.strip()
            final_ket = keterangan.strip() or tpl_ket.strip()
            if not final_desc:
                st.error("Mohon isi Deskripsi Temuan terlebih dahulu.")
            else:
                new_report = {
                    "id": f"hse-{uuid.uuid4().hex[:10]}",
                    "uploaded_at": datetime.now().isoformat(timespec="seconds"),
                    "nama_user": nama_user,
                    "tanggal": tanggal.isoformat(),
                    "deskripsi": final_desc,
                    "kategori": kategori,
                    "lokasi": lokasi,
                    "lokasi_deskripsi": lokasi_deskripsi.strip(),
                    "foto_before_b64": st.session_state.draft_before,
                    "foto_after_b64": st.session_state.draft_after,
                    "status": status,
                    "pic": pic,
                    "tanggal_rencana": tanggal_rencana.isoformat() if tanggal_rencana else "",
                    "due_date": due_date.isoformat() if due_date else "",
                    "keterangan": final_ket,
                }
                upsert_report_data(new_report)
                st.session_state.draft_before = None
                st.session_state.draft_after = None
                st.success("Laporan temuan berhasil disimpan!")
                st.rerun()

    st.divider()
    st.subheader("3. Download Laporan (Excel)")
    if st.session_state.reports:
        excel_bytes = build_excel_bytes(st.session_state.reports)
        st.download_button(
            label=f"Download Laporan Excel (.xlsx) — {len(st.session_state.reports)} data",
            data=excel_bytes,
            file_name=f"Laporan_HSE_RealTime_{date.today().isoformat()}.xlsx",
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            type="primary",
        )
    else:
        st.caption("Belum ada laporan untuk diunduh.")


# ---------------------------------------------------------------------------
# Halaman Istilah - Istilah HSE
# ---------------------------------------------------------------------------
def render_glossary() -> None:
    render_brand_header("Istilah - Istilah HSE", size=40)
    st.subheader("Daftar Kode & Pengertian Temuan HSE")
    st.table(pd.DataFrame(HSE_GLOSSARY))

    st.subheader("Daftar Unit PIC (Penanggung Jawab)")
    pic_df = pd.DataFrame(
        [{"PIC": p, "Keterangan": PIC_DESCRIPTIONS[p]} for p in PIC_OPTIONS]
    )
    st.table(pic_df)


def render_footer() -> None:
    st.markdown(
        """
        <div style="text-align:center;font-size:12px;color:#6B7C74;margin-top:8px;margin-bottom:12px;padding-top:8px;border-top:1px solid #E6ECE9;">
            Copyright &copy; 2026 Dashboard HSE Real Time | All Rights Reserved.
        </div>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# Main App & Sidebar Navigasi Kiri
# ---------------------------------------------------------------------------
def main() -> None:
    inject_styles()
    init_state()

    if not st.session_state.current_user:
        render_login()
        render_footer()
        return

    user = st.session_state.current_user
    with st.sidebar:
        render_brand_header("WTP & Intake", size=34, dark_text=False)
        menu = st.radio(
            "Menu Utama",
            ["Home", "Input Laporan", "Istilah - Istilah HSE"],
            label_visibility="collapsed",
        )
        st.divider()
        st.caption(f"Masuk sebagai: **{user['full_name']}**  \n{user['role']} (@{user['username']})")
        if st.button("Logout", use_container_width=True):
            st.session_state.current_user = None
            st.rerun()

    if menu == "Home":
        render_home()
    elif menu == "Input Laporan":
        render_input()
    else:
        render_glossary()

    render_footer()


if __name__ == "__main__":
    main()
