"""
Dashboard HSE Real Time (Versi Python Streamlit)
-------------------------------------------------
Siap diunggah ke GitHub dan di-deploy gratis di Streamlit Community Cloud (share.streamlit.io).
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import html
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
    "Indra Hisashi",
    "Mulyono",
    "Abdul Hofar",
    "Meita Utari",
    "Abdul Chalik",
    "Arman Yusup",
    "Muhammad Yusuf Bachtiar",
    "Agus Taufik Hidayat",
]

LEGACY_PERSONNEL = {
    "Agus Taufik",
    "Budi Santoso",
    "Siti Rahma",
    "Dedi Kurniawan",
    "Rina Wijaya",
    "Hendra Saputra",
}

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

LEGACY_ACCOUNT_USERNAMES = {"admin", "inspector", "intake"}

DEFAULT_ACCOUNTS = [
    {
        "username": "indra",
        "password": "Indra#HSE26",
        "full_name": "Indra Hisashi",
        "role": "PIC HSE",
    },
    {
        "username": "mulyono",
        "password": "Mulyono#PRD26",
        "full_name": "Mulyono",
        "role": "PIC Produksi",
    },
    {
        "username": "hofar",
        "password": "Hofar#MTC26",
        "full_name": "Abdul Hofar",
        "role": "PIC MTC",
    },
    {
        "username": "meita",
        "password": "Meita#LAB26",
        "full_name": "Meita Utari",
        "role": "PIC Laboratorium",
    },
    {
        "username": "chalik",
        "password": "Chalik#LOG26",
        "full_name": "Abdul Chalik",
        "role": "PIC Logistik",
    },
]

INITIAL_REPORTS = [
    {
        "id": "hse-seed-001",
        "uploaded_at": "2026-12-20T08:15:00",
        "nama_user": "Indra Hisashi",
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
        "nama_user": "Mulyono",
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
        "nama_user": "Abdul Hofar",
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
    sub_color = "#55665E" if dark_text else "rgba(167,243,208,0.82)"
    title_size = 22 if size >= 40 else 14
    logo_box = (
        f'<div style="flex-shrink:0;line-height:0;background:#FFFFFF;padding:5px;border-radius:12px;'
        f'box-shadow:0 4px 12px rgba(0,0,0,0.22);">{build_k3_logo_svg(size)}</div>'
        if not dark_text
        else f'<div style="flex-shrink:0;line-height:0;">{build_k3_logo_svg(size)}</div>'
    )
    sub_html = (
        f'<div style="font-size:{12 if dark_text else 11}px;color:{sub_color};margin-top:2px;">{subtitle}</div>'
        if subtitle
        else ""
    )
    border_style = "border-bottom:1px solid rgba(255,255,255,0.10);padding-bottom:16px;margin-bottom:16px;" if not dark_text else "margin-bottom:14px;"
    st.markdown(
        f"""
        <div style="display:flex;align-items:center;gap:12px;{border_style}">
            {logo_box}
            <div style="min-width:0;">
                <div style="font-size:{title_size}px;font-weight:700;color:{color};line-height:1.25;letter-spacing:-0.01em;">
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
    clean_key = raw_key.strip().strip('"').strip("'")
    if not base_url or not clean_key:
        return None
    return base_url, clean_key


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
    if not resp.ok:
        detail = resp.text.strip()[:400]
        raise RuntimeError(f"HTTP {resp.status_code} ({table}): {detail}")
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
        rows = _sb_request("GET", "hse_accounts", params={"select": "*"}) or []
        active_rows = [
            r for r in rows
            if str(r.get("username", "")).strip().lower() not in LEGACY_ACCOUNT_USERNAMES
        ]
        by_user: dict[str, dict[str, Any]] = {
            str(r.get("username", "")).strip().lower(): r for r in active_rows
        }
        for acc in DEFAULT_ACCOUNTS:
            uname = acc["username"].strip().lower()
            existing = by_user.get(uname)
            if existing is None:
                hashed_row = {
                    "username": acc["username"],
                    "password_hash": hash_password(acc["password"]),
                    "full_name": acc["full_name"],
                    "role": acc["role"],
                }
                _sb_request(
                    "POST",
                    "hse_accounts",
                    params={"on_conflict": "username"},
                    payload=hashed_row,
                    prefer="resolution=ignore-duplicates",
                )
                active_rows.append(hashed_row)
                by_user[uname] = hashed_row
            elif not verify_password(acc["password"], existing):
                new_hash = hash_password(acc["password"])
                db_username = str(existing.get("username", acc["username"]))
                _sb_request(
                    "PATCH",
                    "hse_accounts",
                    params={"username": f"eq.{db_username}"},
                    payload={
                        "password_hash": new_hash,
                        "full_name": acc["full_name"],
                        "role": acc["role"],
                    },
                )
                existing["password_hash"] = new_hash
                existing["full_name"] = acc["full_name"]
                existing["role"] = acc["role"]
        return active_rows

    local_rows = load_json(ACCOUNTS_FILE, _default_accounts_hashed())
    active_local = [
        r for r in local_rows
        if str(r.get("username", "")).strip().lower() not in LEGACY_ACCOUNT_USERNAMES
    ]
    by_user_local: dict[str, dict[str, Any]] = {
        str(r.get("username", "")).strip().lower(): r for r in active_local
    }
    changed = len(active_local) != len(local_rows)
    for acc in DEFAULT_ACCOUNTS:
        uname = acc["username"].strip().lower()
        existing = by_user_local.get(uname)
        if existing is None:
            hashed_row = {
                "username": acc["username"],
                "password_hash": hash_password(acc["password"]),
                "full_name": acc["full_name"],
                "role": acc["role"],
            }
            active_local.append(hashed_row)
            by_user_local[uname] = hashed_row
            changed = True
        elif not verify_password(acc["password"], existing):
            existing["password_hash"] = hash_password(acc["password"])
            existing["full_name"] = acc["full_name"]
            existing["role"] = acc["role"]
            changed = True
    if changed:
        save_json(ACCOUNTS_FILE, active_local)
    return active_local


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


def _order_personnel(names: list[str]) -> list[str]:
    extras = [n for n in names if n and n not in DEFAULT_PERSONNEL and n not in LEGACY_PERSONNEL]
    return list(dict.fromkeys(list(DEFAULT_PERSONNEL) + extras))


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
        return _order_personnel([r["name"] for r in rows if r.get("name")])
    return _order_personnel(load_json(PERSONNEL_FILE, DEFAULT_PERSONNEL))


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
            st.session_state.personnel.append(cleaned)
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
    ws.freeze_panes = "A3"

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

    black_thin = Side(border_style="thin", color="000000")
    summary_border = Border(top=black_thin, left=black_thin, right=black_thin, bottom=black_thin)
    thin_dark = Side(border_style="thin", color="0A4329")
    thin_light = Side(border_style="thin", color="D5DDD9")
    header_border = Border(top=thin_dark, left=thin_dark, right=thin_dark, bottom=thin_dark)
    data_border = Border(top=thin_light, left=thin_light, right=thin_light, bottom=thin_light)

    # Baris 1: Judul Utama
    ws.merge_cells("A1:M1")
    title = ws["A1"]
    title.value = "LAPORAN TEMUAN — DASHBOARD HSE REAL TIME (K3)"
    title.font = Font(name="Calibri", size=15, bold=True, color="FFFFFF")
    title.fill = PatternFill("solid", fgColor="0E5A38")
    title.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[1].height = 34

    # Baris 2: Subtitle ringkasan
    total_count = len(ordered)
    open_count = sum(1 for r in ordered if r.get("status") == "Open")
    close_count = sum(1 for r in ordered if r.get("status") == "Close")
    pemenuhan = (close_count / total_count) if total_count > 0 else 0.0
    export_time = datetime.now().strftime("%d %b %Y %H:%M")

    ws.merge_cells("A2:M2")
    sub = ws["A2"]
    sub.value = (
        f"Diunduh: {export_time}  |  Total Temuan: {total_count}  |  Open: {open_count}  |  "
        f"Close: {close_count}  |  % Pemenuhan: {pemenuhan * 100:.0f}%  |  Urut: Tanggal Upload"
    )
    sub.font = Font(name="Calibri", size=10, italic=True, color="142720")
    sub.fill = PatternFill("solid", fgColor="E7F4EE")
    sub.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[2].height = 22
    ws.row_dimensions[3].height = 10

    # =========================================================================
    # Summary Weekly Report di bagian ATAS Excel (Baris 4–13, Kolom A–F)
    # =========================================================================
    data_start = 17
    data_end = 16 + total_count

    ws.merge_cells("A4:E4")
    ws["A4"].value = "Summary Weekly Report"
    ws["A4"].font = Font(name="Calibri", size=13, bold=True, color="FFFFFF")
    ws["A4"].fill = PatternFill("solid", fgColor="70AD47")
    ws["A4"].alignment = Alignment(vertical="center", horizontal="center")
    ws.row_dimensions[4].height = 25

    ws.merge_cells("F4:F6")
    ws["F4"].value = "% Pemenuhan"
    ws["F4"].font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    ws["F4"].fill = PatternFill("solid", fgColor="70AD47")
    ws["F4"].alignment = Alignment(vertical="center", horizontal="center", wrap_text=True)

    ws.merge_cells("A5:B6")
    ws["A5"].value = "Kategori"
    ws["A5"].font = Font(name="Calibri", size=10, bold=True, color="000000")
    ws["A5"].fill = PatternFill("solid", fgColor="FFFFFF")
    ws["A5"].alignment = Alignment(vertical="center", horizontal="center")

    ws.merge_cells("C5:D5")
    ws["C5"].value = "Status"
    ws["C5"].font = Font(name="Calibri", size=10, bold=True, color="000000")
    ws["C5"].fill = PatternFill("solid", fgColor="FFFFFF")
    ws["C5"].alignment = Alignment(vertical="center", horizontal="center")

    ws.merge_cells("E5:E6")
    ws["E5"].value = "Total"
    ws["E5"].font = Font(name="Calibri", size=10, bold=True, color="000000")
    ws["E5"].fill = PatternFill("solid", fgColor="FFFFFF")
    ws["E5"].alignment = Alignment(vertical="center", horizontal="center")

    ws["C6"].value = "Open"
    ws["C6"].font = Font(name="Calibri", size=10, bold=True, color="000000")
    ws["C6"].fill = PatternFill("solid", fgColor="FFFF00")
    ws["C6"].alignment = Alignment(vertical="center", horizontal="center")

    ws["D6"].value = "Close"
    ws["D6"].font = Font(name="Calibri", size=10, bold=True, color="000000")
    ws["D6"].fill = PatternFill("solid", fgColor="00FF00")
    ws["D6"].alignment = Alignment(vertical="center", horizontal="center")

    ws.row_dimensions[5].height = 20
    ws.row_dimensions[6].height = 20

    for rr in (4, 5, 6):
        for cc in range(1, 7):
            ws.cell(row=rr, column=cc).border = summary_border

    summary_categories = [
        ("UC (IPA)", "Unsafe Condition (IPA)", "0070C0"),
        ("UA (IPA)", "Unsafe Action (IPA)", "9900FF"),
        ("HK", "Housekeeping (HK)", "FF8000"),
        ("OTH", "Others (OTH)", "804000"),
        ("UC (Proyek)", "Unsafe Condition (Proyek)", "C00000"),
        ("UA (Proyek)", "Unsafe Action (Proyek)", "2E9E4F"),
    ]
    for idx, (short_lbl, full_kat, bg_hex) in enumerate(summary_categories):
        rr = 7 + idx
        ws.row_dimensions[rr].height = 21
        ws.merge_cells(f"A{rr}:B{rr}")

        lbl_c = ws.cell(row=rr, column=1, value=short_lbl)
        lbl_c.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
        lbl_c.fill = PatternFill("solid", fgColor=bg_hex)
        lbl_c.alignment = Alignment(vertical="center", horizontal="center")

        open_formula = (
            f'=COUNTIFS($G${data_start}:$G${data_end},"{full_kat}",$I${data_start}:$I${data_end},"Open")'
            if total_count > 0
            else 0
        )
        close_formula = (
            f'=COUNTIFS($G${data_start}:$G${data_end},"{full_kat}",$I${data_start}:$I${data_end},"Close")'
            if total_count > 0
            else 0
        )

        oc = ws.cell(row=rr, column=3, value=open_formula)
        oc.font = Font(name="Calibri", size=10, bold=True, color="000000")
        oc.fill = PatternFill("solid", fgColor="FFFFFF")
        oc.alignment = Alignment(vertical="center", horizontal="center")
        oc.number_format = "#,##0"

        cc_cell = ws.cell(row=rr, column=4, value=close_formula)
        cc_cell.font = Font(name="Calibri", size=10, bold=True, color="000000")
        cc_cell.fill = PatternFill("solid", fgColor="FFFFFF")
        cc_cell.alignment = Alignment(vertical="center", horizontal="center")
        cc_cell.number_format = "#,##0"

        tc = ws.cell(row=rr, column=5, value=f"=C{rr}+D{rr}")
        tc.font = Font(name="Calibri", size=10, bold=True, color="000000")
        tc.fill = PatternFill("solid", fgColor="FFFFFF")
        tc.alignment = Alignment(vertical="center", horizontal="center")
        tc.number_format = "#,##0"

        pc = ws.cell(row=rr, column=6, value=f"=IFERROR(D{rr}/E{rr},0)")
        pc.font = Font(name="Calibri", size=10, bold=False, color="000000")
        pc.fill = PatternFill("solid", fgColor="FFFFFF")
        pc.alignment = Alignment(vertical="center", horizontal="center")
        pc.number_format = "0%"

        for cc_i in range(1, 7):
            ws.cell(row=rr, column=cc_i).border = summary_border

    # Baris 13: TOTAL
    ws.row_dimensions[13].height = 22
    ws.merge_cells("A13:B13")
    tot_lbl = ws.cell(row=13, column=1, value="TOTAL")
    tot_lbl.font = Font(name="Calibri", size=10, bold=True, color="000000")
    tot_lbl.fill = PatternFill("solid", fgColor="F1F5F9")
    tot_lbl.alignment = Alignment(vertical="center", horizontal="center")

    for col_i, formula, fmt in [
        (3, "=SUM(C7:C12)", "#,##0"),
        (4, "=SUM(D7:D12)", "#,##0"),
        (5, "=SUM(E7:E12)", "#,##0"),
        (6, "=IFERROR(D13/E13,0)", "0%"),
    ]:
        cell = ws.cell(row=13, column=col_i, value=formula)
        cell.font = Font(name="Calibri", size=10, bold=True, color="000000")
        cell.fill = PatternFill("solid", fgColor="F1F5F9")
        cell.alignment = Alignment(vertical="center", horizontal="center")
        cell.number_format = fmt
    for cc_i in range(1, 7):
        ws.cell(row=13, column=cc_i).border = summary_border

    ws.row_dimensions[14].height = 12

    # =========================================================================
    # Header Gabungan Tabel Utama (Baris 15–16)
    # =========================================================================
    for rng in [
        "A15:A16", "B15:B16", "C15:C16", "D15:D16", "E15:F15",
        "G15:G16", "H15:H16", "I15:I16", "J15:J16", "K15:K16", "L15:L16", "M15:M16",
    ]:
        ws.merge_cells(rng)

    headers = {
        "A15": "No",
        "B15": "Nama User",
        "C15": "Tanggal",
        "D15": "Deskripsi",
        "E15": "Foto (Before dan After)",
        "E16": "Before",
        "F16": "After",
        "G15": "Kategori",
        "H15": "Lokasi",
        "I15": "Status",
        "J15": "PIC",
        "K15": "Tanggal Rencana",
        "L15": "Due Date",
        "M15": "Keterangan",
    }
    for ref, label in headers.items():
        ws[ref].value = label

    for r in (15, 16):
        ws.row_dimensions[r].height = 22 if r == 15 else 20
        for c in range(1, 14):
            cell = ws.cell(row=r, column=c)
            cell.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
            fill_hex = "146F47" if (r == 16 and c in (5, 6)) else "0E5A38"
            cell.fill = PatternFill("solid", fgColor=fill_hex)
            cell.alignment = Alignment(vertical="center", horizontal="center", wrap_text=True)
            cell.border = header_border

    # Baris data (Baris 17+)
    for idx, item in enumerate(ordered):
        row_num = data_start + idx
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

    ws.auto_filter.ref = "A16:M16"

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()


# ---------------------------------------------------------------------------
# Inisialisasi Session State
# ---------------------------------------------------------------------------
def init_state() -> None:
    if "current_user" not in st.session_state:
        st.session_state.current_user = None
    if "active_menu" not in st.session_state:
        st.session_state.active_menu = "Home"
    if "login_mode" not in st.session_state:
        st.session_state.login_mode = "login"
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
# Koleksi Ikon SVG Modern (Gaya Lucide) & Tema Full-Colour Profesional
# ---------------------------------------------------------------------------
ICON_PATHS = {
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    "clipboard": '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    "clock": '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    "check_circle": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "droplets": '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
    "camera": '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    "file_sheet": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
    "alert_triangle": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    "user_alert": '<circle cx="10" cy="8" r="5"/><path d="M2 21a8 8 0 0 1 11.1-7.3"/><path d="M19 16v3"/><path d="M19 22h.01"/>',
    "sparkles": '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    "layers": '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    "factory": '<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1"/><path d="M12 18h1"/><path d="M7 18h1"/>',
    "flask": '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    "truck": '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "bar_chart": '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
    "pie_chart": '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    "book_open": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    "file_text": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    "map_pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "calendar": '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    "edit": '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
}


def svg_icon(name: str, color: str = "#FFFFFF", size: int = 20) -> str:
    body = ICON_PATHS.get(name, ICON_PATHS["shield"])
    return (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
        f'stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
        f'xmlns="http://www.w3.org/2000/svg">{body}</svg>'
    )


def render_hero_banner(title: str, subtitle: str, icon_name: str, gradient: str) -> None:
    st.markdown(
        f"""
        <div class="hse-hero" style="background:{gradient};">
            <div class="hse-hero-inner">
                <div class="hse-hero-badge">{build_k3_logo_svg(48)}</div>
                <div class="hse-hero-text">
                    <div class="hse-hero-title">{html.escape(title)}</div>
                    <div class="hse-hero-sub">{html.escape(subtitle)}</div>
                </div>
                <div class="hse-hero-icon">{svg_icon(icon_name, "rgba(255,255,255,0.92)", 28)}</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_section_heading(title: str, subtitle: str, icon_name: str, accent_bg: str, accent_fg: str) -> None:
    st.markdown(
        f"""
        <div class="hse-sec-head">
            <div class="hse-sec-icon" style="background:{accent_bg};">{svg_icon(icon_name, accent_fg, 19)}</div>
            <div>
                <div class="hse-sec-title">{html.escape(title)}</div>
                <div class="hse-sec-sub">{html.escape(subtitle)}</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def inject_styles() -> None:
    st.markdown(
        """
        <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600&display=swap');

        :root, html, body, .stApp {
            color-scheme: light only !important;
            -webkit-text-size-adjust: 100%;
            text-size-adjust: 100%;
        }
        html, body, [class*="css"] {
            font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, sans-serif;
            color: #0F172A;
        }
        .stApp {
            background: linear-gradient(180deg, #F0F6F5 0%, #F4F7FB 55%, #F8FAFC 100%) !important;
            color: #0F172A !important;
        }
        /* Force Light Theme Everywhere (iPhone & Android Dark Mode Safe) */
        header[data-testid="stHeader"] {
            background: #FFFFFF !important;
            border-bottom: 1px solid #E2E8F0 !important;
            color: #0F172A !important;
        }
        /* Warnai hanya teks & tombol header — jangan timpa fill SVG agar ikon running (sepeda/lari) & menu tetap normal */
        header[data-testid="stHeader"] button,
        header[data-testid="stHeader"] a,
        header[data-testid="stHeader"] label,
        header[data-testid="stHeader"] span {
            color: #0F172A !important;
        }
        header[data-testid="stHeader"] [data-testid="stStatusWidget"] img,
        header[data-testid="stHeader"] [data-testid="stStatusWidget"] svg,
        header[data-testid="stHeader"] [data-testid="stStatusWidget"] svg * {
            background: transparent !important;
        }
        header[data-testid="stHeader"] [data-testid="stToolbar"] button svg {
            background: transparent !important;
        }
        .stApp [data-testid="stWidgetLabel"] label,
        .stApp [data-testid="stWidgetLabel"] p {
            color: #1E293B !important;
            -webkit-text-fill-color: #1E293B !important;
            font-weight: 600 !important;
        }
        .stApp input,
        .stApp textarea,
        .stApp select,
        .stApp div[data-baseweb="input"],
        .stApp div[data-baseweb="base-input"],
        .stApp div[data-baseweb="select"] > div {
            color-scheme: light only !important;
            background-color: #FFFFFF !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            border-color: #CBD5E1 !important;
        }
        .stApp input::placeholder,
        .stApp textarea::placeholder {
            color: #64748B !important;
            -webkit-text-fill-color: #64748B !important;
            opacity: 1 !important;
        }
        /* Password eye toggle & select arrow light styling (no black boxes) */
        .stApp div[data-baseweb="input"] button,
        .stApp div[data-baseweb="base-input"] button {
            background: #FFFFFF !important;
            color: #334155 !important;
            border: none !important;
        }
        .stApp div[data-baseweb="input"] button svg,
        .stApp div[data-baseweb="base-input"] button svg,
        .stApp div[data-baseweb="select"] svg,
        .stApp [data-testid="stDateInput"] svg {
            color: #334155 !important;
            fill: #334155 !important;
        }
        /* Dropdown popover list light theme */
        div[data-baseweb="popover"],
        div[data-baseweb="popover"] ul,
        div[data-baseweb="popover"] li,
        div[role="listbox"],
        div[role="option"] {
            background-color: #FFFFFF !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
        }
        div[role="option"]:hover {
            background-color: #EFF6FF !important;
        }
        /* File uploader dropzone light theme */
        .stApp [data-testid="stFileUploaderDropzone"] {
            background: #F8FAFC !important;
            border: 1.5px dashed #94A3B8 !important;
            border-radius: 12px !important;
            color: #334155 !important;
        }
        .stApp [data-testid="stFileUploaderDropzone"] * {
            color: #334155 !important;
            -webkit-text-fill-color: #334155 !important;
        }
        .stApp [data-testid="stFileUploaderDropzone"] button {
            background: #FFFFFF !important;
            border: 1px solid #CBD5E1 !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            border-radius: 8px !important;
        }
        /* Secondary buttons outside sidebar (Muat Ulang Data, dll.) selalu putih terang */
        .stApp section.main button[kind="secondary"],
        .stApp section.stMain button[kind="secondary"],
        .stApp section[data-testid="stMain"] button[kind="secondary"],
        .stApp section.main button[data-testid="stBaseButton-secondary"],
        .stApp section.stMain button[data-testid="stBaseButton-secondary"],
        .stApp section[data-testid="stMain"] button[data-testid="stBaseButton-secondary"],
        .stApp section.main button[data-testid="baseButton-secondary"],
        .stApp section.stMain button[data-testid="baseButton-secondary"],
        .stApp section[data-testid="stMain"] button[data-testid="baseButton-secondary"],
        [data-testid="stAppViewContainer"] section.main button[kind="secondary"],
        [data-testid="stAppViewContainer"] section.stMain button[kind="secondary"],
        [data-testid="stAppViewContainer"] section[data-testid="stMain"] button[kind="secondary"] {
            background: #FFFFFF !important;
            border: 1px solid #CBD5E1 !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            border-radius: 10px !important;
            font-weight: 600 !important;
        }
        .stApp section.main button[kind="secondary"] p,
        .stApp section.stMain button[kind="secondary"] p,
        .stApp section[data-testid="stMain"] button[kind="secondary"] p,
        .stApp section.main button[data-testid="stBaseButton-secondary"] p,
        .stApp section.stMain button[data-testid="stBaseButton-secondary"] p,
        .stApp section[data-testid="stMain"] button[data-testid="stBaseButton-secondary"] p,
        .stApp section.main button[data-testid="baseButton-secondary"] p,
        .stApp section.stMain button[data-testid="baseButton-secondary"] p,
        .stApp section[data-testid="stMain"] button[data-testid="baseButton-secondary"] p {
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
        }
        /* Tombol Hapus Laporan khusus merah elegan (spesifisitas lebih tinggi) */
        .stApp section.main .st-key-btn_delete_report button[kind="secondary"],
        .stApp section.stMain .st-key-btn_delete_report button[kind="secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_delete_report button[kind="secondary"],
        .stApp section.main .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"],
        .stApp section.stMain .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"],
        .stApp .st-key-btn_delete_report button {
            background: #FEF2F2 !important;
            border: 1px solid #FCA5A5 !important;
            color: #DC2626 !important;
            -webkit-text-fill-color: #DC2626 !important;
        }
        .stApp section.main .st-key-btn_delete_report button[kind="secondary"] p,
        .stApp section.stMain .st-key-btn_delete_report button[kind="secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_delete_report button[kind="secondary"] p,
        .stApp section.main .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"] p,
        .stApp section.stMain .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_delete_report button[data-testid="stBaseButton-secondary"] p,
        .stApp .st-key-btn_delete_report button p {
            color: #DC2626 !important;
            -webkit-text-fill-color: #DC2626 !important;
            font-weight: 700 !important;
        }
        /* Clean scrollable light HTML table (immune to iPhone/Android Dark Mode) */
        .hse-table-wrap {
            width: 100%;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            border: 1px solid #E2E8F0;
            border-radius: 12px;
            background: #FFFFFF;
            margin-top: 10px;
        }
        table.hse-table {
            width: max-content;
            min-width: 100%;
            border-collapse: collapse;
            font-size: 12.5px;
            background: #FFFFFF;
            color: #0F172A;
        }
        table.hse-table thead tr {
            background: #F1F5F9;
            border-bottom: 1.5px solid #CBD5E1;
        }
        table.hse-table th {
            padding: 11px 14px;
            font-weight: 700;
            font-size: 11.5px;
            color: #334155;
            text-align: left;
            white-space: nowrap;
        }
        table.hse-table td {
            padding: 11px 14px;
            border-bottom: 1px solid #E2E8F0;
            color: #0F172A;
            vertical-align: middle;
            line-height: 1.45;
        }
        table.hse-table tbody tr:nth-child(even) {
            background: #F8FAFC;
        }
        .hse-badge-open {
            display: inline-block;
            padding: 2px 9px;
            border-radius: 999px;
            background: #FEF9C3;
            color: #854D0E;
            font-weight: 700;
            font-size: 11.5px;
            border: 1px solid #FDE047;
        }
        .hse-badge-close {
            display: inline-block;
            padding: 2px 9px;
            border-radius: 999px;
            background: #DCFCE7;
            color: #166534;
            font-weight: 700;
            font-size: 11.5px;
            border: 1px solid #86EFAC;
        }
        .block-container {
            padding-top: 1.4rem !important;
            padding-bottom: 1.4rem !important;
            max-width: 1280px !important;
        }

        /* ---------------- Sidebar Modern Hijau Emerald (Identik Google AI Studio) ---------------- */
        section[data-testid="stSidebar"] {
            background: linear-gradient(180deg, #071A15 0%, #0D2B22 52%, #113830 100%) !important;
            border-right: 1px solid rgba(255,255,255,0.10);
            min-width: 268px !important;
        }
        section[data-testid="stSidebar"] > div:first-child {
            padding-top: 0.4rem !important;
        }
        section[data-testid="stSidebar"] * {
            color: #F1F5F9;
        }
        section[data-testid="stSidebar"] [data-testid="stSidebarUserContent"] {
            padding-top: 0.5rem !important;
            padding-left: 0.9rem !important;
            padding-right: 0.9rem !important;
        }
        /* Tombol collapse sidebar (<<) tetap kecil & rapi, tidak mewarisi tombol Logout */
        section[data-testid="stSidebar"] [data-testid="stSidebarHeader"] button,
        section[data-testid="stSidebar"] [data-testid="stSidebarCollapseButton"] button,
        section[data-testid="stSidebar"] button[data-testid="baseButton-headerNoPadding"],
        section[data-testid="stSidebar"] button[data-testid="stBaseButton-headerNoPadding"] {
            background: rgba(255,255,255,0.06) !important;
            border: 1px solid rgba(255,255,255,0.12) !important;
            border-radius: 10px !important;
            color: rgba(255,255,255,0.82) !important;
            padding: 6px !important;
            min-height: 32px !important;
            width: 32px !important;
            height: 32px !important;
            box-shadow: none !important;
        }
        section[data-testid="stSidebar"] [data-testid="stSidebarHeader"] button:hover,
        section[data-testid="stSidebar"] [data-testid="stSidebarCollapseButton"] button:hover,
        section[data-testid="stSidebar"] button[data-testid="baseButton-headerNoPadding"]:hover,
        section[data-testid="stSidebar"] button[data-testid="stBaseButton-headerNoPadding"]:hover {
            background: rgba(255,255,255,0.16) !important;
            color: #FFFFFF !important;
        }
        section[data-testid="stSidebar"] [data-testid="stSidebarHeader"] button p::before,
        section[data-testid="stSidebar"] [data-testid="stSidebarCollapseButton"] button p::before {
            content: none !important;
            display: none !important;
        }

        /* Jarak antar tombol menu navigasi */
        section[data-testid="stSidebar"] .st-key-nav_home,
        section[data-testid="stSidebar"] .st-key-nav_input,
        section[data-testid="stSidebar"] .st-key-nav_glossary {
            margin-bottom: -6px !important;
        }

        /* Gaya dasar tombol menu navigasi (Home, Input Laporan, Istilah - Istilah HSE) */
        section[data-testid="stSidebar"] .st-key-nav_home button,
        section[data-testid="stSidebar"] .st-key-nav_input button,
        section[data-testid="stSidebar"] .st-key-nav_glossary button {
            width: 100% !important;
            background: transparent !important;
            border: 1px solid transparent !important;
            border-radius: 12px !important;
            padding: 10px 14px !important;
            min-height: 42px !important;
            justify-content: flex-start !important;
            text-align: left !important;
            color: #FFFFFF !important;
            box-shadow: none !important;
            transition: all 0.16s ease !important;
        }
        section[data-testid="stSidebar"] .st-key-nav_home button:hover,
        section[data-testid="stSidebar"] .st-key-nav_input button:hover,
        section[data-testid="stSidebar"] .st-key-nav_glossary button:hover {
            background: rgba(16, 185, 129, 0.15) !important;
            border-color: transparent !important;
            color: #FFFFFF !important;
        }
        section[data-testid="stSidebar"] .st-key-nav_home button:focus,
        section[data-testid="stSidebar"] .st-key-nav_input button:focus,
        section[data-testid="stSidebar"] .st-key-nav_glossary button:focus,
        section[data-testid="stSidebar"] .st-key-nav_home button:focus-visible,
        section[data-testid="stSidebar"] .st-key-nav_input button:focus-visible,
        section[data-testid="stSidebar"] .st-key-nav_glossary button:focus-visible {
            outline: none !important;
            box-shadow: none !important;
        }
        section[data-testid="stSidebar"] .st-key-nav_home button > div,
        section[data-testid="stSidebar"] .st-key-nav_input button > div,
        section[data-testid="stSidebar"] .st-key-nav_glossary button > div,
        section[data-testid="stSidebar"] .st-key-nav_home button [data-testid="stMarkdownContainer"],
        section[data-testid="stSidebar"] .st-key-nav_input button [data-testid="stMarkdownContainer"],
        section[data-testid="stSidebar"] .st-key-nav_glossary button [data-testid="stMarkdownContainer"] {
            width: 100% !important;
            display: flex !important;
            align-items: center !important;
            justify-content: flex-start !important;
        }
        section[data-testid="stSidebar"] .st-key-nav_home button p,
        section[data-testid="stSidebar"] .st-key-nav_input button p,
        section[data-testid="stSidebar"] .st-key-nav_glossary button p {
            width: 100% !important;
            color: #FFFFFF !important;
            font-weight: 600 !important;
            font-size: 13.5px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: flex-start !important;
            gap: 12px !important;
            margin: 0 !important;
            white-space: nowrap !important;
        }
        section[data-testid="stSidebar"] .st-key-nav_home button p::before,
        section[data-testid="stSidebar"] .st-key-nav_input button p::before,
        section[data-testid="stSidebar"] .st-key-nav_glossary button p::before,
        section[data-testid="stSidebar"] .st-key-sidebar_logout button p::before {
            content: "";
            display: inline-block;
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            background-repeat: no-repeat;
            background-size: contain;
            background-position: center;
        }
        /* Ikon Lucide Home */
        section[data-testid="stSidebar"] .st-key-nav_home button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'/%3E%3Cpath d='M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/%3E%3C/svg%3E");
        }
        /* Ikon Lucide FileText (Input Laporan) */
        section[data-testid="stSidebar"] .st-key-nav_input button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'/%3E%3Cpath d='M14 2v4a2 2 0 0 0 2 2h4'/%3E%3Cpath d='M10 9H8'/%3E%3Cpath d='M16 13H8'/%3E%3Cpath d='M16 17H8'/%3E%3C/svg%3E");
        }
        /* Ikon Lucide BookOpen (Istilah - Istilah HSE) */
        section[data-testid="stSidebar"] .st-key-nav_glossary button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 7v14'/%3E%3Cpath d='M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'/%3E%3C/svg%3E");
        }

        section[data-testid="stSidebar"] hr {
            border-color: rgba(255,255,255,0.10) !important;
            margin: 16px 0 !important;
        }
        .sb-profile-card {
            display: flex;
            align-items: center;
            gap: 11px;
            background: rgba(255,255,255,0.08);
            border: 1px solid rgba(255,255,255,0.10);
            border-radius: 12px;
            padding: 10px 12px;
            margin-bottom: 10px;
        }
        .sb-avatar {
            width: 36px;
            height: 36px;
            border-radius: 9px;
            background: linear-gradient(135deg, #2563EB 0%, #0EA5A4 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 12px;
            color: #FFFFFF;
            flex-shrink: 0;
        }
        .sb-name {
            font-size: 13px;
            font-weight: 700;
            color: #FFFFFF;
            line-height: 1.25;
        }
        .sb-role {
            font-size: 11px;
            color: rgba(255,255,255,0.70);
            margin-top: 2px;
        }
        .sb-menu-label {
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: rgba(255,255,255,0.45);
            margin: 4px 10px 8px 10px;
        }

        /* Tombol Logout Hitam Elegan dengan Ikon Putih & Hover Merah (khusus tombol Logout) */
        section[data-testid="stSidebar"] .st-key-sidebar_logout button {
            background: #09090B !important;
            border: 1px solid #3F3F46 !important;
            border-radius: 12px !important;
            color: #FFFFFF !important;
            font-weight: 600 !important;
            padding: 10px 14px !important;
            min-height: 42px !important;
            transition: all 0.16s ease !important;
            box-shadow: 0 2px 6px rgba(0,0,0,0.22) !important;
        }
        section[data-testid="stSidebar"] .st-key-sidebar_logout button:hover {
            background: #DC2626 !important;
            border-color: #EF4444 !important;
            color: #FFFFFF !important;
            box-shadow: 0 6px 16px rgba(220, 38, 38, 0.35) !important;
        }
        section[data-testid="stSidebar"] .st-key-sidebar_logout button p {
            color: #FFFFFF !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 9px !important;
            margin: 0 !important;
            font-size: 13.5px !important;
            font-weight: 600 !important;
        }
        section[data-testid="stSidebar"] .st-key-sidebar_logout button p::before {
            width: 17px !important;
            height: 17px !important;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='17' height='17' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/%3E%3Cpolyline points='16 17 21 12 16 7'/%3E%3Cline x1='21' x2='9' y1='12' y2='12'/%3E%3C/svg%3E");
        }

        /* ---------------- Tombol Utama Biru Gradien ---------------- */
        button[kind="primary"],
        button[kind="primaryFormSubmit"],
        button[data-testid="stBaseButton-primary"],
        button[data-testid="stBaseButton-primaryFormSubmit"],
        button[data-testid="baseButton-primary"],
        button[data-testid="baseButton-primaryFormSubmit"] {
            background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%) !important;
            border: none !important;
            border-radius: 10px !important;
            color: #FFFFFF !important;
            font-weight: 600 !important;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25) !important;
            transition: transform 0.14s ease, box-shadow 0.18s ease !important;
        }
        button[kind="primary"]:hover,
        button[kind="primaryFormSubmit"]:hover,
        button[data-testid="stBaseButton-primary"]:hover,
        button[data-testid="stBaseButton-primaryFormSubmit"]:hover,
        button[data-testid="baseButton-primary"]:hover,
        button[data-testid="baseButton-primaryFormSubmit"]:hover {
            background: linear-gradient(135deg, #1D4ED8 0%, #1E40AF 100%) !important;
            color: #FFFFFF !important;
            transform: translateY(-1px) !important;
            box-shadow: 0 6px 18px rgba(37, 99, 235, 0.35) !important;
        }
        button[kind="primary"] p,
        button[kind="primaryFormSubmit"] p,
        button[data-testid="stBaseButton-primary"] p,
        button[data-testid="stBaseButton-primaryFormSubmit"] p,
        button[data-testid="baseButton-primary"] p,
        button[data-testid="baseButton-primaryFormSubmit"] p {
            color: #FFFFFF !important;
            -webkit-text-fill-color: #FFFFFF !important;
            font-weight: 600 !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
            margin: 0 !important;
        }

        /* ---------------- Tab Login Real Button Kontras Tinggi (Identik Google AI Studio) ---------------- */
        .st-key-login_mode_tabs {
            background: #E2E8F0 !important;
            border: 1px solid #CBD5E1 !important;
            border-radius: 12px !important;
            padding: 5px !important;
            margin-bottom: 14px !important;
        }
        .st-key-login_mode_tabs [data-testid="stHorizontalBlock"] {
            display: flex !important;
            flex-direction: row !important;
            gap: 6px !important;
            flex-wrap: nowrap !important;
            align-items: stretch !important;
        }
        .st-key-login_mode_tabs [data-testid="column"],
        .st-key-login_mode_tabs [data-testid="stColumn"] {
            flex: 1 1 0% !important;
            width: calc(50% - 3px) !important;
            min-width: 0 !important;
        }
        .stApp section.main .st-key-btn_tab_login button[kind="secondary"],
        .stApp section.stMain .st-key-btn_tab_login button[kind="secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_tab_login button[kind="secondary"],
        .stApp section.main .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"],
        .stApp section.stMain .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"],
        .stApp section.main .st-key-btn_tab_register button[kind="secondary"],
        .stApp section.stMain .st-key-btn_tab_register button[kind="secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_tab_register button[kind="secondary"],
        .stApp section.main .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"],
        .stApp section.stMain .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"],
        .stApp section[data-testid="stMain"] .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"],
        .stApp .st-key-btn_tab_login button,
        .stApp .st-key-btn_tab_register button {
            width: 100% !important;
            min-height: 42px !important;
            border-radius: 9px !important;
            padding: 9px 10px !important;
            background: #FFFFFF !important;
            border: 1px solid #CBD5E1 !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            font-weight: 700 !important;
            font-size: 12.5px !important;
            box-shadow: none !important;
            -webkit-appearance: none !important;
            appearance: none !important;
            transition: all 0.16s ease !important;
        }
        .stApp section.main .st-key-btn_tab_login button[kind="secondary"] p,
        .stApp section.stMain .st-key-btn_tab_login button[kind="secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_tab_login button[kind="secondary"] p,
        .stApp section.main .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"] p,
        .stApp section.stMain .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_tab_login button[data-testid="stBaseButton-secondary"] p,
        .stApp section.main .st-key-btn_tab_register button[kind="secondary"] p,
        .stApp section.stMain .st-key-btn_tab_register button[kind="secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_tab_register button[kind="secondary"] p,
        .stApp section.main .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"] p,
        .stApp section.stMain .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"] p,
        .stApp section[data-testid="stMain"] .st-key-btn_tab_register button[data-testid="stBaseButton-secondary"] p,
        .stApp .st-key-btn_tab_login button p,
        .stApp .st-key-btn_tab_register button p {
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            font-weight: 700 !important;
            font-size: 12.5px !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 6px !important;
            margin: 0 !important;
            white-space: nowrap !important;
        }
        .st-key-btn_tab_login button p::before,
        .st-key-btn_tab_register button p::before {
            content: "";
            display: inline-block !important;
            width: 15px !important;
            height: 15px !important;
            flex-shrink: 0 !important;
            background-repeat: no-repeat !important;
            background-size: contain !important;
            background-position: center !important;
        }
        .st-key-btn_tab_login button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%230F172A' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'/%3E%3Cpolyline points='10 17 15 12 10 7'/%3E%3Cline x1='15' x2='3' y1='12' y2='12'/%3E%3C/svg%3E");
        }
        .st-key-btn_tab_register button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%230F172A' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cline x1='19' x2='19' y1='8' y2='14'/%3E%3Cline x1='22' x2='16' y1='11' y2='11'/%3E%3C/svg%3E");
        }

        /* ---------------- Ikon Tombol Masuk & Daftar & Masuk (Laptop & HP) ---------------- */
        .st-key-login_form_wrap button[kind="primaryFormSubmit"] p::before,
        .st-key-login_form_wrap button[data-testid="stBaseButton-primaryFormSubmit"] p::before,
        .st-key-btn_login_submit button p::before,
        .st-key-reg_form_wrap button[kind="primaryFormSubmit"] p::before,
        .st-key-reg_form_wrap button[data-testid="stBaseButton-primaryFormSubmit"] p::before,
        .st-key-btn_register_submit button p::before {
            content: "";
            display: inline-block !important;
            width: 17px !important;
            height: 17px !important;
            flex-shrink: 0 !important;
            background-repeat: no-repeat !important;
            background-size: contain !important;
            background-position: center !important;
        }
        .st-key-login_form_wrap button[kind="primaryFormSubmit"] p::before,
        .st-key-login_form_wrap button[data-testid="stBaseButton-primaryFormSubmit"] p::before,
        .st-key-btn_login_submit button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'/%3E%3Cpolyline points='10 17 15 12 10 7'/%3E%3Cline x1='15' x2='3' y1='12' y2='12'/%3E%3C/svg%3E");
        }
        .st-key-reg_form_wrap button[kind="primaryFormSubmit"] p::before,
        .st-key-reg_form_wrap button[data-testid="stBaseButton-primaryFormSubmit"] p::before,
        .st-key-btn_register_submit button p::before {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cline x1='19' x2='19' y1='8' y2='14'/%3E%3Cline x1='22' x2='16' y1='11' y2='11'/%3E%3C/svg%3E");
        }

        /* ---------------- Kartu Daftar Akun Contoh PIC ---------------- */
        .demo-acc-box {
            margin-top: 16px;
            padding-top: 14px;
            border-top: 1px solid #E2E8F0;
        }
        .demo-acc-title {
            font-size: 12px;
            font-weight: 700;
            color: #334155;
            margin-bottom: 8px;
        }
        .demo-acc-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 8px 11px;
            margin-bottom: 6px;
            border-radius: 10px;
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
        }
        .demo-acc-name {
            font-size: 12px;
            font-weight: 700;
            color: #0F172A;
        }
        .demo-acc-role {
            font-size: 11.5px;
            color: #475569;
            margin-left: 4px;
        }
        .demo-acc-cred {
            font-family: 'IBM Plex Mono', ui-monospace, monospace;
            font-size: 11px;
            font-weight: 600;
            color: #1D4ED8;
            background: #EFF6FF;
            border: 1px solid #BFDBFE;
            padding: 2px 7px;
            border-radius: 6px;
            white-space: nowrap;
        }

        /* ---------------- Ikon Person pada Input Login & Daftar ---------------- */
        input[aria-label="Username"],
        input[placeholder="Masukkan username"],
        input[aria-label="Nama Lengkap"],
        input[placeholder="Contoh: Hendra Saputra"],
        input[aria-label="Username Baru"] {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%232563EB' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 12px center !important;
            background-size: 18px 18px !important;
            padding-right: 40px !important;
        }

        /* ---------------- Hero Banner Full-Colour ---------------- */
        .hse-hero {
            border-radius: 16px;
            padding: 20px 24px;
            margin-bottom: 18px;
            box-shadow: 0 10px 26px rgba(15, 23, 42, 0.14);
            color: #FFFFFF;
        }
        .hse-hero-inner {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .hse-hero-badge {
            width: 58px;
            height: 58px;
            border-radius: 14px;
            background: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 6px 14px rgba(0,0,0,0.16);
            flex-shrink: 0;
        }
        .hse-hero-text { flex: 1; min-width: 0; }
        .hse-hero-title {
            font-size: 23px;
            font-weight: 800;
            letter-spacing: -0.02em;
            line-height: 1.2;
            color: #FFFFFF;
        }
        .hse-hero-sub {
            font-size: 13px;
            color: rgba(255,255,255,0.88);
            margin-top: 3px;
        }
        .hse-hero-icon {
            width: 52px;
            height: 52px;
            border-radius: 14px;
            background: rgba(255,255,255,0.16);
            border: 1px solid rgba(255,255,255,0.22);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

        /* ---------------- Login Banner ---------------- */
        .login-banner {
            background: linear-gradient(135deg, #065F46 0%, #0E7490 55%, #1D4ED8 100%);
            border-radius: 14px;
            padding: 20px 22px;
            margin-bottom: 18px;
            color: #FFFFFF;
            box-shadow: 0 8px 20px rgba(6, 95, 70, 0.22);
        }
        .login-banner-row {
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .login-logo-box {
            width: 56px;
            height: 56px;
            border-radius: 14px;
            background: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            box-shadow: 0 4px 12px rgba(0,0,0,0.18);
        }
        .login-title {
            font-size: 21px;
            font-weight: 800;
            color: #FFFFFF;
            line-height: 1.2;
        }
        .login-sub {
            font-size: 12.5px;
            color: rgba(255,255,255,0.88);
            margin-top: 2px;
        }
        .login-feats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
            margin-top: 14px;
            padding-top: 12px;
            border-top: 1px solid rgba(255,255,255,0.2);
            font-size: 11px;
            color: rgba(255,255,255,0.92);
        }
        .login-feat {
            display: flex;
            align-items: center;
            gap: 6px;
            font-weight: 600;
        }

        /* ---------------- KPI Cards Berwarna ---------------- */
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 14px;
            margin-bottom: 18px;
        }
        @media (max-width: 900px) {
            .kpi-grid { grid-template-columns: repeat(2, 1fr); }
        }
        .kpi-card {
            background: #FFFFFF;
            border-radius: 14px;
            padding: 16px 18px;
            border: 1px solid #E2E8F0;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
        }
        .kpi-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;
        }
        .kpi-label {
            font-size: 12.5px;
            font-weight: 600;
            color: #475569;
        }
        .kpi-ico {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .kpi-val {
            font-family: 'IBM Plex Mono', monospace;
            font-variant-numeric: tabular-nums;
            font-size: 28px;
            font-weight: 700;
            line-height: 1.1;
        }
        .kpi-foot {
            font-size: 11.5px;
            color: #64748B;
            margin-top: 6px;
        }
        .kpi-bar {
            width: 100%;
            height: 6px;
            background: #E2E8F0;
            border-radius: 99px;
            overflow: hidden;
            margin-top: 8px;
        }
        .kpi-bar-fill {
            height: 100%;
            background: linear-gradient(90deg, #10B981, #059669);
            border-radius: 99px;
        }

        /* ---------------- Heading Seksi ---------------- */
        .hse-sec-head {
            display: flex;
            align-items: center;
            gap: 11px;
            margin: 14px 0 10px 0;
        }
        .hse-sec-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .hse-sec-title {
            font-size: 15.5px;
            font-weight: 700;
            color: #0F172A;
            line-height: 1.25;
        }
        .hse-sec-sub {
            font-size: 12px;
            color: #64748B;
        }

        /* ---------------- Glossary & PIC Color Cards ---------------- */
        .gls-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 14px;
            margin-bottom: 18px;
        }
        @media (max-width: 820px) {
            .gls-grid { grid-template-columns: 1fr; }
        }
        .gls-card {
            background: #FFFFFF;
            border-radius: 14px;
            border: 1px solid #E2E8F0;
            padding: 16px 18px;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
            display: flex;
            gap: 14px;
            align-items: flex-start;
        }
        .gls-ico {
            width: 46px;
            height: 46px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .gls-code {
            font-family: 'IBM Plex Mono', monospace;
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.03em;
        }
        .gls-name {
            font-size: 15.5px;
            font-weight: 700;
            color: #0F172A;
            margin-top: 2px;
        }
        .gls-desc {
            font-size: 12.5px;
            color: #475569;
            line-height: 1.5;
            margin-top: 4px;
        }
        .pic-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin-bottom: 18px;
        }
        @media (max-width: 900px) {
            .pic-grid { grid-template-columns: repeat(2, 1fr); }
        }
        .pic-card {
            background: #FFFFFF;
            border-radius: 12px;
            border: 1px solid #E2E8F0;
            padding: 14px 16px;
            box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04);
        }
        .pic-head {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 8px;
        }
        .pic-ico {
            width: 34px;
            height: 34px;
            border-radius: 9px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .pic-title {
            font-family: 'IBM Plex Mono', monospace;
            font-size: 13.5px;
            font-weight: 700;
            color: #0F172A;
        }
        .pic-desc {
            font-size: 12px;
            color: #475569;
            line-height: 1.5;
        }
        .area-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 14px;
            margin-top: 6px;
        }
        @media (max-width: 800px) {
            .area-grid { grid-template-columns: 1fr; }
        }
        .area-card {
            border-radius: 14px;
            padding: 16px 18px;
            color: #FFFFFF;
            box-shadow: 0 8px 18px rgba(15, 23, 42, 0.12);
        }
        .area-title {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 15px;
            font-weight: 700;
            margin-bottom: 6px;
        }
        .area-desc {
            font-size: 12.5px;
            color: rgba(255,255,255,0.9);
            line-height: 1.5;
        }

        /* ---------------- Container Borders & Inputs ---------------- */
        div[data-testid="stVerticalBlockBorderWrapper"] {
            background: #FFFFFF;
            border-radius: 16px !important;
            border-color: #E2E8F0 !important;
            box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05) !important;
        }
        div[data-testid="stDownloadButton"] button {
            background: linear-gradient(135deg, #059669 0%, #0D9488 100%) !important;
            border: none !important;
            color: #FFFFFF !important;
            font-weight: 600 !important;
            border-radius: 10px !important;
        }
        div[data-testid="stDownloadButton"] button p {
            color: #FFFFFF !important;
            -webkit-text-fill-color: #FFFFFF !important;
        }

        /* ---------------- Expander Umum Kontras Tinggi (Mobile & Desktop) ---------------- */
        div[data-testid="stExpander"] details {
            border: 1px solid #CBD5E1 !important;
            border-radius: 12px !important;
            background: #FFFFFF !important;
        }
        div[data-testid="stExpander"] summary {
            background: #F8FAFC !important;
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
            border-radius: 11px !important;
            font-weight: 600 !important;
        }
        div[data-testid="stExpander"] summary * {
            color: #0F172A !important;
            -webkit-text-fill-color: #0F172A !important;
        }

        /* ---------------- Expander Update Laporan Temuan Berwarna ---------------- */
        .st-key-update_report_box div[data-testid="stExpander"] details {
            border: 1px solid #BAE6FD !important;
            border-radius: 14px !important;
            overflow: hidden !important;
            background: #FFFFFF !important;
            box-shadow: 0 6px 18px rgba(14, 116, 144, 0.14) !important;
        }
        .st-key-update_report_box div[data-testid="stExpander"] summary {
            background: linear-gradient(135deg, #0E7490 0%, #0284C7 55%, #2563EB 100%) !important;
            color: #FFFFFF !important;
            -webkit-text-fill-color: #FFFFFF !important;
            padding: 13px 16px !important;
            font-weight: 700 !important;
            border-radius: 13px !important;
            transition: opacity 0.16s ease !important;
        }
        .st-key-update_report_box div[data-testid="stExpander"] summary:hover {
            opacity: 0.95 !important;
        }
        .st-key-update_report_box div[data-testid="stExpander"] summary * {
            color: #FFFFFF !important;
            -webkit-text-fill-color: #FFFFFF !important;
            fill: #FFFFFF !important;
        }
        .st-key-update_report_box div[data-testid="stExpander"] summary p {
            display: inline-flex !important;
            align-items: center !important;
            gap: 9px !important;
            font-size: 14px !important;
            font-weight: 700 !important;
            color: #FFFFFF !important;
            -webkit-text-fill-color: #FFFFFF !important;
            margin: 0 !important;
        }
        .st-key-update_report_box div[data-testid="stExpander"] summary p::before {
            content: "";
            display: inline-block !important;
            width: 18px !important;
            height: 18px !important;
            flex-shrink: 0 !important;
            background-repeat: no-repeat !important;
            background-size: contain !important;
            background-position: center !important;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z'/%3E%3Ccircle cx='12' cy='13' r='3'/%3E%3C/svg%3E");
        }
        .st-key-update_report_box div[data-testid="stExpander"] div[data-testid="stExpanderDetails"] {
            background: #FFFFFF !important;
            padding: 16px !important;
        }

        /* ---------------- Konsistensi Tampilan Laptop, Tablet, Android & iPhone ---------------- */
        @media (max-width: 768px) {
            .block-container {
                padding-left: 0.75rem !important;
                padding-right: 0.75rem !important;
                padding-top: 0.9rem !important;
            }
            .hse-hero {
                padding: 15px 16px !important;
            }
            .hse-hero-title {
                font-size: 18px !important;
            }
            .hse-hero-sub {
                font-size: 12px !important;
            }
            .hse-hero-badge {
                width: 46px !important;
                height: 46px !important;
            }
            .hse-hero-icon {
                width: 42px !important;
                height: 42px !important;
            }
            .login-title {
                font-size: 18px !important;
            }
            .login-feats {
                grid-template-columns: repeat(3, 1fr) !important;
                font-size: 10.5px !important;
                gap: 6px !important;
            }
            div[data-testid="stTabs"] button[role="tab"] {
                padding: 9px 8px !important;
            }
            div[data-testid="stTabs"] button[role="tab"] p {
                font-size: 12px !important;
                gap: 5px !important;
            }
            .kpi-grid {
                grid-template-columns: repeat(2, 1fr) !important;
                gap: 10px !important;
            }
            .kpi-card {
                padding: 13px 14px !important;
            }
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# Halaman Login
# ---------------------------------------------------------------------------
def render_login() -> None:
    _, center, _ = st.columns([0.85, 1.55, 0.85])
    with center:
        with st.container(border=True):
            st.markdown(
                f"""
                <div class="login-banner">
                    <div class="login-banner-row">
                        <div class="login-logo-box">{build_k3_logo_svg(44)}</div>
                        <div>
                            <div class="login-title">Dashboard HSE Real Time</div>
                            <div class="login-sub">Sistem Pelaporan &amp; Pemantauan K3 — WTP &amp; Intake</div>
                        </div>
                    </div>
                    <div class="login-feats">
                        <div class="login-feat">{svg_icon("camera", "#A7F3D0", 14)}<span>Foto Before/After</span></div>
                        <div class="login-feat">{svg_icon("bar_chart", "#BAE6FD", 14)}<span>Grafik Real Time</span></div>
                        <div class="login-feat">{svg_icon("file_sheet", "#FDE68A", 14)}<span>Ekspor Excel</span></div>
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )

            login_mode = st.session_state.get("login_mode", "login")
            active_tab_key = "btn_tab_login" if login_mode == "login" else "btn_tab_register"
            active_tab_svg = (
                "%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'/%3E%3Cpolyline points='10 17 15 12 10 7'/%3E%3Cline x1='15' x2='3' y1='12' y2='12'/%3E%3C/svg%3E"
                if login_mode == "login"
                else "%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cline x1='19' x2='19' y1='8' y2='14'/%3E%3Cline x1='22' x2='16' y1='11' y2='11'/%3E%3C/svg%3E"
            )
            st.markdown(
                f"""
                <style>
                .stApp section.main .st-key-{active_tab_key} button[kind="secondary"],
                .stApp section.stMain .st-key-{active_tab_key} button[kind="secondary"],
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[kind="secondary"],
                .stApp section.main .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"],
                .stApp section.stMain .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"],
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"],
                .stApp section.main .st-key-{active_tab_key} button[kind="secondary"]:hover,
                .stApp section.stMain .st-key-{active_tab_key} button[kind="secondary"]:hover,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[kind="secondary"]:hover,
                .stApp section.main .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"]:hover,
                .stApp section.stMain .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"]:hover,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"]:hover,
                .stApp .st-key-{active_tab_key} button,
                .stApp .st-key-{active_tab_key} button:hover {{
                    background: linear-gradient(135deg, #059669 0%, #0EA5A4 100%) !important;
                    border-color: transparent !important;
                    color: #FFFFFF !important;
                    -webkit-text-fill-color: #FFFFFF !important;
                    box-shadow: 0 5px 14px rgba(5, 150, 105, 0.30) !important;
                }}
                .stApp section.main .st-key-{active_tab_key} button[kind="secondary"] p,
                .stApp section.stMain .st-key-{active_tab_key} button[kind="secondary"] p,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[kind="secondary"] p,
                .stApp section.main .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p,
                .stApp section.stMain .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p,
                .stApp .st-key-{active_tab_key} button p {{
                    color: #FFFFFF !important;
                    -webkit-text-fill-color: #FFFFFF !important;
                }}
                .stApp section.main .st-key-{active_tab_key} button[kind="secondary"] p::before,
                .stApp section.stMain .st-key-{active_tab_key} button[kind="secondary"] p::before,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[kind="secondary"] p::before,
                .stApp section.main .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p::before,
                .stApp section.stMain .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p::before,
                .stApp section[data-testid="stMain"] .st-key-{active_tab_key} button[data-testid="stBaseButton-secondary"] p::before,
                .stApp .st-key-{active_tab_key} button p::before {{
                    background-image: url("data:image/svg+xml,{active_tab_svg}") !important;
                }}
                </style>
                """,
                unsafe_allow_html=True,
            )

            with st.container(key="login_mode_tabs"):
                tc1, tc2 = st.columns(2)
                with tc1:
                    if st.button("Masuk Akun", key="btn_tab_login", use_container_width=True):
                        st.session_state.login_mode = "login"
                        st.rerun()
                with tc2:
                    if st.button("Daftar Akun Baru", key="btn_tab_register", use_container_width=True):
                        st.session_state.login_mode = "register"
                        st.rerun()

            if login_mode == "login":
                with st.container(key="login_form_wrap"):
                    with st.form("login_form"):
                        username = st.text_input("Username", placeholder="Masukkan username")
                        password = st.text_input("Password", type="password", placeholder="Masukkan password")
                        submitted = st.form_submit_button(
                            "Masuk",
                            type="primary",
                            use_container_width=True,
                            key="btn_login_submit",
                        )
                        if submitted:
                            u = username.strip().lower()
                            p = password.strip()
                            found = next(
                                (
                                    a
                                    for a in st.session_state.accounts
                                    if str(a.get("username", "")).strip().lower() == u and verify_password(p, a)
                                ),
                                None,
                            )
                            if found:
                                st.session_state.current_user = sanitize_account(found)
                                if (
                                    found["full_name"] not in st.session_state.personnel
                                    and found["full_name"] not in LEGACY_PERSONNEL
                                ):
                                    add_personnel_data(found["full_name"])
                                    st.session_state.personnel.append(found["full_name"])
                                st.rerun()
                            else:
                                st.error("Username atau password tidak sesuai.")

                demo_rows_html = "".join(
                    f"""
                    <div class="demo-acc-row">
                        <div>
                            <span class="demo-acc-name">{html.escape(a['full_name'])}</span>
                            <span class="demo-acc-role">· {html.escape(a['role'])}</span>
                        </div>
                        <span class="demo-acc-cred">{html.escape(a['username'])} / {html.escape(a['password'])}</span>
                    </div>
                    """
                    for a in DEFAULT_ACCOUNTS
                )
                st.markdown(
                    f"""
                    <div class="demo-acc-box">
                        <div class="demo-acc-title">Akun contoh masing-masing PIC:</div>
                        {demo_rows_html}
                    </div>
                    """,
                    unsafe_allow_html=True,
                )
            else:
                with st.container(key="reg_form_wrap"):
                    with st.form("register_form"):
                        full_name = st.text_input("Nama Lengkap", placeholder="Contoh: Hendra Saputra")
                        role = st.selectbox(
                            "Jabatan / Unit",
                            ["PIC HSE", "PIC Produksi", "PIC MTC", "PIC Laboratorium", "PIC Logistik"],
                        )
                        new_user = st.text_input("Username Baru", placeholder="Masukkan username baru")
                        new_pass = st.text_input("Password Baru", type="password", placeholder="Minimal 6 karakter")
                        reg_btn = st.form_submit_button(
                            "Daftar & Masuk",
                            type="primary",
                            use_container_width=True,
                            key="btn_register_submit",
                        )
                        if reg_btn:
                            u = new_user.strip().lower()
                            if not full_name.strip() or not u or len(new_pass.strip()) < 6:
                                st.error("Lengkapi nama lengkap, username, dan password minimal 6 karakter.")
                            elif any(str(a.get("username", "")).strip().lower() == u for a in st.session_state.accounts):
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
                                    st.session_state.personnel.append(acc["full_name"])
                                st.session_state.current_user = sanitize_account(acc)
                                st.rerun()


# ---------------------------------------------------------------------------
# Halaman Home
# ---------------------------------------------------------------------------
def render_home() -> None:
    render_hero_banner(
        "Dashboard HSE Real Time",
        "Ringkasan pemantauan temuan K3 di area WTP & Intake secara langsung",
        "shield",
        "linear-gradient(135deg, #065F46 0%, #0E7490 58%, #1D4ED8 100%)",
    )

    _, act_col = st.columns([4.2, 1])
    with act_col:
        if st.button("Muat Ulang Data", use_container_width=True):
            st.rerun()

    reports = sort_reports(st.session_state.reports)
    total = len(reports)
    open_c = sum(1 for r in reports if r.get("status") == "Open")
    close_c = sum(1 for r in reports if r.get("status") == "Close")
    wtp_c = sum(1 for r in reports if r.get("lokasi") == "WTP")
    intake_c = sum(1 for r in reports if r.get("lokasi") == "Intake")
    pct = (close_c / total * 100) if total else 0.0

    # 4 KPI Cards Berwarna dengan Ikon Modern & Progress Bar Pemenuhan
    st.markdown(
        f"""
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-top">
                    <span class="kpi-label">Total Temuan</span>
                    <div class="kpi-ico" style="background:linear-gradient(135deg,#2563EB,#3B82F6);">{svg_icon("clipboard","#FFFFFF",19)}</div>
                </div>
                <div class="kpi-val" style="color:#1E3A8A;">{total}</div>
                <div class="kpi-foot">Seluruh laporan terdaftar</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-top">
                    <span class="kpi-label">Status Open</span>
                    <div class="kpi-ico" style="background:linear-gradient(135deg,#D97706,#F59E0B);">{svg_icon("clock","#FFFFFF",19)}</div>
                </div>
                <div class="kpi-val" style="color:#B45309;">{open_c}</div>
                <div class="kpi-foot">Perlu tindak lanjut &amp; foto After</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-top">
                    <span class="kpi-label">Status Close</span>
                    <div class="kpi-ico" style="background:linear-gradient(135deg,#059669,#10B981);">{svg_icon("check_circle","#FFFFFF",19)}</div>
                </div>
                <div class="kpi-val" style="color:#047857;">{close_c}</div>
                <div class="kpi-foot">{pct:.1f}% Pemenuhan K3</div>
                <div class="kpi-bar"><div class="kpi-bar-fill" style="width:{min(pct, 100):.1f}%;"></div></div>
            </div>
            <div class="kpi-card">
                <div class="kpi-top">
                    <span class="kpi-label">WTP / Intake</span>
                    <div class="kpi-ico" style="background:linear-gradient(135deg,#4F46E5,#7C3AED);">{svg_icon("droplets","#FFFFFF",19)}</div>
                </div>
                <div class="kpi-val" style="color:#3730A3;">{wtp_c} / {intake_c}</div>
                <div class="kpi-foot">Sebaran area operasional</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Grafik Status Open (Kuning Muda #FDE047) & Status Close (Hijau Muda #86EFAC)
    col_g1, col_g2 = st.columns(2)
    with col_g1:
        with st.container(border=True):
            render_section_heading(
                "Temuan per Kategori",
                "Status Open (Kuning) & Close (Hijau) tiap kategori K3",
                "bar_chart",
                "#EFF6FF",
                "#2563EB",
            )
            kat_labels = ["UC (IPA)", "UA (IPA)", "UC (Proyek)", "UA (Proyek)", "HK", "OTH"]
            open_vals = [sum(1 for r in reports if r["kategori"] == k and r["status"] == "Open") for k in KATEGORI_OPTIONS]
            close_vals = [sum(1 for r in reports if r["kategori"] == k and r["status"] == "Close") for k in KATEGORI_OPTIONS]
            fig_kat = go.Figure(
                data=[
                    go.Bar(name="Open", x=kat_labels, y=open_vals, marker_color="#FDE047"),
                    go.Bar(name="Close", x=kat_labels, y=close_vals, marker_color="#86EFAC"),
                ]
            )
            fig_kat.update_layout(
                barmode="stack",
                height=290,
                paper_bgcolor="rgba(0,0,0,0)",
                plot_bgcolor="rgba(0,0,0,0)",
                margin=dict(l=8, r=8, t=12, b=16),
                yaxis=dict(dtick=1, gridcolor="#E2E8F0"),
                legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
                font=dict(family="Plus Jakarta Sans, sans-serif", size=11, color="#334155"),
            )
            st.plotly_chart(fig_kat, use_container_width=True, config={"displayModeBar": False})

    with col_g2:
        with st.container(border=True):
            render_section_heading(
                "Distribusi Temuan per PIC",
                "Jumlah temuan berdasarkan unit penanggung jawab",
                "pie_chart",
                "#ECFDF5",
                "#059669",
            )
            pic_open = [sum(1 for r in reports if r["pic"] == p and r["status"] == "Open") for p in PIC_OPTIONS]
            pic_close = [sum(1 for r in reports if r["pic"] == p and r["status"] == "Close") for p in PIC_OPTIONS]
            fig_pic = go.Figure(
                data=[
                    go.Bar(name="Open", x=PIC_OPTIONS, y=pic_open, marker_color="#FDE047"),
                    go.Bar(name="Close", x=PIC_OPTIONS, y=pic_close, marker_color="#86EFAC"),
                ]
            )
            fig_pic.update_layout(
                barmode="stack",
                height=290,
                paper_bgcolor="rgba(0,0,0,0)",
                plot_bgcolor="rgba(0,0,0,0)",
                margin=dict(l=8, r=8, t=12, b=16),
                yaxis=dict(dtick=1, gridcolor="#E2E8F0"),
                legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
                font=dict(family="Plus Jakarta Sans, sans-serif", size=11, color="#334155"),
            )
            st.plotly_chart(fig_pic, use_container_width=True, config={"displayModeBar": False})

    # Filter & Daftar Data
    with st.container(border=True):
        render_section_heading(
            "Daftar Data Laporan Temuan Yang Sudah diupload",
            "Gunakan pencarian atau filter untuk menemukan temuan dengan cepat",
            "search",
            "#EEF2FF",
            "#4F46E5",
        )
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

        rows_html = []
        for no, r in filtered:
            lok = str(r.get("lokasi", "-"))
            if r.get("lokasi_deskripsi"):
                lok = f"{lok} ({r['lokasi_deskripsi']})"
            status_val = str(r.get("status", "Open"))
            badge_html = (
                f'<span class="hse-badge-close">{html.escape(status_val)}</span>'
                if status_val == "Close"
                else f'<span class="hse-badge-open">{html.escape(status_val)}</span>'
            )
            rows_html.append(
                f"<tr>"
                f"<td style='text-align:center;font-weight:600;white-space:nowrap;'>{no}</td>"
                f"<td style='font-weight:600;white-space:nowrap;'>{html.escape(str(r.get('nama_user', '-')))}</td>"
                f"<td style='white-space:nowrap;'>{html.escape(format_tgl(r.get('tanggal')))}</td>"
                f"<td style='min-width:340px;max-width:520px;white-space:normal;'>{html.escape(str(r.get('deskripsi', '-')))}</td>"
                f"<td style='text-align:center;white-space:nowrap;'>{'Ada' if r.get('foto_before_b64') else '-'}</td>"
                f"<td style='text-align:center;white-space:nowrap;'>{'Ada' if r.get('foto_after_b64') else '-'}</td>"
                f"<td style='white-space:nowrap;'>{html.escape(str(r.get('kategori', '-')))}</td>"
                f"<td style='white-space:nowrap;min-width:220px;'>{html.escape(lok)}</td>"
                f"<td style='text-align:center;white-space:nowrap;'>{badge_html}</td>"
                f"<td style='font-weight:600;white-space:nowrap;'>{html.escape(str(r.get('pic', '-')))}</td>"
                f"<td style='white-space:nowrap;'>{html.escape(format_tgl(r.get('tanggal_rencana')))}</td>"
                f"<td style='white-space:nowrap;'>{html.escape(format_tgl(r.get('due_date')))}</td>"
                f"<td style='white-space:nowrap;min-width:200px;'>{html.escape(str(r.get('keterangan') or '-'))}</td>"
                f"</tr>"
            )
        st.markdown(
            f"""
            <div class="hse-table-wrap">
                <table class="hse-table">
                    <thead>
                        <tr>
                            <th style="text-align:center;">No</th>
                            <th>Nama User</th>
                            <th>Tanggal</th>
                            <th>Deskripsi</th>
                            <th style="text-align:center;">Foto Before</th>
                            <th style="text-align:center;">Foto After</th>
                            <th>Kategori</th>
                            <th>Lokasi</th>
                            <th style="text-align:center;">Status</th>
                            <th>PIC</th>
                            <th>Tanggal Rencana</th>
                            <th>Due Date</th>
                            <th>Keterangan</th>
                        </tr>
                    </thead>
                    <tbody>{''.join(rows_html)}</tbody>
                </table>
            </div>
            """,
            unsafe_allow_html=True,
        )

    # Kelola / Edit Laporan Terpilih
    render_section_heading(
        "Update Laporan Temuan",
        "Pilih laporan untuk melihat foto, mengubah status, memperbarui PIC, atau menghapus temuan",
        "edit",
        "#EFF6FF",
        "#1D4ED8",
    )
    with st.container(key="update_report_box"):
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

            with b2:
                with st.container(key="btn_delete_report"):
                    if st.button("Hapus Laporan", use_container_width=True):
                        delete_report_data(sel["id"])
                        st.success("Laporan telah dihapus.")
                        st.rerun()


# ---------------------------------------------------------------------------
# Halaman Input Laporan
# ---------------------------------------------------------------------------
def render_input() -> None:
    render_hero_banner(
        "Input Laporan HSE",
        "Dokumentasikan temuan lapangan, foto Before/After, dan unduh rekap Excel",
        "file_text",
        "linear-gradient(135deg, #1E3A8A 0%, #0284C7 55%, #059669 100%)",
    )
    current = st.session_state.current_user
    personnel_opts = _order_personnel(st.session_state.personnel)

    # Langkah 1: Foto Before & After
    with st.container(border=True):
        render_section_heading(
            "1. Upload Photo Temuan (Before & After)",
            "Ambil langsung dari kamera HP / webcam atau unggah dari galeri",
            "camera",
            "#EFF6FF",
            "#2563EB",
        )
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
                st.info("Belum ada foto Before.")
        with pv2:
            st.caption("Preview Foto After")
            if st.session_state.draft_after:
                st.image(b64_to_bytes(st.session_state.draft_after), use_container_width=True)
                if st.button("Hapus Foto After"):
                    st.session_state.draft_after = None
                    st.rerun()
            else:
                st.info("Belum ada foto After.")

    # Langkah 2: Formulir Temuan
    with st.container(border=True):
        render_section_heading(
            "2. Tabel Formulir Input Temuan",
            "Lengkapi informasi pelapor, lokasi, kategori, PIC, dan jadwal tindak lanjut",
            "clipboard",
            "#ECFDF5",
            "#059669",
        )
        if st.session_state.pop("input_save_success", False):
            st.success("Laporan temuan berhasil disimpan!")
        if added_msg := st.session_state.pop("added_person_msg", ""):
            st.success(added_msg)

        form_v = st.session_state.get("input_form_version", 0)
        pending_user = st.session_state.pop("pending_nama_user", None)
        default_user_idx = (
            personnel_opts.index(pending_user)
            if pending_user in personnel_opts
            else 0
        )

        fc1, fc2 = st.columns(2)
        nama_user = fc1.selectbox(
            "Nama User",
            personnel_opts,
            index=default_user_idx,
            key=f"inp_nama_user_{form_v}",
        )
        with fc1:
            with st.expander("+ Tambah Nama User Baru ke Drop-down"):
                new_person = st.text_input(
                    "Nama personil baru",
                    label_visibility="collapsed",
                    placeholder="Ketik nama personil...",
                    key=f"inp_new_person_{form_v}",
                )
                if st.button("Tambah Nama", use_container_width=True, key=f"btn_add_person_{form_v}"):
                    cleaned = new_person.strip()
                    if not cleaned:
                        st.warning("Ketik nama personil terlebih dahulu.")
                    elif cleaned in st.session_state.personnel:
                        st.info(f"Nama '{cleaned}' sudah ada di drop-down.")
                    else:
                        add_personnel_data(cleaned)
                        st.session_state.personnel.append(cleaned)
                        st.session_state["pending_nama_user"] = cleaned
                        st.session_state["added_person_msg"] = f"Nama '{cleaned}' ditambahkan ke drop-down."
                        st.rerun()

        tanggal = fc2.date_input("Tanggal", value=date.today(), key=f"inp_tanggal_{form_v}")

        tpl_desc = st.selectbox(
            "Template Deskripsi Cepat (Opsional)",
            [""] + DESKRIPSI_TEMPLATES,
            format_func=lambda x: "-- Pilih template (opsional) --" if x == "" else x,
            key=f"inp_tpl_desc_{form_v}",
        )
        deskripsi = st.text_area(
            "Deskripsi Temuan",
            placeholder="Jelaskan temuan lapangan secara jelas...",
            key=f"inp_desc_{form_v}",
        )

        fc3, fc4 = st.columns(2)
        kategori = fc3.selectbox("Kategori", KATEGORI_OPTIONS, key=f"inp_kategori_{form_v}")
        lokasi = fc4.selectbox("Lokasi", LOKASI_OPTIONS, key=f"inp_lokasi_{form_v}")
        lokasi_deskripsi = st.text_input(
            "Deskripsi Lokasi (Manual)",
            placeholder="Misal: Ruang pompa No. 3, jalur inspeksi clarifier...",
            key=f"inp_lokasi_desc_{form_v}",
        )

        fc5, fc6, fc7, fc8 = st.columns(4)
        status = fc5.selectbox("Status", STATUS_OPTIONS, key=f"inp_status_{form_v}")
        pic = fc6.selectbox("PIC", PIC_OPTIONS, key=f"inp_pic_{form_v}")
        tanggal_rencana = fc7.date_input("Tanggal Rencana", value=None, key=f"inp_tgl_rencana_{form_v}")
        due_date = fc8.date_input("Due Date", value=None, key=f"inp_due_date_{form_v}")

        tpl_ket = st.selectbox(
            "Template Keterangan Cepat (Opsional)",
            [""] + KETERANGAN_TEMPLATES,
            format_func=lambda x: "-- Pilih keterangan (opsional) --" if x == "" else x,
            key=f"inp_tpl_ket_{form_v}",
        )
        keterangan = st.text_input(
            "Keterangan",
            placeholder="Catatan tambahan bila diperlukan...",
            key=f"inp_ket_{form_v}",
        )

        if st.button(
            "Simpan Laporan Temuan",
            type="primary",
            use_container_width=True,
            key=f"btn_submit_report_{form_v}",
        ):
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
                st.session_state["input_form_version"] = form_v + 1
                st.session_state["input_save_success"] = True
                st.rerun()

    # Langkah 3: Ekspor Excel
    with st.container(border=True):
        render_section_heading(
            "3. Download Laporan (Excel)",
            "File .xlsx lengkap dengan foto Before/After terpusat dan rumus % Pemenuhan otomatis",
            "file_sheet",
            "#FEF3C7",
            "#D97706",
        )
        if st.session_state.reports:
            excel_bytes = build_excel_bytes(st.session_state.reports)
            st.download_button(
                label=f"Download Laporan Excel (.xlsx) — {len(st.session_state.reports)} data",
                data=excel_bytes,
                file_name=f"Laporan_HSE_RealTime_{date.today().isoformat()}.xlsx",
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                use_container_width=True,
            )
        else:
            st.caption("Belum ada laporan untuk diunduh.")


# ---------------------------------------------------------------------------
# Halaman Istilah - Istilah HSE
# ---------------------------------------------------------------------------
def render_glossary() -> None:
    render_hero_banner(
        "Istilah - Istilah HSE",
        "Panduan visual kode temuan K3, unit penanggung jawab (PIC), dan cakupan area",
        "book_open",
        "linear-gradient(135deg, #312E81 0%, #0F766E 65%, #059669 100%)",
    )

    render_section_heading(
        "Daftar Kode & Pengertian Temuan HSE",
        "Referensi cepat klasifikasi kondisi, tindakan, kebersihan, dan temuan lainnya",
        "shield",
        "#EEF2FF",
        "#4F46E5",
    )

    gls_styles = {
        "UC": ("alert_triangle", "linear-gradient(135deg,#DC2626,#F97316)", "#DC2626"),
        "UA": ("user_alert", "linear-gradient(135deg,#D97706,#EAB308)", "#B45309"),
        "HK": ("sparkles", "linear-gradient(135deg,#059669,#10B981)", "#047857"),
        "OTH": ("layers", "linear-gradient(135deg,#2563EB,#06B6D4)", "#1D4ED8"),
    }
    gls_html = '<div class="gls-grid">'
    for item in HSE_GLOSSARY:
        icon_name, bg, code_col = gls_styles.get(item["Kode"], ("shield", "#2563EB", "#2563EB"))
        gls_html += (
            f'<div class="gls-card">'
            f'  <div class="gls-ico" style="background:{bg};">{svg_icon(icon_name,"#FFFFFF",22)}</div>'
            f'  <div>'
            f'    <div class="gls-code" style="color:{code_col};">KODE {html.escape(item["Kode"])}</div>'
            f'    <div class="gls-name">{html.escape(item["Kepanjangan"])}</div>'
            f'    <div class="gls-desc">{html.escape(item["Pengertian"])}</div>'
            f'  </div>'
            f'</div>'
        )
    gls_html += "</div>"
    st.markdown(gls_html, unsafe_allow_html=True)

    render_section_heading(
        "Daftar Unit PIC (Penanggung Jawab)",
        "Pembagian tugas tindak lanjut sesuai fungsi kerja masing-masing unit",
        "users",
        "#ECFDF5",
        "#059669",
    )

    pic_styles = {
        "HSE": ("shield", "linear-gradient(135deg,#059669,#10B981)"),
        "MTC": ("wrench", "linear-gradient(135deg,#2563EB,#3B82F6)"),
        "Produksi": ("factory", "linear-gradient(135deg,#D97706,#F59E0B)"),
        "Laboratorium": ("flask", "linear-gradient(135deg,#7C3AED,#A855F7)"),
        "Logistik": ("truck", "linear-gradient(135deg,#0891B2,#06B6D4)"),
        "HOSS": ("users", "linear-gradient(135deg,#E11D48,#F43F5E)"),
    }
    pic_html = '<div class="pic-grid">'
    for p in PIC_OPTIONS:
        ico, bg = pic_styles.get(p, ("shield", "#059669"))
        pic_html += (
            f'<div class="pic-card">'
            f'  <div class="pic-head">'
            f'    <div class="pic-ico" style="background:{bg};">{svg_icon(ico,"#FFFFFF",17)}</div>'
            f'    <div class="pic-title">{html.escape(p)}</div>'
            f'  </div>'
            f'  <div class="pic-desc">{html.escape(PIC_DESCRIPTIONS[p])}</div>'
            f'</div>'
        )
    pic_html += "</div>"
    st.markdown(pic_html, unsafe_allow_html=True)

    render_section_heading(
        "Cakupan Area & Aturan % Pemenuhan",
        "Wilayah operasional yang dipantau dalam pelaporan K3",
        "map_pin",
        "#FEF3C7",
        "#D97706",
    )
    st.markdown(
        f"""
        <div class="area-grid">
            <div class="area-card" style="background:linear-gradient(135deg,#0E7490,#2563EB);">
                <div class="area-title">{svg_icon("droplets","#FFFFFF",19)}<span>WTP (Water Treatment Plant)</span></div>
                <div class="area-desc">Mencakup bak sedimentasi/clarifier, filtrasi, dosing bahan kimia, ruang pompa distribusi, laboratorium, serta jalur inspeksi proyek.</div>
            </div>
            <div class="area-card" style="background:linear-gradient(135deg,#065F46,#0D9488);">
                <div class="area-title">{svg_icon("calendar","#FFFFFF",19)}<span>Intake &amp; Perhitungan Pemenuhan</span></div>
                <div class="area-desc">Area pengambilan air baku, rumah pompa intake, screening, dan panel kelistrikan. Pada file Excel, % Pemenuhan dihitung otomatis dari jumlah status Close dibagi Total Temuan.</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_footer() -> None:
    st.markdown(
        """
        <div style="text-align:center;font-size:12px;color:#64748B;margin-top:18px;margin-bottom:10px;padding-top:12px;border-top:1px solid #E2E8F0;">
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
    initials = "".join(part[0].upper() for part in user["full_name"].split()[:2]) or "U"
    active_menu = st.session_state.get("active_menu", "Home")
    if active_menu not in ("Home", "Input Laporan", "Istilah - Istilah HSE"):
        active_menu = "Home"
        st.session_state.active_menu = active_menu

    open_count = sum(1 for r in st.session_state.reports if r.get("status") == "Open")
    menu_key_map = {
        "Home": "nav_home",
        "Input Laporan": "nav_input",
        "Istilah - Istilah HSE": "nav_glossary",
    }
    active_key = menu_key_map[active_menu]
    badge_color = "#ECFDF5" if active_menu == "Home" else "#FCD34D"
    badge_css = (
        f"""
        section[data-testid="stSidebar"] .st-key-nav_home button p::after {{
            content: "{open_count} Open";
            margin-left: auto;
            font-family: 'IBM Plex Mono', ui-monospace, monospace;
            font-size: 11px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            color: {badge_color};
        }}
        """
        if open_count > 0
        else ""
    )

    st.markdown(
        f"""
        <style>
        section[data-testid="stSidebar"] .st-key-{active_key} button,
        section[data-testid="stSidebar"] .st-key-{active_key} button:hover {{
            background: linear-gradient(90deg, #059669 0%, #0EA5A4 100%) !important;
            border-color: rgba(255,255,255,0.14) !important;
            color: #FFFFFF !important;
            box-shadow: 0 10px 22px rgba(2, 44, 34, 0.42) !important;
        }}
        {badge_css}
        </style>
        """,
        unsafe_allow_html=True,
    )

    with st.sidebar:
        render_brand_header("WTP & Intake", size=34, dark_text=False)
        st.markdown('<div class="sb-menu-label">Menu Utama</div>', unsafe_allow_html=True)

        if st.button("Home", key="nav_home", use_container_width=True):
            st.session_state.active_menu = "Home"
            st.rerun()
        if st.button("Input Laporan", key="nav_input", use_container_width=True):
            st.session_state.active_menu = "Input Laporan"
            st.rerun()
        if st.button("Istilah - Istilah HSE", key="nav_glossary", use_container_width=True):
            st.session_state.active_menu = "Istilah - Istilah HSE"
            st.rerun()

        st.divider()
        st.markdown(
            f"""
            <div class="sb-profile-card">
                <div class="sb-avatar">{html.escape(initials)}</div>
                <div style="min-width:0;">
                    <div class="sb-name">{html.escape(user['full_name'])}</div>
                    <div class="sb-role">{html.escape(user['role'])} · @{html.escape(user['username'])}</div>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        if st.button("Logout", key="sidebar_logout", use_container_width=True):
            st.session_state.current_user = None
            st.session_state.active_menu = "Home"
            st.rerun()

    if active_menu == "Home":
        render_home()
    elif active_menu == "Input Laporan":
        render_input()
    else:
        render_glossary()

    render_footer()


if __name__ == "__main__":
    main()
