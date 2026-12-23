#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo "正在關閉前後端服務..."
  if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
  echo "已關閉所有服務。"
}

trap cleanup EXIT INT TERM

echo "啟動 Backend (npm run dev)..."
(cd "$ROOT_DIR/backend" && npm run dev) &
BACKEND_PID=$!

echo "啟動 Frontend (npm run dev)..."
(cd "$ROOT_DIR/frontend" && npm run dev) &
FRONTEND_PID=$!

echo "前後端已啟動（Backend PID: $BACKEND_PID, Frontend PID: $FRONTEND_PID）。按 Ctrl + C 一併停止。"
wait
