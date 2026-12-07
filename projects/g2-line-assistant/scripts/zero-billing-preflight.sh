#!/usr/bin/env bash
# Local / SSH-host preflight for NT$0 constraints.
# Does NOT read Oracle billing. Fails closed on obvious paid-path env flags.

set -euo pipefail

fail=0
warn=0

ok() { printf 'OK  %s\n' "$*"; }
bad() { printf 'FAIL %s\n' "$*"; fail=1; }
maybe() { printf 'WARN %s\n' "$*"; warn=1; }

echo "=== G2 LINE Assistant zero-billing preflight ==="
echo "time: $(date -u +%Y-%m-%dT%H:%M:%SZ)"

if [[ -n "${FLY_API_TOKEN:-}" ]]; then
  bad "FLY_API_TOKEN is set — Fly.io has PAYG overrun risk; unset before continuing"
else
  ok "FLY_API_TOKEN unset"
fi

if [[ -n "${RENDER_API_KEY:-}" ]]; then
  maybe "RENDER_API_KEY is set — Render Free sleeps; not valid as always-on LINE host"
else
  ok "RENDER_API_KEY unset"
fi

if [[ "${ALLOW_PAID_HOST:-}" == "1" ]]; then
  bad "ALLOW_PAID_HOST=1 — paid hosts are forbidden for this project"
else
  ok "ALLOW_PAID_HOST not enabled"
fi

if [[ -n "${BEEPER_BASE_URL:-}" ]]; then
  case "${BEEPER_BASE_URL}" in
    http://localhost*|http://127.0.0.1*|https://*)
      ok "BEEPER_BASE_URL present (${BEEPER_BASE_URL%%/*}//…)"
      ;;
    *)
      maybe "BEEPER_BASE_URL unusual: prefer https:// for remote Phase 1"
      ;;
  esac
else
  maybe "BEEPER_BASE_URL unset — set after Server HTTPS is ready"
fi

if [[ -n "${BEEPER_ACCESS_TOKEN:-}" ]]; then
  ok "BEEPER_ACCESS_TOKEN is set (value not printed)"
else
  maybe "BEEPER_ACCESS_TOKEN unset — required for phase1-beeper-smoke.mjs"
fi

if command -v beeper >/dev/null 2>&1; then
  ok "beeper CLI on PATH: $(command -v beeper)"
  beeper version 2>/dev/null || maybe "beeper version failed"
else
  maybe "beeper CLI not on PATH (install on the Always Free host)"
fi

arch="$(uname -m 2>/dev/null || echo unknown)"
ok "CPU arch: ${arch}"
case "${arch}" in
  aarch64|arm64)
    maybe "ARM host: use official beeper setup --server (do not assume x86-only docker images)"
    ;;
  x86_64|amd64)
    ok "x86_64 host — community x86 docker recipes may apply, CLI still preferred"
    ;;
esac

echo
echo "Manual Oracle Console checks (human):"
echo "  [ ] Instance shows Always Free-eligible"
echo "  [ ] Budget alert configured near \$0"
echo "  [ ] Cost Analysis shows \$0 for this project resources"
echo "  [ ] No paid shape / no auto-upgrade intent"
echo "  [ ] Beeper Free only (no Plus)"
echo

if [[ "${fail}" -ne 0 ]]; then
  echo "PREFLIGHT FAILED — fix FAIL items before provisioning further."
  exit 1
fi

echo "PREFLIGHT PASSED (local checks only). Complete manual Console checklist."
exit 0
