#!/usr/bin/env bash
#
# run.sh — starts the backend ("back") and frontend ("front") each in
# their own named window/pane, so you don't have to open two terminals
# by hand.
#
# Strategy, in order of preference:
#   1. tmux        -> one session "chat-app" with two named windows,
#                     "back" and "front". Works on macOS, Linux, and
#                     over SSH. Attaches automatically.
#   2. macOS        -> opens two Terminal.app windows via AppleScript,
#                     each titled "back" / "front".
#   3. Linux GUI    -> opens two gnome-terminal / xterm windows titled
#                     "back" / "front".
#   4. Fallback     -> runs both in this terminal as background jobs,
#                     with every log line prefixed [back]/[front] so
#                     they're still easy to tell apart.
#
# Usage:
#   ./run.sh            # start both
#   Ctrl+C (fallback)   # stops both in fallback mode
#   tmux kill-session -t chat-app   # stops both in tmux mode

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$SCRIPT_DIR/server"
CLIENT_DIR="$SCRIPT_DIR/client"
SESSION="chat-app"

BACK_CMD="cd '$SERVER_DIR' && npm run dev"
FRONT_CMD="cd '$CLIENT_DIR' && npm run dev"

# --- 1. tmux ---------------------------------------------------------
if command -v tmux >/dev/null 2>&1; then
  if tmux has-session -t "$SESSION" 2>/dev/null; then
    echo "A '$SESSION' tmux session is already running. Attaching..."
    exec tmux attach-session -t "$SESSION"
  fi

  echo "Starting backend + frontend in tmux (session: $SESSION)..."
  tmux new-session -d -s "$SESSION" -n back "bash -lc \"$BACK_CMD\""
  tmux new-window -t "$SESSION" -n front "bash -lc \"$FRONT_CMD\""
  tmux select-window -t "$SESSION:front"

  echo "Backend window:  back   (http://localhost:4000)"
  echo "Frontend window: front  (http://localhost:5173)"
  echo "Switch windows with Ctrl+b then n/p, or Ctrl+b then a window number."
  echo "Stop everything with: tmux kill-session -t $SESSION"
  exec tmux attach-session -t "$SESSION"
fi

# --- 2. macOS Terminal.app -------------------------------------------
if [[ "$(uname)" == "Darwin" ]] && command -v osascript >/dev/null 2>&1; then
  echo "tmux not found — opening two macOS Terminal windows instead."

  osascript <<EOF
tell application "Terminal"
  set backWindow to do script "cd '$SERVER_DIR' && printf '\\\\033]0;back\\\\007' && npm run dev"
  set frontWindow to do script "cd '$CLIENT_DIR' && printf '\\\\033]0;front\\\\007' && npm run dev"
  activate
end tell
EOF

  echo "Backend window:  back   (http://localhost:4000)"
  echo "Frontend window: front  (http://localhost:5173)"
  exit 0
fi

# --- 3. Linux GUI terminal --------------------------------------------
if command -v gnome-terminal >/dev/null 2>&1; then
  echo "tmux not found — opening two gnome-terminal windows instead."
  gnome-terminal --title="back"  -- bash -lc "$BACK_CMD; exec bash"
  gnome-terminal --title="front" -- bash -lc "$FRONT_CMD; exec bash"
  echo "Backend window:  back   (http://localhost:4000)"
  echo "Frontend window: front  (http://localhost:5173)"
  exit 0
fi

if command -v xterm >/dev/null 2>&1; then
  echo "tmux/gnome-terminal not found — opening two xterm windows instead."
  xterm -T "back"  -e bash -lc "$BACK_CMD; exec bash" &
  xterm -T "front" -e bash -lc "$FRONT_CMD; exec bash" &
  echo "Backend window:  back   (http://localhost:4000)"
  echo "Frontend window: front  (http://localhost:5173)"
  exit 0
fi

# --- 4. Fallback: one terminal, prefixed background jobs -------------
echo "No tmux or GUI terminal found — running both here instead."
echo "Backend logs are prefixed [back], frontend logs are prefixed [front]."
echo "Press Ctrl+C to stop both."
echo

cleanup() {
  echo
  echo "Stopping back and front..."
  kill "$BACK_PID" "$FRONT_PID" 2>/dev/null
  wait "$BACK_PID" "$FRONT_PID" 2>/dev/null
  exit 0
}
trap cleanup INT TERM

( cd "$SERVER_DIR" && npm run dev 2>&1 | sed -u 's/^/[back] /' ) &
BACK_PID=$!

( cd "$CLIENT_DIR" && npm run dev 2>&1 | sed -u 's/^/[front] /' ) &
FRONT_PID=$!

wait "$BACK_PID" "$FRONT_PID"
