#!/usr/bin/env bash
cd "$(dirname "$0")"
trap 'trap - EXIT INT TERM; kill 0' EXIT INT TERM
(cd backend && npm run dev) &
(cd frontend && npm run dev) &
wait
