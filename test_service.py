import unittest
import json
import tempfile
from pathlib import Path
import sys
_HERE = str(Path(__file__).resolve().parent)
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)
from unittest.mock import patch
import all_quota_source as q
from legacy import install
import quota_cli as cli
import time

class Service(unittest.TestCase):
    def setUp(self):
        d=tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        for module in (q,cli):
            ctx=patch.object(module,"ROOT",Path(d.name))
            ctx.start()
            self.addCleanup(ctx.stop)
        cp_ctx=patch.object(q,"_fetch_copilot_windows",return_value=(None,"","none"))
        cp_ctx.start()
        self.addCleanup(cp_ctx.stop)
        q._reset_runtime_state()

    def test_numeric(self):
        for bad in (None,False,"",float("nan"),float("inf"),-1):
            self.assertIsNone(q._norm_pct(bad))
        self.assertEqual(q._norm_pct(0),0)
        self.assertIsNone(q._fetch_dsh_windows(lambda:{"usage":{"rolling":{}}})[0])
        doc=dict(accounts=[dict(driver="codex",limits=dict(windows=[{"kind":"weekly"}]))])
        with patch.object(q.subprocess,"run",return_value=q.subprocess.CompletedProcess([],0,json.dumps(doc))):
            self.assertFalse(q._fetch_t3_limits()[1])

    def test_cache_and_backoff(self):
        def source():
            return dict(usage={"weekly":{"used":0}})
        with patch.object(q,"_fetch_t3_limits",return_value=([],[],"ok")), \
             patch.object(q,"_fetch_dsh_relays",return_value=([],"none")):
            for _ in range(6):q._refresh_once(source)
            self.assertEqual(q._delay,300)
            self.assertEqual(json.loads(q._cached_body)["accounts"][0]["windows"][0]["usedPercent"],0)
            q._refresh_once(lambda:dict(usage={"weekly":{"used":2}}))
            self.assertEqual(q._delay,60)
            q._refresh_once(None)
            self.assertIsNone(q._cached_body)
            self.assertTrue((q.ROOT/"failures.log").exists())
            report=json.loads((q.ROOT/"failures.log").read_text(encoding="utf8").splitlines()[-1])
            self.assertIn("missing_quota_py",report["detail"])
            self.assertLessEqual(q._delay,30)
        self.assertEqual(cli.read("status.json",{})["sources"],[])

    def test_relay_balance_and_safety(self):
        pool_wins=q._parse_relay_balance("workbuddy-local","WorkBuddy",{"code":True,"data":{"total_granted":5054.0,"total_used":0.0,"total_available":5054.0,"pool_available":True}})
        self.assertEqual(pool_wins[0]["label"],"余额 5054")
        self.assertEqual(pool_wins[0]["usedPercent"],0.0)
        cap_wins=q._parse_relay_balance("oneapi","OneAPI",{"code":True,"data":{"total_granted":100,"total_used":35,"total_available":65}})
        self.assertEqual(cap_wins[0]["label"],"额度 65/100")
        self.assertEqual(cap_wins[0]["usedPercent"],35.0)
        self.assertTrue(q._is_safe_relay_url("http://127.0.0.1:7864/v1"))
        self.assertTrue(q._is_safe_relay_url("https://api.example.com/v1"))
        self.assertFalse(q._is_safe_relay_url("http://evil.example.com/v1"))
        payload=q._build_payload(None,[],[],[{"slug":"workbuddy-local","label":"WorkBuddy","windows":pool_wins}])
        self.assertEqual(payload["accounts"][0]["id"],"dsh-relay-workbuddy-local")
        self.assertEqual(payload["accounts"][0]["label"],"DSH · WorkBuddy")

    def test_multi_protocol_relays_and_burn(self):
        or_res=q._parse_credits_balance("openrouter","OpenRouter",{"data":{"total_credits":25,"total_usage":5}})
        self.assertEqual(or_res["windows"][0]["label"],"额度 $20/$25")
        self.assertEqual(or_res["windows"][0]["usedPercent"],20.0)
        rik_res=q._parse_credits_balance("rikka","Rikka",{"credits":12.5},"$")
        self.assertEqual(rik_res["windows"][0]["label"],"余额 $12.5")
        self.assertEqual(rik_res["balance_num"],12.5)
        ds_res=q._parse_deepseek_balance("ds","DeepSeek",{"is_available":True,"balance_infos":[{"currency":"CNY","total_balance":"18.60"}]})
        self.assertEqual(ds_res["windows"][0]["label"],"余额 ¥18.6")
        sf_res=q._parse_siliconflow_balance("sf","SiliconFlow",{"code":20000,"data":{"totalBalance":"42.0"}})
        self.assertEqual(sf_res["windows"][0]["label"],"余额 ¥42")
        ms_res=q._parse_moonshot_balance("kimi","Kimi",{"code":0,"data":{"available_balance":9.5}})
        self.assertEqual(ms_res["windows"][0]["label"],"余额 ¥9.5")
        # relays.json only resolves apiKeyEnv and ignores plaintext apiKey
        (q.ROOT/"relays.json").write_text(json.dumps([
            {"id":"or","label":"OpenRouter","baseURL":"https://openrouter.ai/api/v1","apiKeyEnv":"TEST_OR_KEY"},
            {"id":"bad","label":"Bad","baseURL":"https://api.example.com/v1","apiKey":"sk-plain-ignored"},
            {"id":"insecure","label":"No","baseURL":"http://evil.example.com/v1","apiKeyEnv":"TEST_OR_KEY"},
        ]),encoding="utf8")
        with patch.object(q,"_resolve_env_value",side_effect=lambda k:"ok_tok" if k=="TEST_OR_KEY" else ""):
            loaded=q._load_user_relays()
        self.assertEqual([r["slug"] for r in loaded],["or"])
        self.assertEqual(loaded[0]["protocol"],"openrouter")
        # Real Beijing-day burn tracking: spent <= 0 never fabricates burn
        base_ts=1798502400  # 2026-12-29 08:00:00 CST (same Beijing day)
        r1=[{"slug":"wb","label":"WorkBuddy","windows":[q._make_window("w","other","余额 5054",0)],"balance_num":5054.0,"unit":""}]
        q._annotate_relay_burn(base_ts,r1)
        self.assertEqual(r1[0]["windows"][0]["label"],"余额 5054")
        r2=[{"slug":"wb","label":"WorkBuddy","windows":[q._make_window("w","other","余额 5042",0)],"balance_num":5042.0,"unit":""}]
        q._annotate_relay_burn(base_ts+600,r2)
        self.assertEqual(r2[0]["windows"][0]["label"],"余额 5042 · 今日-12")
        # Next check with balance unchanged/higher should not fabricate burn
        r3=[{"slug":"wb","label":"WorkBuddy","windows":[q._make_window("w","other","余额 5100",0)],"balance_num":5100.0,"unit":""}]
        q._annotate_relay_burn(base_ts+1200,r3)
        self.assertEqual(r3[0]["windows"][0]["label"],"余额 5100")

    def test_dsh_failure_detail(self):
        wins,status=q._fetch_dsh_windows(lambda:{"error":"查询过于频繁，HTTP 429","attempts":3})
        self.assertIsNone(wins)
        self.assertEqual(status,"dsh_unavailable")
        self.assertIn("429",q._last_dsh_detail)
        self.assertIn("attempts=3",q._last_dsh_detail)
        wins,status=q._fetch_dsh_windows(lambda:(_ for _ in ()).throw(TimeoutError("slow")))
        self.assertIsNone(wins)
        self.assertIn("TimeoutError",q._last_dsh_detail)

    def test_dsh_retry_script(self):
        script=Path.home()/".dsh/skills/dsh-go-quota/scripts/quota.py"
        if not script.is_file():
            self.skipTest("dsh-go-quota script not installed on this machine")
        import importlib.util
        from types import SimpleNamespace
        spec=importlib.util.spec_from_file_location("dsh_quota_retry_test",script)
        mod=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        payload={"usage":{
            "rolling":{"percent":2,"resetsAt":"2026-12-29T17:00:00+08:00","status":"ok"},
            "weekly":{"percent":3,"resetsAt":"2027-01-04T08:00:00+08:00","status":"ok"},
            "monthly":{"percent":12,"resetsAt":"2027-01-15T16:00:00+08:00","status":"ok"},
        }}
        calls=[]
        class Response:
            def __init__(self,code,body=None,headers=None):
                self.status_code=code
                self._body=body
                self.headers=headers or {}
            def json(self): return self._body
        def fake_get(*args,**kwargs):
            calls.append(1)
            if len(calls)==1: return Response(503)
            return Response(200,payload)
        with patch.object(mod,"read_key",return_value="oc_test"), \
             patch.object(mod.requests,"get",side_effect=fake_get), \
             patch.object(mod.time,"sleep",lambda s:None):
            out=mod.query()
        self.assertEqual(out["attempts"],2)
        self.assertEqual(out["usage"]["rolling"]["used"],2)
        calls.clear()
        with patch.object(mod,"read_key",return_value="oc_test"), \
             patch.object(mod.requests,"get",side_effect=lambda *a,**k:(calls.append(1) or Response(401))), \
             patch.object(mod.time,"sleep",lambda s:None):
            out=mod.query()
        self.assertEqual(len(calls),1)
        self.assertIn("HTTP 401",out["error"])
        calls.clear()
        with patch.object(mod,"read_key",return_value="oc_test"), \
             patch.object(mod.requests,"get",side_effect=lambda *a,**k:(calls.append(1) or Response(429,headers={"Retry-After":"0"}))), \
             patch.object(mod.time,"sleep",lambda s:None):
            out=mod.query()
        self.assertEqual(len(calls),3)
        self.assertIn("HTTP 429",out["error"])

    def test_samples(self):
        now=int(time.time())
        w=dict(id="weekly",usedPercent=10)
        q.history(now-610000,[w])
        q.history(now-300,[w])
        q.history(now,[dict(w,usedPercent=12)])
        row=cli.summary("7d")["windows"]["dsh-go/weekly"]
        self.assertEqual((row["samples"],row["peak"]),(2,12))

    def test_manual_refresh_throttle_and_headers(self):
        import urllib.error, urllib.request
        calls = []
        def fake_refresh(_query, **_kw):
            calls.append(1)
            with q._cache_lock:
                q._cached_body = json.dumps({"version": 1, "accounts": [], "n": len(calls)}).encode("utf-8")
        q._last_manual_refresh = 0.0
        q._cached_body = b'{"version":1,"accounts":[],"n":0}'
        with patch.object(q, "ROUTE", "/quota/testroute1234"), \
             patch.object(q, "_refresh_once", side_effect=fake_refresh), \
             patch.object(q, "_load_dsh_query", return_value=None), \
             patch.object(q, "PORT", 0):
            srv = q.LocalServer(("127.0.0.1", 0), q.Handler)
            port = srv.server_address[1]
            with patch.object(q, "PORT", port):
                import threading
                th = threading.Thread(target=srv.serve_forever, daemon=True)
                th.start()
                try:
                    # Origin header must be rejected with 404
                    req_origin = urllib.request.Request(
                        f"http://127.0.0.1:{port}/quota/testroute1234?fresh=1",
                        headers={"Host": f"127.0.0.1:{port}", "Origin": "http://evil.local"},
                    )
                    with self.assertRaises(urllib.error.HTTPError) as ctx:
                        urllib.request.urlopen(req_origin, timeout=3)
                    self.assertEqual(ctx.exception.code, 404)
                    self.assertEqual(len(calls), 0)

                    # First fresh=1 triggers immediate refresh
                    req_fresh = urllib.request.Request(
                        f"http://127.0.0.1:{port}/quota/testroute1234?fresh=1",
                        headers={"Host": f"127.0.0.1:{port}"},
                    )
                    with urllib.request.urlopen(req_fresh, timeout=3) as resp:
                        self.assertEqual(resp.status, 200)
                        self.assertEqual(json.loads(resp.read())["n"], 1)
                    self.assertEqual(len(calls), 1)

                    # Second fresh=1 inside 10s cooldown returns cached 200 without re-refreshing
                    with urllib.request.urlopen(req_fresh, timeout=3) as resp:
                        self.assertEqual(resp.status, 200)
                        self.assertEqual(json.loads(resp.read())["n"], 1)
                    self.assertEqual(len(calls), 1)

                    # Normal GET works without refreshing
                    req_norm = urllib.request.Request(
                        f"http://127.0.0.1:{port}/quota/testroute1234",
                        headers={"Host": f"127.0.0.1:{port}"},
                    )
                    with urllib.request.urlopen(req_norm, timeout=3) as resp:
                        self.assertEqual(resp.status, 200)
                    self.assertEqual(len(calls), 1)
                finally:
                    srv.shutdown()
                    srv.server_close()

    def test_antigravity_3p_zero_preserved(self):
        doc = {
            "accounts": [{
                "driver": "antigravity",
                "limits": {
                    "checkedAt": "2026-12-29T13:58:00Z",
                    "windows": [
                        {"id": "gemini-5h", "kind": "session", "label": "Session", "usedPercent": 31.2, "windowDurationMins": 300, "resetsAt": "2026-12-29T15:32:07Z"},
                        {"id": "gemini-weekly", "kind": "weekly", "label": "Weekly", "usedPercent": 7.9, "windowDurationMins": 10080, "resetsAt": "2027-01-05T10:32:07Z"},
                        {"id": "3p-5h", "kind": "session", "label": "Claude and GPT session", "usedPercent": 0, "windowDurationMins": 300, "resetsAt": None},
                        {"id": "3p-weekly", "kind": "weekly", "label": "Claude and GPT weekly", "usedPercent": 0, "windowDurationMins": 10080, "resetsAt": None},
                    ],
                },
            }]
        }
        with patch.object(q, "_resolve_t3_install", return_value=(Path("fake-t3"), Path("fake-bin.mjs"), None, "t3x")), \
             patch.object(q.subprocess, "run", return_value=q.subprocess.CompletedProcess([], 0, json.dumps(doc))):
            ag, cx, status = q._fetch_t3_limits()
        self.assertEqual(status, "ok")
        self.assertEqual(cx, [])
        ids = [w["id"] for w in ag]
        self.assertEqual(ids, ["agy_5h", "agy_weekly", "agy_3p_5h", "agy_3p_weekly"])
        payload = q._build_payload(None, ag, cx, [])
        cx_view = next(a for a in payload["accounts"] if a["id"] == "dsh-agy")
        self.assertIn("dsh_agy_3p_5h", [w["id"] for w in cx_view["windows"]])
        self.assertIn("dsh_agy_3p_weekly", [w["id"] for w in cx_view["windows"]])

    def test_transient_stale_fallback_and_atomic_io(self):
        # Corrupted samples.json must never crash _safe_read_json / history
        (q.ROOT / "samples.json").write_text("{corrupt", encoding="utf-8")
        self.assertEqual(q._safe_read_json(q.ROOT / "samples.json", []), [])
        with patch.object(q, "_fetch_t3_limits", return_value=([q._make_window("agy_5h", "session", "5 小时", 20)], [q._make_window("codex_primary", "weekly", "每周", 12)], "ok")), \
             patch.object(q, "_fetch_dsh_relays", return_value=([], "none")):
            q._refresh_once(lambda: {"usage": {"weekly": {"used": 5}}})
        self.assertEqual(cli.read("status.json", {})["result"], "ok")
        # Transient DSH 429 & T3 timeout should keep serving last-good within TTL and record staleFallback
        with patch.object(q, "_fetch_t3_limits", return_value=([], [], "t3_err:TimeoutExpired")), \
             patch.object(q, "_fetch_dsh_relays", return_value=([], "none")):
            q._refresh_once(lambda: {"error": "HTTP 429"})
        st = cli.read("status.json", {})
        self.assertIn("dsh-go", st.get("staleFallback", []))
        self.assertIn("antigravity", st.get("staleFallback", []))
        self.assertIn("codex", st.get("staleFallback", []))
        payload = json.loads(q._cached_body.decode("utf-8"))
        self.assertTrue(payload["accounts"])

    def test_multi_profile_relay_merge_and_concurrent_fetch(self):
        fake_home = q.ROOT / "home"
        desk_dir = fake_home / ".dsh" / "profiles" / "desktop"
        acp_dir = fake_home / ".dsh" / "profiles" / "acp"
        desk_dir.mkdir(parents=True)
        acp_dir.mkdir(parents=True)
        (desk_dir / "cordis.patch.yml").write_text(
            "providers:\n  alpha:\n    baseURL: https://alpha.example.com/v1\n    apiKeyEnv: K_ALPHA\n  shared:\n    baseURL: https://desk.example.com/v1\n    apiKeyEnv: K_SHARED\n",
            encoding="utf-8",
        )
        (acp_dir / "cordis.patch.yml").write_text(
            "providers:\n  shared:\n    baseURL: https://acp.example.com/v1\n    apiKeyEnv: K_SHARED\n",
            encoding="utf-8",
        )
        (q.ROOT / "relays.json").write_text(json.dumps([
            {"id": "or", "label": "OpenRouter", "baseURL": "https://openrouter.ai/api/v1", "apiKeyEnv": "K_OR", "carrier": "claude"}
        ]), encoding="utf-8")
        with patch.object(q.Path, "home", return_value=fake_home), \
             patch.object(q, "_resolve_env_value", return_value="tok_test"):
            merged = {r["slug"]: r for r in q._discover_dsh_relays()}
            self.assertEqual(set(merged.keys()), {"alpha", "shared", "or"})
            self.assertEqual(merged["shared"]["root_url"], "https://acp.example.com")
            self.assertEqual(merged["or"]["carrier"], "claude")
            # Simulate one relay failing while two succeed concurrently
            def fake_one(_opener, cfg):
                if cfg["slug"] == "alpha":
                    return None
                return {"slug": cfg["slug"], "label": cfg["label"], "carrier": cfg["carrier"], "windows": [q._make_window("w", "other", "余额 10", 0)], "balance_num": 10.0, "unit": ""}
            with patch.object(q, "_fetch_relay_one", side_effect=fake_one):
                res, status = q._fetch_dsh_relays()
        self.assertEqual(status, "partial")
        self.assertEqual({r["slug"] for r in res}, {"shared", "or"})
        built = q._build_payload(None, [], [], res)
        by_id = {a["id"]: a for a in built["accounts"]}
        self.assertEqual(by_id["dsh-relay-shared"]["label"], "DSH · Shared")
        self.assertEqual(by_id["dsh-relay-shared"]["plan"], "中转")
        self.assertEqual(by_id["relay-claude-or"]["label"], "Claude · OpenRouter")

    def test_multi_relay_adaptive_naming_and_disambiguation(self):
        fake_home = q.ROOT / "home_naming"
        desk_dir = fake_home / ".dsh" / "profiles" / "desktop"
        desk_dir.mkdir(parents=True)
        (desk_dir / "cordis.patch.yml").write_text(
            "providers:\n"
            "  workbuddy-local:\n    baseURL: http://127.0.0.1:7864/v1\n    apiKeyEnv: K\n"
            "  relay-1:\n    baseURL: https://api.foxcode.cc/v1\n    apiKeyEnv: K\n"
            "  oneapi:\n    baseURL: https://one.duck-api.org/v1\n    apiKeyEnv: K\n"
            "  relay-2:\n    baseURL: http://127.0.0.1:7865/v1\n    apiKeyEnv: K\n",
            encoding="utf-8",
        )
        (q.ROOT / "relays.json").write_text(json.dumps([
            {"id": "xinghuo", "label": "星火 DeepSeek 中转", "baseURL": "https://xh.example.com/v1", "apiKeyEnv": "K"},
            {"id": "or-bak", "label": "OpenRouter 备用", "baseURL": "https://openrouter.ai/api/v1", "apiKeyEnv": "K"},
            {"id": "sub-a", "label": "MyPlan", "baseURL": "https://a.example.com/v1", "apiKeyEnv": "K", "kind": "subscription"},
            {"id": "dup-1", "label": "OneAPI", "baseURL": "https://api.alpha-net.cc/v1", "apiKeyEnv": "K"},
            {"id": "dup-2", "label": "OneAPI", "baseURL": "https://api.beta-net.cc/v1", "apiKeyEnv": "K"},
        ]), encoding="utf-8")
        with patch.object(q.Path, "home", return_value=fake_home), \
             patch.object(q, "_resolve_env_value", return_value="tok_test"):
            discovered = {r["slug"]: r for r in q._discover_dsh_relays()}
        self.assertEqual(discovered["workbuddy-local"]["label"], "WorkBuddy")
        self.assertEqual(discovered["workbuddy-local"]["tag"], "中转")
        self.assertEqual(discovered["relay-1"]["label"], "Foxcode")
        self.assertEqual(discovered["oneapi"]["label"], "Duck Api")
        self.assertEqual(discovered["relay-2"]["label"], "本地:7865")
        self.assertEqual(discovered["xinghuo"]["label"], "星火 DeepSeek 中转")
        self.assertEqual(discovered["or-bak"]["label"], "OpenRouter 备用")
        self.assertEqual(discovered["sub-a"]["tag"], "订阅")
        labels = [r["label"].lower() for r in discovered.values()]
        self.assertEqual(len(labels), len(set(labels)), labels)
        self.assertNotIn("dup-1", [r["label"] for r in discovered.values()])
        self.assertIn("alpha net", discovered["dup-1"]["label"].lower())
        self.assertIn("beta net", discovered["dup-2"]["label"].lower())
        built = q._build_payload(None, [], [], [{**r, "windows": [q._make_window("w", "other", "余额 10", 0)]} for r in discovered.values()])
        raw_out = json.dumps(built, ensure_ascii=False)
        self.assertNotIn("\u53cd\u4ee3", raw_out)

    def test_extra_relay_protocols_and_workbuddy_clean_name(self):
        # Clean redundant default WorkBuddy local-site suffix, preserve custom suffix
        self.assertEqual(q._nice_relay_label("workbuddy-local", "WorkBuddy 本地站点", "http://127.0.0.1:7864/v1"), "WorkBuddy")
        self.assertEqual(q._nice_relay_label("workbuddy-local", "WorkBuddy 主力 2号", "http://127.0.0.1:7864/v1"), "WorkBuddy 主力 2号")
        # Protocol inference
        self.assertEqual(q._infer_relay_protocol("https://open.bigmodel.cn/api/paas/v4"), "glm")
        self.assertEqual(q._infer_relay_protocol("https://api.minimax.chat/v1"), "minimax")
        self.assertEqual(q._infer_relay_protocol("https://example.com/v1", "openai_billing"), "openai_billing")
        self.assertEqual(q._relay_host_summary("https://api.foxcode.cc:8443/v1/secret"), "api.foxcode.cc:8443")
        # OpenAI legacy credit grants
        oa = q._parse_openai_billing_grants("oa", "OpenAI", {"total_granted": 20, "total_used": 5, "total_available": 15})
        self.assertEqual(oa["balance_num"], 15.0)
        self.assertEqual(oa["windows"][0]["usedPercent"], 25.0)
        self.assertEqual(oa["windows"][0]["label"], "额度 $15/$20")
        # GLM balance
        glm = q._parse_glm_balance("glm", "GLM", {"code": 200, "data": {"available_balance": 68.5}})
        self.assertEqual(glm["balance_num"], 68.5)
        self.assertEqual(glm["windows"][0]["label"], "余额 ¥68.5")
        # MiniMax coding plan remains (usage_count = remaining)
        mm = q._parse_minimax_balance("mm", "MiniMax", {
            "base_resp": {"status_code": 0},
            "model_remains": [{"model_name": "MiniMax-M2", "current_interval_total_count": 100, "current_interval_usage_count": 75}],
        })
        self.assertEqual(mm["windows"][0]["usedPercent"], 25.0)
        self.assertEqual(mm["windows"][0]["label"], "5 小时")

    def test_quota_cli_relays_and_dual_pool_now(self):
        fake_limits = {
            "accounts": [
                {"driver": "codex", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [{"id": "primary", "kind": "weekly", "usedPercent": 12}]}},
                {"driver": "antigravity", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [
                    {"id": "gemini-5h", "kind": "session", "usedPercent": 82},
                    {"id": "gemini-weekly", "kind": "weekly", "usedPercent": 18},
                    {"id": "3p-5h", "kind": "session", "usedPercent": 0},
                    {"id": "3p-weekly", "kind": "weekly", "usedPercent": 0},
                ]}},
            ],
            "quotaSources": [],
        }
        fake_relay = [{
            "slug": "workbuddy-local", "label": "WorkBuddy", "carrier": "dsh", "tag": "中转",
            "windows": [q._make_window("relay_workbuddy-local_bal", "other", "余额 5553", 0)],
            "balance_num": 5553.0, "unit": "",
        }]
        fake_cfg = [{"slug": "workbuddy-local", "label": "WorkBuddy", "root_url": "http://127.0.0.1:7864", "token": "SECRET_TOK", "protocol": "oneapi", "carrier": "dsh", "tag": "中转"}]
        with patch.object(cli, "_read_t3_limits_doc", return_value=(fake_limits, "t3x")), \
             patch.object(cli, "_load_dsh_query", return_value=lambda: {"usage": {"weekly": {"used": 5}}}), \
             patch.object(cli, "_fetch_dsh_relays", return_value=(fake_relay, "ok")), \
             patch.object(cli, "_discover_dsh_relays", return_value=fake_cfg):
            now_rep = cli.report()
            rel_rep = cli.relays_report()
        self.assertEqual(now_rep["suggestion"], "dsh-go")
        self.assertIn("Claude / GPT", now_rep.get("dualPoolHint", ""))
        self.assertEqual(now_rep["relays"][0]["label"], "WorkBuddy")
        self.assertEqual(now_rep["relays"][0]["tag"], "中转")
        self.assertEqual(rel_rep["count"], 1)
        self.assertEqual(rel_rep["relays"][0]["host"], "127.0.0.1:7864")
        self.assertNotIn("SECRET_TOK", json.dumps(rel_rep))
        self.assertNotIn("\u53cd\u4ee3", json.dumps(now_rep, ensure_ascii=False))

        # Auxiliary pool low (94%) while primary Gemini is healthy (19%): never call Gemini extra pool, pick Codex (2%)
        fake_limits_aux_low = {
            "accounts": [
                {"driver": "codex", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [{"id": "primary", "kind": "weekly", "usedPercent": 2}]}},
                {"driver": "antigravity", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [
                    {"id": "gemini-5h", "kind": "session", "usedPercent": 9},
                    {"id": "gemini-weekly", "kind": "weekly", "usedPercent": 19},
                    {"id": "3p-5h", "kind": "session", "usedPercent": 89},
                    {"id": "3p-weekly", "kind": "weekly", "usedPercent": 94},
                ]}},
            ],
            "quotaSources": [],
        }
        with patch.object(cli, "_read_t3_limits_doc", return_value=(fake_limits_aux_low, "t3x")), \
             patch.object(cli, "_load_dsh_query", return_value=lambda: {"usage": {"weekly": {"used": 5}}}), \
             patch.object(cli, "_fetch_dsh_relays", return_value=(fake_relay, "ok")), \
             patch.object(cli, "_discover_dsh_relays", return_value=fake_cfg):
            aux_low_rep = cli.report()
        self.assertEqual(aux_low_rep["suggestion"], "codex")
        self.assertNotIn("dualPoolHint", aux_low_rep)

    def test_failures_log_rotation_and_corrupt_repair(self):
        fail_path = q.ROOT / "failures.log"
        fail_path.write_text("\n".join(f'{{"i":{i}}}' for i in range(215)) + "\n", encoding="utf-8")
        q._write_status("dsh_unavailable|ok", ["codex"], "temp error")
        lines = fail_path.read_text(encoding="utf-8").splitlines()
        self.assertEqual(len(lines), 100)
        self.assertIn("temp error", lines[-1])

        samples_path = q.ROOT / "samples.json"
        relays_path = q.ROOT / "relay_balances.json"
        samples_path.write_text("{not valid json", encoding="utf-8")
        relays_path.write_text("[]", encoding="utf-8")
        repaired = q._repair_corrupt_files_on_start()
        self.assertEqual(set(repaired), {"samples.json", "relay_balances.json"})
        self.assertEqual(json.loads(samples_path.read_text(encoding="utf-8")), [])
        self.assertEqual(json.loads(relays_path.read_text(encoding="utf-8")), {})
        self.assertTrue((q.ROOT / "samples.json.corrupt").is_file())
        self.assertTrue((q.ROOT / "relay_balances.json.corrupt").is_file())

    def test_doctor_strict_exit_codes(self):
        import subprocess
        import sys
        repo_dir = str(Path(__file__).resolve().parent)
        cli_path = str(Path(repo_dir) / "quota_cli.py")
        tmp_home = q.ROOT / "fake_home"
        t3d = tmp_home / ".t3" / "dsh-go-quota"
        t3d.mkdir(parents=True, exist_ok=True)
        child_tpl = (
            "import pathlib, runpy, sys; "
            f"sys.path.insert(0, {repo_dir!r}); "
            f"pathlib.Path.home = classmethod(lambda cls: pathlib.Path({str(tmp_home)!r})); "
            "sys.argv = ['quota_cli.py', 'doctor', '--strict']; "
            f"runpy.run_path({cli_path!r}, run_name='__main__')"
        )
        now = int(time.time())
        (t3d / "status.json").write_text(
            json.dumps({"at": now, "nextAt": now + 60, "result": "ok", "sources": ["codex"], "staleFallback": []}),
            encoding="utf-8",
        )
        ok_proc = subprocess.run([sys.executable, "-B", "-X", "utf8", "-c", child_tpl], capture_output=True, text=True, check=False)
        (t3d / "status.json").write_text(
            json.dumps({"at": now - 900, "nextAt": now - 840, "result": "ok", "sources": ["codex"], "staleFallback": ["codex"]}),
            encoding="utf-8",
        )
        bad_proc = subprocess.run([sys.executable, "-B", "-X", "utf8", "-c", child_tpl], capture_output=True, text=True, check=False)
        self.assertEqual(ok_proc.returncode, 0, ok_proc.stderr + ok_proc.stdout)
        self.assertEqual(bad_proc.returncode, 1, bad_proc.stderr + bad_proc.stdout)
        help_proc = subprocess.run([sys.executable, "-B", "-X", "utf8", cli_path, "--help"], capture_output=True, text=True, check=False)
        self.assertIn("--strict", help_proc.stdout)

    def test_v120_protocols_copilot_and_balances_carrier(self):
        # 1) unlimited_quota token
        unlim = q._parse_relay_entry("u1", "Unlim", {"code": True, "data": {"unlimited_quota": True}})
        self.assertTrue(unlim and unlim.get("unlimited") is True and unlim["windows"][0]["label"] == "不限额")

        # 2) New-API account-level /api/user/self
        nu = q._parse_newapi_user_balance("na", "NA", {"success": True, "data": {"quota": 2500000}}, quota_per_unit=500000.0, unit="$")
        self.assertEqual(nu["balance_num"], 5.0)
        self.assertEqual(nu["windows"][0]["label"], "余额 $5")

        # 3) OpenRouter /api/v1/auth/key fallback
        ok_key = q._parse_openrouter_key_balance("or", "OR", {"data": {"limit": 20, "limit_remaining": 14.5, "usage": 5.5}})
        self.assertEqual(ok_key["balance_num"], 14.5)
        self.assertEqual(ok_key["windows"][0]["usedPercent"], 27.5)

        # 4) Custom JSON path extraction + SSRF path guard
        self.assertTrue(q._is_safe_rel_path("/api/v2/balance"))
        self.assertFalse(q._is_safe_rel_path("../secret"))
        self.assertFalse(q._is_safe_rel_path("http://evil.invalid/x"))
        self.assertEqual(q._sanitize_custom_headers({"X-Custom": "1", "Host": "evil", "Authorization": "Bearer x"}), {"X-Custom": "1"})
        cb = q._parse_custom_balance("c1", "Custom", {"data": {"items": [{"remain": 3200, "total": 10000}]}}, {
            "balancePath": "data.items.0.remain", "totalPath": "data.items.0.total", "divisor": 100, "unit": "¥",
        })
        self.assertEqual(cb["balance_num"], 32.0)
        self.assertEqual(cb["windows"][0]["usedPercent"], 68.0)

        # 5) secretRef resolution via 0600 secrets.json (never logs secret)
        sec_path = q.ROOT / "secrets.json"
        sec_path.write_text(json.dumps({"relay:test": "sk-local-secret-only"}), encoding="utf-8")
        self.assertEqual(q._resolve_secret("", "relay:test"), "sk-local-secret-only")

        # 6) Copilot /copilot_internal/user parser
        cp_wins, cp_plan = q._parse_copilot_user({
            "copilot_plan": "individual_pro",
            "quota_reset_date": "2027-01-01T00:00:00Z",
            "quota_snapshots": {"premium_interactions": {"percent_remaining": 72.5, "unlimited": False}},
        })
        self.assertEqual(cp_plan, "Individual Pro")
        self.assertEqual(cp_wins[0]["usedPercent"], 27.5)
        self.assertEqual(cp_wins[0]["id"], "copilot_premium")
        cp_empty = q._parse_copilot_user({
            "copilot_plan": "individual",
            "quota_snapshots": {"premium_interactions": {"has_quota": False, "entitlement": 0, "remaining": 0, "percent_remaining": 0.0, "unlimited": False}},
        })
        self.assertEqual(cp_empty, (None, ""))

        # 7) Payload routes carrier="balances" and copilot separately
        payload = q._build_payload(
            [q._make_window("go_weekly", "weekly", "每周", 10)],
            [],
            [],
            relays=[{"slug": "or", "label": "OpenRouter", "carrier": "balances", "tag": "中转", "windows": ok_key["windows"]}],
            copilot=(cp_wins, cp_plan),
        )
        ids = {a["id"]: a for a in payload["accounts"]}
        self.assertIn("bal-relay-or", ids)
        self.assertEqual(ids["bal-relay-or"]["providerInstanceId"], "balances")
        self.assertEqual(ids["bal-relay-or"]["label"], "余额 · OpenRouter")
        self.assertIn("copilot-premium", ids)
        self.assertEqual(ids["copilot-premium"]["providerInstanceId"], "githubCopilot")

    def test_v130_coding_plans_guards_dpapi_and_cli_en(self):
        import subprocess
        # C1: GLM Coding Plan (/api/monitor/usage/quota/limit)
        glm_plan = q._parse_glm_balance("glm", "GLM", {
            "code": 200,
            "data": {"limits": [
                {"type": "TOKENS_LIMIT", "percentage": 22.5, "nextResetTime": 1800000000000},
                {"type": "TIME_LIMIT", "currentValue": 30, "usage": 100, "nextResetTime": 1801000000},
            ]},
        })
        self.assertEqual(len(glm_plan["windows"]), 2)
        self.assertEqual(glm_plan["windows"][0]["label"], "5 小时")
        self.assertEqual(glm_plan["windows"][0]["usedPercent"], 22.5)
        self.assertEqual(glm_plan["windows"][1]["label"], "每月")
        self.assertEqual(glm_plan["windows"][1]["usedPercent"], 30.0)
        # C1: Kimi Coding Plan windows + balance fallback
        kimi_plan = q._parse_moonshot_balance("kimi", "Kimi", {
            "code": 0,
            "data": {"windows": [{"window": "5h", "usedPercent": 40}, {"window": "weekly", "percent_remaining": 75}]},
        })
        self.assertEqual([w["usedPercent"] for w in kimi_plan["windows"]], [40.0, 25.0])
        kimi_bal = q._parse_moonshot_balance("kimi", "Kimi", {"code": 0, "data": {"cash_balance": 19.5}})
        self.assertEqual(kimi_bal["balance_num"], 19.5)
        # C1: Qwen Coding Plan + credits/balance fallback & protocol inference
        self.assertEqual(q._infer_relay_protocol("https://dashscope.aliyuncs.com/compatible-mode/v1"), "qwen")
        self.assertEqual(q._infer_relay_protocol("", "budget"), "budget")
        qwen_plan = q._parse_qwen_balance("qwen", "Qwen", {
            "data": {"quotas": [{"period": "daily", "used": 10, "total": 50}]},
        })
        self.assertEqual(qwen_plan["windows"][0]["label"], "每日")
        self.assertEqual(qwen_plan["windows"][0]["usedPercent"], 20.0)
        qwen_bal = q._parse_qwen_balance("qwen", "Qwen", {"data": {"remaining_credits": 88.2}})
        self.assertEqual(qwen_bal["balance_num"], 88.2)
        # B1: budget protocol skipped by collector relay loader
        (q.ROOT / "relays.json").write_text(json.dumps([
            {"id": "openai-budget", "label": "OpenAI Budget", "protocol": "budget", "budgetTotal": 50},
        ]), encoding="utf8")
        self.assertEqual(q._load_user_relays(), [])
        # G1: _is_inactive_quota_snapshot negative matrix
        for bad in (
            None,
            "nope",
            {"has_quota": False, "entitlement": 100},
            {"active": False, "entitlement": 100},
            {"enabled": False, "entitlement": 100},
            {"entitlement": 0, "remaining": 0, "unlimited": False},
        ):
            self.assertTrue(q._is_inactive_quota_snapshot(bad), bad)
        self.assertFalse(q._is_inactive_quota_snapshot({"unlimited": True, "entitlement": 0}))
        self.assertFalse(q._is_inactive_quota_snapshot({"has_quota": True, "entitlement": 100, "remaining": 50}))
        # S1: Windows DPAPI round-trip via _resolve_secret
        if sys.platform == "win32":
            enc = q._dpapi_protect("sk-v130-dpapi-roundtrip")
            self.assertTrue(enc.startswith("dpapi:"))
            self.assertNotIn("sk-v130-dpapi-roundtrip", enc)
            self.assertEqual(q._dpapi_unprotect(enc), "sk-v130-dpapi-roundtrip")
            (q.ROOT / "secrets.json").write_text(json.dumps({"relay:dpapi": enc}), encoding="utf-8")
            self.assertEqual(q._resolve_secret("", "relay:dpapi"), "sk-v130-dpapi-roundtrip")
        # L1: quota_cli.py --lang en zero CJK
        fake_limits = {
            "accounts": [
                {"driver": "codex", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [{"id": "primary", "kind": "weekly", "usedPercent": 12}]}},
                {"driver": "antigravity", "limits": {"checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "windows": [
                    {"id": "gemini-5h", "kind": "session", "usedPercent": 82},
                    {"id": "gemini-weekly", "kind": "weekly", "usedPercent": 18},
                    {"id": "3p-5h", "kind": "session", "usedPercent": 0},
                    {"id": "3p-weekly", "kind": "weekly", "usedPercent": 0},
                ]}},
            ],
            "quotaSources": [],
        }
        fake_relay = [{
            "slug": "wb", "label": "WorkBuddy", "carrier": "dsh", "tag": "中转",
            "windows": [q._make_window("w", "other", "余额 5553", 0)], "balance_num": 5553.0, "unit": "",
        }]
        with patch.object(cli, "_read_t3_limits_doc", return_value=(fake_limits, "t3x")), \
             patch.object(cli, "_load_dsh_query", return_value=lambda: {"usage": {"weekly": {"used": 5}}}), \
             patch.object(cli, "_fetch_dsh_relays", return_value=(fake_relay, "ok")), \
             patch.object(cli, "_discover_dsh_relays", return_value=[]):
            en_rep = cli.report(lang="en")
        import re
        self.assertEqual(en_rep["relays"][0]["tag"], "Relay")
        self.assertIn("Claude / GPT", en_rep.get("dualPoolHint", ""))
        self.assertIsNone(re.search(r"[\u4e00-\u9fff]", json.dumps(en_rep, ensure_ascii=False)), en_rep)
        help_proc = subprocess.run([sys.executable, "-B", "-X", "utf8", str(Path(__file__).resolve().parent / "quota_cli.py"), "--help"], capture_output=True, text=True, check=False)
        self.assertIn("--lang", help_proc.stdout)

    def test_v140_protocol_contract_fixtures(self):
        fixtures = json.loads((Path(__file__).resolve().parent / "tests" / "fixtures" / "protocol_cases.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(fixtures), 24)
        for case in fixtures:
            name = case["name"]
            kind = case["kind"]
            cfg = case.get("cfg") or {}
            res = q._dispatch_parser(kind, "fx", "Fixture", case["payload"], cfg)
            exp = case["expect"]
            if exp["ok"]:
                self.assertIsNotNone(res, f"{name}: expected ok")
                if "balance" in exp:
                    self.assertEqual(res.get("balance_num"), exp["balance"], name)
                if "unlimited" in exp:
                    self.assertEqual(bool(res.get("unlimited")), bool(exp["unlimited"]), name)
                if "unit" in exp:
                    self.assertEqual(res.get("unit") or "", exp["unit"], name)
            else:
                self.assertIsNone(res, f"{name}: expected rejection")

    def test_v200_org_headers_metrics_and_cli_contracts(self):
        # Anthropic org header & query contract
        seen_calls = []
        def fake_get(_opener, url, _tok, hdrs=None, *, use_auth_bearer=True):
            seen_calls.append((url, dict(hdrs or {}), use_auth_bearer))
            return {"data": [{"results": [{"amount": "12.50"}]}]}, 200
        cfg_ant = {"slug": "ant-org", "label": "Anthropic Org", "root_url": "https://api.anthropic.com", "token": "sk-ant-admin-test", "protocol": "anthropic_org", "carrier": "balances", "tag": "官方", "budgetTotal": 50}
        with patch.object(q, "_fetch_json_get_status", side_effect=fake_get):
            res, st = q._fetch_relay_one_ex(None, cfg_ant)
        self.assertEqual(st, 200)
        self.assertEqual(res["balance_num"], 37.5)
        self.assertIn("latency_ms", res)
        self.assertIn("/v1/organizations/cost_report?starting_at=", seen_calls[0][0])
        self.assertFalse(seen_calls[0][2])
        self.assertEqual(seen_calls[0][1].get("x-api-key"), "sk-ant-admin-test")
        self.assertEqual(seen_calls[0][1].get("anthropic-version"), "2023-06-01")

        # relayMetrics persisted to status.json
        with patch.object(q, "_discover_dsh_relays", return_value=[cfg_ant]), \
             patch.object(q, "_fetch_json_get_status", side_effect=fake_get):
            q._fetch_dsh_relays(force=True)
            q._write_status("ok", ["relay:ant-org"])
        st_doc = cli.read("status.json", {})
        self.assertIn("ant-org", st_doc.get("relayMetrics", {}))
        self.assertGreaterEqual(st_doc["relayMetrics"]["ant-org"]["latencyMs"], 0)

        # CLI v2 schemaVersion + export-diagnostics scrubbing + relay-probe SSRF guard
        doc = cli.doctor()
        self.assertEqual(doc["schemaVersion"], 1)
        self.assertEqual(doc["version"], (Path(__file__).resolve().parent / "VERSION").read_text(encoding="utf-8").strip())
        self.assertIn("storageIntegrity", doc)
        self.assertIn("versionSync", doc)
        self.assertIn("vaultBackend", doc)
        self.assertIn("hints", doc)
        (q.ROOT / "failures.log").write_text("Bearer secret123 sk-1234567890 /quota/abcdefghijkl user@example.com\n", encoding="utf-8")
        diag = cli.export_diagnostics()
        self.assertEqual(diag["schemaVersion"], 1)
        dumped = json.dumps(diag, ensure_ascii=False)
        for leak in ("secret123", "sk-1234567890", "abcdefghijkl", "user@example.com"):
            self.assertNotIn(leak, dumped)
        bad_probe = cli.relay_probe("http://evil.example.com/v1", env_name="NOPE")
        self.assertFalse(bad_probe["ok"])
        self.assertEqual(bad_probe["code"], "unsafe_url")

    def test_v212_watch_frame_zh_and_en(self):
        sample = {
            "accounts": [{"provider": "antigravity", "windows": [{"period": "3p-5h", "used": 0, "left": 100, "reset": None}, {"period": "3p-weekly", "used": 100, "left": 0, "reset": "2027-01-05T23:18:00+08:00"}]}],
            "relays": [{"label": "WorkBuddy", "balance": 6053, "unit": "积分", "todayBurn": 12}],
            "dualPoolHint": "hint-ok",
        }
        zh = cli.format_watch_frame(sample, lang="zh")
        en = cli.format_watch_frame(sample, lang="en")
        self.assertIn("未消耗", zh)
        self.assertIn("6053 积分", zh)
        self.assertIn("Ctrl+C", zh)
        self.assertIn("Unused", en)
        self.assertIn("today -", en)

    def test_v211_atomic_bak_recovery_and_doctor_integrity(self):
        state_file = q.ROOT / "samples.json"
        q._atomic_write_json(state_file, [[1, {"codex": [1, []]}]], compact=True)
        q._atomic_write_json(state_file, [[2, {"codex": [2, []]}]], compact=True)
        bak_file = q.ROOT / "samples.json.bak"
        self.assertTrue(bak_file.is_file())
        # Corrupt primary JSON -> _safe_read_json must transparently recover from .bak
        state_file.write_text("{corrupt", encoding="utf-8")
        recovered = q._safe_read_json(state_file, [])
        self.assertEqual(recovered, [[1, {"codex": [1, []]}]])
        doc = cli.doctor(lang="en")
        self.assertEqual(doc["storageIntegrity"]["samples.json"], "recovered_bak")
        self.assertIn(doc["vaultBackend"], ("dpapi", "keychain", "libsecret", "file-0600"))
        self.assertIsInstance(doc["versionSync"]["ok"], bool)

    def test_v201_last_payload_preload_zero_503(self):
        q._reset_runtime_state()
        sample_payload = {"version": 1, "accounts": [{"id": "dsh-go", "label": "DSH · Go", "providerInstanceId": "dsh-acp", "windows": []}]}
        q._atomic_write_json(q.ROOT / "last_payload.json", {"at": int(time.time()), "sources": ["dsh-go"], "payload": sample_payload}, compact=True)
        self.assertTrue(q._preload_last_payload())
        with q._cache_lock:
            self.assertIsNotNone(q._cached_body)
            self.assertIn("dsh-go", q._cached_sources)
        # Expired cache must not preload
        q._reset_runtime_state()
        q._atomic_write_json(q.ROOT / "last_payload.json", {"at": int(time.time()) - q.STALE_TTL_SEC - 60, "sources": ["dsh-go"], "payload": sample_payload}, compact=True)
        self.assertFalse(q._preload_last_payload())

    def test_v140_relay_circuit_breaker(self):
        import urllib.error
        fake_cfg = [{"slug": "bad-auth", "label": "Bad Auth", "root_url": "https://bad.example.com", "token": "k", "protocol": "oneapi", "carrier": "balances", "tag": "中转"}]
        calls = []
        def fake_get(_opener, url, _tok, _hdrs=None):
            calls.append(url)
            return None, 401
        with patch.object(q, "_discover_dsh_relays", return_value=fake_cfg), \
             patch.object(q, "_fetch_json_get_status", side_effect=fake_get), \
             patch.object(q, "_fetch_openai_compat_billing", return_value=None):
            res1, st1 = q._fetch_dsh_relays()
            self.assertEqual((res1, st1), ([], "unavailable"))
            calls_after_1 = len(calls)
            self.assertGreaterEqual(calls_after_1, 1)
            errs = q._relay_errors_snapshot()
            self.assertEqual(errs["bad-auth"]["status"], 401)
            self.assertEqual(errs["bad-auth"]["code"], "invalid_key")
            self.assertGreater(errs["bad-auth"]["retryAfterSec"], 500)
            # Second automatic poll inside 600s backoff must skip HTTP call completely
            q._fetch_dsh_relays()
            self.assertEqual(len(calls), calls_after_1)
            # Manual refresh (force=True) bypasses backoff
            q._fetch_dsh_relays(force=True)
            self.assertGreater(len(calls), calls_after_1)
            # status.json records sanitized relayErrors with zero secrets
            q._write_status("ok|ok|relay_unavailable", ["codex"])
            st_doc = cli.read("status.json", {})
            self.assertEqual(st_doc["relayErrors"]["bad-auth"]["status"], 401)
            self.assertNotIn("bad.example.com", json.dumps(st_doc))

    def test_v232_fetch_t3_limits_retries_transient_rc(self):
        good_doc = json.dumps({"accounts": [{"driver": "codex", "limits": {"windows": [{"id": "primary", "kind": "weekly", "usedPercent": 22}]}}]})
        seq = [
            q.subprocess.CompletedProcess([], 1, "", "busy"),
            q.subprocess.CompletedProcess([], 0, good_doc, ""),
        ]
        with patch.object(q, "_resolve_t3_install", return_value=(Path("fake-t3"), Path("fake-bin.mjs"), None, "t3x")), \
             patch.object(q.subprocess, "run", side_effect=seq) as mock_run, \
             patch.object(q.time, "sleep") as mock_sleep:
            ag, cx, status = q._fetch_t3_limits()
        self.assertEqual(status, "ok")
        self.assertEqual(ag, [])
        self.assertEqual(len(cx), 1)
        self.assertEqual(cx[0]["usedPercent"], 22)
        self.assertEqual(mock_run.call_count, 2)
        mock_sleep.assert_called_once_with(1.2)

    def test_v233_standalone_skill_cli_runs_without_repo_root(self):
        import os
        import shutil
        import subprocess
        import sys

        repo = Path(__file__).resolve().parent
        expected_ver = (repo / "VERSION").read_text(encoding="utf-8").strip()
        skill_src = repo / "skills" / "t3-quota"
        with tempfile.TemporaryDirectory(prefix="t3qp-skill-") as tmp:
            dst_skill = Path(tmp) / "t3-quota"
            shutil.copytree(skill_src, dst_skill)
            fake_home = Path(tmp) / "home"
            fake_home.mkdir()
            env = os.environ.copy()
            env["HOME"] = str(fake_home)
            env["USERPROFILE"] = str(fake_home)
            for cmd_name in ("now", "doctor"):
                proc = subprocess.run(
                    [sys.executable, "-B", "-X", "utf8", "scripts/quota_cli.py", cmd_name, "--lang", "en"],
                    cwd=str(dst_skill),
                    env=env,
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    timeout=15,
                )
                self.assertEqual(proc.returncode, 0, f"{cmd_name} failed: {proc.stderr}\n{proc.stdout}")
                payload = json.loads(proc.stdout)
                self.assertEqual(payload.get("schemaVersion"), 1)
                self.assertEqual(payload.get("version"), expected_ver)

    def test_legacy_unknown_build_rejected(self):
        with self.assertRaises(RuntimeError):
            install.require_compatible(b"unknown build")

    @staticmethod
    def _has_compatible_legacy_asar() -> bool:
        if not install.target.is_file():
            return False
        try:
            raw_sha = install.sha(install.target.read_bytes())
            if raw_sha == install.stock_sha:
                return True
            bak = install.backup / (raw_sha + ".original.asar")
            return bak.is_file() and install.sha(bak.read_bytes()) == install.stock_sha
        except OSError:
            return False

    @unittest.skipUnless(_has_compatible_legacy_asar.__func__(), "Requires matching legacy stock T3 Code server.asar")
    def test_version(self):
        with self.assertRaises(RuntimeError):
            install.require_compatible(b"unknown build")
        raw=install.target.read_bytes()
        install.require_compatible(raw)
        with patch.object(install,"target",q.ROOT/"sample.asar"):
            install.target.write_bytes(raw)
            stock=install.find_stock(raw)
            new=install.build(raw)
            with patch.object(install,"write_manifest",side_effect=OSError("controlled test")):
                with self.assertRaises(OSError):
                    install.switch(raw,new,stock)
            self.assertEqual(install.target.read_bytes(),raw)
            install.switch(raw,new,stock)
            install.verify(stock,install.target.read_bytes())
            install.replace(install.target,stock,install.sha(new))
            self.assertEqual(install.sha(install.target.read_bytes()),install.stock_sha)

if __name__ == "__main__":
    unittest.main()
