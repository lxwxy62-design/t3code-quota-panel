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
import install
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
        q._last_signature=None
        q._idle=0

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
        def fake_refresh(_query):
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
