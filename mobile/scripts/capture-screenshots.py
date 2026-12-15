"""
Captures a screenshot of every screen in all four themes from a running emulator or phone.

It needs: an emulator/phone with the DEBUG app installed, Metro running (adb reverse tcp:8081),
and `adb` reachable. It sets the theme by editing the app's own SQLite file (debug builds only),
then taps through the app using the accessibility tree, so it tests the real navigation too.

Usage:  python scripts/capture-screenshots.py <adb path> <output folder>
"""
import re
import sqlite3
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ADB, OUT = sys.argv[1], Path(sys.argv[2])
PKG = 'com.readlexia.app'
THEMES = ['light', 'dark', 'beige', 'high_contrast']
OUT.mkdir(parents=True, exist_ok=True)


def adb(*args, input_bytes=None):
    return subprocess.run([ADB, *args], input=input_bytes, capture_output=True, check=True).stdout


def set_state(theme, onboarding_done):
    """Writes the theme (and the onboarding flag) into the app's database while the app is stopped."""
    adb('shell', 'am', 'force-stop', PKG)
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / 'readlexia.sqlite'
        for suffix in ('', '-wal', '-shm'):
            data = subprocess.run(
                [ADB, 'exec-out', 'run-as', PKG, 'cat', f'databases/readlexia.sqlite{suffix}'],
                capture_output=True,
            ).stdout
            if data:
                (Path(tmp) / f'readlexia.sqlite{suffix}').write_bytes(data)
        con = sqlite3.connect(db_path)
        con.execute('UPDATE reading_settings SET background_theme = ? WHERE user_id IS NULL', (theme,))
        if onboarding_done:
            con.execute(
                "INSERT INTO app_meta (key, value, updated_at) VALUES ('onboarding_done', 'true', '2026-01-01T00:00:00.000Z') "
                "ON CONFLICT (key) DO UPDATE SET value = 'true'"
            )
        else:
            con.execute("DELETE FROM app_meta WHERE key = 'onboarding_done'")
        con.commit()
        con.execute('PRAGMA wal_checkpoint(TRUNCATE)')
        con.close()
        adb('shell', 'run-as', PKG, 'rm', '-f', 'databases/readlexia.sqlite-wal', 'databases/readlexia.sqlite-shm')
        adb('exec-in', 'run-as', PKG, 'sh', '-c', 'cat > databases/readlexia.sqlite', input_bytes=db_path.read_bytes())


def launch():
    adb('shell', 'am', 'start', '-n', f'{PKG}/.MainActivity')
    time.sleep(7)


def shot(name):
    (OUT / f'{name}.png').write_bytes(adb('exec-out', 'screencap', '-p'))
    print('saved', name)


def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
    xml = adb('exec-out', 'cat', '/sdcard/ui.xml').decode('utf8', 'replace')
    return ET.fromstring(xml[xml.index('<'):]).iter('node')


def tap_text(text):
    """Taps the first element whose text or accessibility label starts with `text`."""
    for node in nodes():
        label = node.get('text') or node.get('content-desc') or ''
        if label.startswith(text) and node.get('clickable') == 'true' or (label.startswith(text) and node.get('bounds')):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.get('bounds')))
            adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
            time.sleep(1.4)
            return
    raise RuntimeError(f'Nothing on screen starts with "{text}"')


def back():
    adb('shell', 'input', 'keyevent', '4')
    time.sleep(1.2)


def scroll_down():
    adb('shell', 'input', 'swipe', '540', '1800', '540', '600', '400')
    time.sleep(1)


for theme in THEMES:
    print('==', theme)
    set_state(theme, onboarding_done=False)
    launch()
    shot(f'{theme}_01_onboarding_1')
    tap_text('Next')
    shot(f'{theme}_02_onboarding_2')
    tap_text('Next')
    shot(f'{theme}_03_onboarding_3')

    set_state(theme, onboarding_done=True)
    launch()
    shot(f'{theme}_04_home')
    tap_text('Library tab')
    shot(f'{theme}_05_library')
    tap_text('Practice tab')
    shot(f'{theme}_06_practice')
    tap_text('Continue')
    shot(f'{theme}_07_practice_continue')
    tap_text('Settings tab')
    shot(f'{theme}_08_settings')
    tap_text('Reading settings')
    shot(f'{theme}_09_reading_settings_top')
    scroll_down()
    shot(f'{theme}_10_reading_settings_middle')
    scroll_down()
    shot(f'{theme}_11_reading_settings_bottom')
    back()
    for index, (row, name) in enumerate(
        [('Help guide', 'help'), ('Send feedback', 'feedback'), ('Account', 'account'), ('About and licences', 'about'), ('Engine check', 'engine_check')],
        start=12,
    ):
        tap_text(row)
        shot(f'{theme}_{index}_{name}')
        back()
print('done')
