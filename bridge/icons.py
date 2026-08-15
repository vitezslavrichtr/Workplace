"""
Optional executable-icon extraction.

Purely a nicety: when pywin32 and Pillow are present the widget shows real app
icons, otherwise it falls back to generated initials. Nothing here may raise to
the caller — every failure returns None.
"""

import base64
import io

ICON_SIZE = 32

try:
    import win32gui
    import win32ui
    from PIL import Image
    AVAILABLE = True
except Exception:  # pragma: no cover - optional extra
    AVAILABLE = False


def icon_data_uri(exe_path, size=ICON_SIZE):
    """Return a `data:image/png;base64,...` icon for an executable, or None."""
    if not AVAILABLE or not exe_path:
        return None

    large = small = None
    try:
        large, small = win32gui.ExtractIconEx(exe_path, 0)
    except Exception:
        return None

    handles = (large or []) + (small or [])
    if not handles:
        return None

    handle = handles[0]
    screen_dc = None
    bitmap = None
    try:
        screen_dc = win32ui.CreateDCFromHandle(win32gui.GetDC(0))
        mem_dc = screen_dc.CreateCompatibleDC()
        bitmap = win32ui.CreateBitmap()
        bitmap.CreateCompatibleBitmap(screen_dc, size, size)
        mem_dc.SelectObject(bitmap)
        # DrawIconEx composites onto the (black) bitmap; the widget background is
        # dark, so a black matte reads correctly without alpha handling.
        win32gui.DrawIconEx(mem_dc.GetSafeHdc(), 0, 0, handle, size, size, 0, None, 0x0003)

        bits = bitmap.GetBitmapBits(True)
        image = Image.frombuffer("RGBA", (size, size), bits, "raw", "BGRA", 0, 1)

        buffer = io.BytesIO()
        image.save(buffer, format="PNG", optimize=True)
        encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
        return "data:image/png;base64," + encoded
    except Exception:
        return None
    finally:
        for h in handles:
            try:
                win32gui.DestroyIcon(h)
            except Exception:
                pass
        try:
            if bitmap is not None:
                win32gui.DeleteObject(bitmap.GetHandle())
        except Exception:
            pass
        try:
            if screen_dc is not None:
                screen_dc.DeleteDC()
        except Exception:
            pass
