"""Read the current DSH OpenCode Go limits without storing the API key."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import json
import math
import os
import sys
import time

import requests
import yaml

BEIJING = timezone(timedelta(hours=8))
URL = "https://opencode.ai/zen/go/v1/usage"
WINDOWS = {"rolling": "5 小时", "weekly": "每周", "monthly": "每月"}
ATTEMPTS = 3
BACKOFF = (0.6, 1.5)
TIMEOUT = (4, 8)


def read_key():
    candidates = []
    env_key = os.environ.get("OPENCODE_API_KEY", "")
    if env_key:
        candidates.append(env_key)
    path = Path.home() / ".dsh" / ".credentials.yaml"
    if path.is_file():
        try:
            candidates.append(yaml.safe_load(path.read_text(encoding="utf-8-sig"))["refs"]["OPENCODE_API_KEY"])
        except Exception:
            pass
    for key in candidates:
        if isinstance(key, str) and key.startswith("oc_") and key.isprintable():
            return key.strip()
    raise ValueError()


def extract(payload):
    result = {}
    for name in WINDOWS:
        window = payload["usage"][name]
        percent = window["percent"]
        if type(percent) not in (int, float) or not math.isfinite(percent) or percent < 0:
            raise ValueError()
        when = datetime.fromisoformat(window["resetsAt"].replace("Z", "+00:00"))
        if when.tzinfo is None or window["status"] not in ("ok", "rate-limited"):
            raise ValueError()
        result[name] = dict(used=percent, remaining=max(0, 100-percent),
                            reset=when.astimezone(BEIJING).isoformat(), status=window["status"])
    return result


def query():
    try:
        key = read_key()
    except Exception:
        return {"error": "无法读取 OpenCode Go 凭据，请设置 OPENCODE_API_KEY 或检查 DSH 凭据配置。"}
    last_error = "额度接口请求失败"
    attempts = 0
    for index in range(ATTEMPTS):
        attempts = index + 1
        delay = BACKOFF[min(index, len(BACKOFF) - 1)]
        try:
            response = requests.get(URL, headers={"Authorization": "Bearer " + key},
                                    timeout=TIMEOUT, allow_redirects=False)
            code = response.status_code
            if code == 200:
                try:
                    usage = extract(response.json())
                except Exception:
                    last_error = "官方返回的额度数据不完整或格式已变化。"
                else:
                    return {"usage": usage,
                            "checked": datetime.now(BEIJING).isoformat(timespec="seconds"),
                            "attempts": attempts}
            elif code in (401, 403):
                reason = {401: "凭据未通过认证", 403: "无权查看额度"}[code]
                return {"error": f"{reason}，HTTP {code}", "attempts": attempts}
            elif code == 429 or 500 <= code <= 599:
                reason = "查询过于频繁" if code == 429 else "额度接口请求失败"
                last_error = f"{reason}，HTTP {code}"
                if code == 429:
                    try:
                        retry_after = float(response.headers.get("Retry-After") or 0)
                    except (TypeError, ValueError):
                        retry_after = 0
                    delay = max(delay, min(retry_after, 2.0))
            else:
                return {"error": f"额度接口请求失败，HTTP {code}", "attempts": attempts}
        except requests.RequestException:
            last_error = "无法连接官方额度接口或响应无效。"
        except Exception:
            last_error = "官方返回的额度数据不完整或格式已变化。"
        if index < ATTEMPTS - 1:
            time.sleep(delay)
    return {"error": last_error, "attempts": attempts}


def main():
    data = query()
    if "--json" in sys.argv:
        print(json.dumps(data, ensure_ascii=True))
    elif "error" in data:
        print(data["error"])
    else:
        print("OpenCode Go · 北京时间", data["checked"][:19].replace("T", " "))
        for name, label in WINDOWS.items():
            row = data["usage"][name]
            reset = row["reset"][:19].replace("T", " ")
            status = "正常" if row["status"] == "ok" else "已限额"
            print(f"{label}  已用 {row['used']}%  剩余 {row['remaining']}%  重置 {reset}  {status}")
    return int("error" in data)


if __name__ == "__main__":
    sys.exit(main())
