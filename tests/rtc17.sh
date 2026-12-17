set -e
python tests/signaling_local.py >/tmp/s17 2>&1 &
python tests/loopback.py >/tmp/l17 2>&1 &
python -m http.server 8701 --bind 127.0.0.1 >/tmp/h17 2>&1 &
trap 'kill $(jobs -p) 2>/dev/null || true' EXIT
sleep 1
export CHROME=/tmp/chromium
SIZE=15 python tests/network17.py
