#!/usr/bin/env bash
# 啟用 job control，讓每個背景服務各自擁有獨立的 Process Group
set -m
cd "$(dirname "$0")"

BACKEND_PID=""
FRONTEND_PID=""
CLEANING_UP=0
STOP_REQUESTED=0
EXIT_CODE=0

# 檢查程序是否仍在執行（同時排除已結束但尚未 wait 回收的 Zombie 狀態）
is_process_alive() {
  local pid="$1"
  local state
  state="$(ps -o stat= -p "$pid" 2>/dev/null | tr -d '[:space:]')"
  [ -n "$state" ] && [ "${state#Z}" = "$state" ]
}

# 停止單一服務的整個 Process Group，並等待其結束以釋放 Port
stop_process_group() {
  local pgid="$1"
  local waited=0

  if [ -z "$pgid" ]; then
    return
  fi

  kill -TERM -- "-$pgid" 2>/dev/null || true

  # 最多等待 3 秒讓子程序優雅結束
  while [ "$waited" -lt 15 ]; do
    if ! is_process_alive "$pgid"; then
      break
    fi
    sleep 0.2
    waited=$((waited + 1))
  done

  if is_process_alive "$pgid"; then
    kill -KILL -- "-$pgid" 2>/dev/null || true
  fi
}

# 統一清理流程（防重複執行，不影響 PostgreSQL Container 或其他無關程序）
cleanup() {
  if [ "$CLEANING_UP" -eq 1 ]; then
    return
  fi
  CLEANING_UP=1
  trap - EXIT INT TERM

  stop_process_group "$BACKEND_PID"
  stop_process_group "$FRONTEND_PID"

  [ -n "$BACKEND_PID" ] && wait "$BACKEND_PID" 2>/dev/null || true
  [ -n "$FRONTEND_PID" ] && wait "$FRONTEND_PID" 2>/dev/null || true
}

on_signal() {
  STOP_REQUESTED=1
  echo ""
  echo "收到中斷訊號，正在停止前後端服務..."
  cleanup
  exit 0
}

trap on_signal INT TERM
trap cleanup EXIT

(cd backend && npm run dev) &
BACKEND_PID=$!

(cd frontend && npm run dev) &
FRONTEND_PID=$!

# 監控兩個服務存活狀態（相容 macOS Bash 3.2，不依賴 wait -n）
while true; do
  if ! is_process_alive "$BACKEND_PID"; then
    wait "$BACKEND_PID" 2>/dev/null
    BACKEND_STATUS=$?
    if [ "$STOP_REQUESTED" -eq 0 ]; then
      echo "錯誤：Backend 異常結束（exit code: ${BACKEND_STATUS}），正在自動停止 Frontend..." >&2
      EXIT_CODE=$BACKEND_STATUS
      [ "$EXIT_CODE" -eq 0 ] && EXIT_CODE=1
    fi
    break
  fi

  if ! is_process_alive "$FRONTEND_PID"; then
    wait "$FRONTEND_PID" 2>/dev/null
    FRONTEND_STATUS=$?
    if [ "$STOP_REQUESTED" -eq 0 ]; then
      echo "錯誤：Frontend 異常結束（exit code: ${FRONTEND_STATUS}），正在自動停止 Backend..." >&2
      EXIT_CODE=$FRONTEND_STATUS
      [ "$EXIT_CODE" -eq 0 ] && EXIT_CODE=1
    fi
    break
  fi

  sleep 0.5
done

cleanup
exit "$EXIT_CODE"
