#!/usr/bin/env python3
"""
Process watchdog for the Earth Crypto bot.

Every run (cron):
  - If a bot.py process is running, do nothing and exit.
  - If not, start bot.py in the background and message the owner on Telegram.

It does not check the domain or the port.
"""
import fcntl
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime

from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BOT_SCRIPT = os.path.join(BASE_DIR, 'bot.py')
LOCK_FILE = os.path.join(BASE_DIR, '.bot.lock')
LOG_FILE = os.path.join(BASE_DIR, 'bot.log')
COOLDOWN_FILE = os.path.join(BASE_DIR, '.watchdog_last_start')
COOLDOWN_SECONDS = 120  # don't start again within 2 minutes (avoids crash loops)

load_dotenv(os.path.join(BASE_DIR, '.env'))
TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
OWNER_ID = os.getenv('OWNER_USER_ID')


def log(msg):
    print(f"{datetime.now():%Y-%m-%d %H:%M:%S} [watchdog] {msg}", flush=True)


def bot_process_pids():
    """PIDs of running processes whose command is this project's bot.py."""
    pids = []
    me = os.getpid()
    for entry in os.listdir('/proc'):
        if not entry.isdigit() or int(entry) == me:
            continue
        try:
            with open(f'/proc/{entry}/cmdline', 'rb') as f:
                args = [a.decode(errors='ignore') for a in f.read().split(b'\0') if a]
            if len(args) < 2 or os.path.basename(args[1]) != 'bot.py':
                continue
            cwd = os.readlink(f'/proc/{entry}/cwd')
            script = os.path.abspath(os.path.join(cwd, args[1]))
            if script == BOT_SCRIPT:
                pids.append(int(entry))
        except OSError:
            continue  # process exited or not readable
    return pids


def lock_held_by_live_process():
    """True if .bot.lock is flock-ed by another process (bot running under Passenger)."""
    if not os.path.exists(LOCK_FILE):
        return False
    try:
        fh = open(LOCK_FILE, 'r+')
    except OSError:
        return False
    try:
        fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
        return False  # we got the lock, so nobody holds it
    except OSError:
        return True   # someone holds it
    finally:
        fh.close()


def notify_owner(text):
    if not TOKEN or not OWNER_ID:
        log("Owner notification skipped: TELEGRAM_BOT_TOKEN or OWNER_USER_ID missing.")
        return
    data = urllib.parse.urlencode({
        'chat_id': OWNER_ID,
        'text': text,
        'parse_mode': 'HTML',
    }).encode()
    try:
        req = urllib.request.Request(
            f"https://api.telegram.org/bot{TOKEN}/sendMessage", data=data)
        with urllib.request.urlopen(req, timeout=15) as r:
            r.read()
    except Exception as e:
        log(f"Owner notification failed: {e}")


def recently_started():
    try:
        return time.time() - os.path.getmtime(COOLDOWN_FILE) < COOLDOWN_SECONDS
    except OSError:
        return False


def start_bot():
    with open(COOLDOWN_FILE, 'w') as f:
        f.write(str(time.time()))
    with open(LOG_FILE, 'a') as out:
        out.write(f"\n--- watchdog start {datetime.now():%Y-%m-%d %H:%M:%S} ---\n")
        proc = subprocess.Popen(
            [sys.executable, BOT_SCRIPT],
            cwd=BASE_DIR,
            stdout=out,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            start_new_session=True,
            close_fds=True,
        )
    return proc.pid


def main():
    pids = bot_process_pids()
    if pids:
        log(f"OK - bot running (PID {', '.join(map(str, pids))}). Nothing to do.")
        return 0

    if lock_held_by_live_process():
        log("OK - bot lock is held by a live process (Passenger). Nothing to do.")
        return 0

    log("Bot is NOT running.")
    if recently_started():
        log(f"Started less than {COOLDOWN_SECONDS}s ago; waiting to avoid a crash loop.")
        return 1

    pid = start_bot()
    log(f"Started bot.py with PID {pid}.")
    time.sleep(10)

    if bot_process_pids():
        notify_owner(
            f"⚠️ <b>Bot was down and has been restarted</b>\n"
            f"🕐 {datetime.now():%Y-%m-%d %H:%M:%S}\n"
            f"🔢 PID: {pid}"
        )
        log("Restart confirmed; owner notified.")
        return 0

    notify_owner(
        f"❌ <b>Bot was down and the restart failed</b>\n"
        f"🕐 {datetime.now():%Y-%m-%d %H:%M:%S}\n"
        f"Check bot.log on the server."
    )
    log("Restart failed; owner notified. Check bot.log.")
    return 1


if __name__ == '__main__':
    sys.exit(main())