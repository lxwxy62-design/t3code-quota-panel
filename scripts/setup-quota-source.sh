#!/usr/bin/env bash
set -euo pipefail

PORT=48673
INSTALL_DSH_SKILL=0
UNINSTALL=0

usage() {
  cat <<'EOF'
Usage: setup-quota-source.sh [--port PORT] [--install-dsh-skill] [--uninstall]

Installs or removes the T3 Quota Panel loopback collector as a user-level background service
(LaunchAgent on macOS, systemd --user unit on Linux). Preserves relays.json and history on uninstall.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)
      PORT="${2:?--port requires a value}"
      shift 2
      ;;
    --install-dsh-skill)
      INSTALL_DSH_SKILL=1
      shift
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      printf 'Unknown argument: %s\n' "$1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
HOME_DIR="${HOME}/.t3/dsh-go-quota"
ROUTE_FILE="${HOME_DIR}/route"
RELAYS_FILE="${HOME_DIR}/relays.json"
OS_NAME="$(uname -s)"

PLIST_LABEL="com.t3code.quota-source"
PLIST_PATH="${HOME}/Library/LaunchAgents/${PLIST_LABEL}.plist"
UNIT_NAME="t3-quota-source.service"
UNIT_PATH="${HOME}/.config/systemd/user/${UNIT_NAME}"

if [[ "${UNINSTALL}" -eq 1 ]]; then
  if [[ "${OS_NAME}" == "Darwin" ]]; then
    if [[ -f "${PLIST_PATH}" ]]; then
      launchctl bootout "gui/$(id -u)" "${PLIST_PATH}" >/dev/null 2>&1 || true
      rm -f "${PLIST_PATH}"
      printf 'Removed LaunchAgent: %s\n' "${PLIST_PATH}"
    fi
  elif [[ "${OS_NAME}" == "Linux" ]]; then
    if command -v systemctl >/dev/null 2>&1; then
      systemctl --user disable --now "${UNIT_NAME}" >/dev/null 2>&1 || true
      rm -f "${UNIT_PATH}"
      systemctl --user daemon-reload >/dev/null 2>&1 || true
      printf 'Removed systemd user unit: %s\n' "${UNIT_PATH}"
    fi
  else
    printf 'Unsupported OS: %s\n' "${OS_NAME}" >&2
    exit 1
  fi
  printf 'User data preserved at %s\n' "${HOME_DIR}"
  exit 0
fi

PYTHON_BIN="$(command -v python3 || true)"
if [[ -z "${PYTHON_BIN}" ]]; then
  printf 'python3 is required but not found in PATH.\n' >&2
  exit 1
fi

mkdir -p "${HOME_DIR}"
cp -f "${ROOT_DIR}/all_quota_source.py" "${HOME_DIR}/all_quota_source.py"

if [[ ! -f "${ROUTE_FILE}" ]]; then
  TOKEN="$("${PYTHON_BIN}" -c 'import secrets; print(secrets.token_urlsafe(36), end="")')"
  (umask 077 && printf '%s' "${TOKEN}" > "${ROUTE_FILE}")
fi
chmod 600 "${ROUTE_FILE}"
if [[ -f "${RELAYS_FILE}" ]]; then
  chmod 600 "${RELAYS_FILE}"
fi

if [[ "${INSTALL_DSH_SKILL}" -eq 1 ]]; then
  SKILL_TARGET="${HOME}/.dsh/skills/dsh-go-quota"
  mkdir -p "${SKILL_TARGET}/scripts"
  cp -f "${ROOT_DIR}/skills/dsh-go-quota/SKILL.md" "${SKILL_TARGET}/SKILL.md"
  cp -f "${ROOT_DIR}/skills/dsh-go-quota/scripts/quota.py" "${SKILL_TARGET}/scripts/quota.py"
  printf 'Installed DSH skill to %s\n' "${SKILL_TARGET}"
fi

if [[ "${OS_NAME}" == "Darwin" ]]; then
  mkdir -p "$(dirname "${PLIST_PATH}")"
  cat > "${PLIST_PATH}" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${PYTHON_BIN}</string>
    <string>-B</string>
    <string>${HOME_DIR}/all_quota_source.py</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${HOME_DIR}/collector.out.log</string>
  <key>StandardErrorPath</key>
  <string>${HOME_DIR}/collector.err.log</string>
</dict>
</plist>
EOF
  launchctl bootout "gui/$(id -u)" "${PLIST_PATH}" >/dev/null 2>&1 || true
  launchctl bootstrap "gui/$(id -u)" "${PLIST_PATH}"
  printf 'Started LaunchAgent: %s\n' "${PLIST_LABEL}"
elif [[ "${OS_NAME}" == "Linux" ]]; then
  if ! command -v systemctl >/dev/null 2>&1; then
    printf 'systemctl not found; run "%s -B %s/all_quota_source.py" manually.\n' "${PYTHON_BIN}" "${HOME_DIR}" >&2
    exit 1
  fi
  mkdir -p "$(dirname "${UNIT_PATH}")"
  cat > "${UNIT_PATH}" <<EOF
[Unit]
Description=T3 Quota Panel loopback collector
After=network.target

[Service]
Type=simple
ExecStart=${PYTHON_BIN} -B ${HOME_DIR}/all_quota_source.py
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
EOF
  systemctl --user daemon-reload
  systemctl --user enable --now "${UNIT_NAME}"
  printf 'Started systemd user unit: %s\n' "${UNIT_NAME}"
else
  printf 'Unsupported OS: %s (use setup-quota-source.ps1 on Windows)\n' "${OS_NAME}" >&2
  exit 1
fi

ROUTE="$(tr -d '[:space:]' < "${ROUTE_FILE}")"
printf '\nLocal quota source installed.\n'
printf 'URL: http://127.0.0.1:%s/quota/%s\n' "${PORT}" "${ROUTE}"
printf 'Open T3 Code -> Settings -> Usage limit sources -> Add an HTTP quota source,\n'
printf "label it 'DSH - OpenCode Go' and paste the URL above (leave bearer token empty).\n"
printf 'Status file: %s/status.json\n' "${HOME_DIR}"
