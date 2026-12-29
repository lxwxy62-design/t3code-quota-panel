import json, re, subprocess, tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright
from install import base, target, unpack, build

def data():
    try:
        report=json.loads(subprocess.check_output([str(Path.home()/".t3/bin/t3.cmd"),"usage","limits"],timeout=25))
        providers=[
            dict(instanceId=p["driver"],driver=p["driver"],enabled=True,auth=dict(label=p.get("plan")),usageLimits=p["limits"])
            for p in report["accounts"]
        ]
        sources=[
            dict(id=s["id"],label=s.get("label"),checkedAt=s["checkedAt"],quotaAccounts=s["accounts"])
            for s in report["quotaSources"]
        ]
        return [providers,sources]
    except Exception as exc:
        print("t3 usage limits unavailable in this shell, using deterministic sample:",type(exc).__name__)
        now=datetime.now(timezone.utc).isoformat()
        def window(label,value,h):
            return dict(label=label,usedPercent=value,resetsAt=(datetime.now(timezone.utc)+timedelta(hours=h)).isoformat())
        return [
            [dict(instanceId="codex",driver="codex",enabled=True,auth=dict(label="Pro 200"),usageLimits=dict(checkedAt=now,windows=[window("Weekly",5,170)])),
             dict(instanceId="antigravity",driver="antigravity",enabled=True,auth=dict(label=""),usageLimits=dict(checkedAt=now,windows=[window("5 小时",51.2,4),window("Weekly",12.6,73)]))],
            [dict(id="dsh-go",label="DSH · OpenCode Go",checkedAt=now,quotaAccounts=[dict(id="dsh-go",label="DSH · Go",windows=[window("5 小时",2,3),window("每周",3,99),window("每月",12,320)])])],
        ]

SHELL_HTML = """<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  body{margin:0;padding:14px 10px;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;background:#f4f3f0;color:#2c2924}
  .dark body{background:#121218;color:#f4f3f8}
  article.card{
    width:272px;padding:8px;border-radius:16px;
    border:1px solid rgba(23,19,10,0.12);background:#ffffff;
    box-shadow:0 4px 18px rgba(23,19,10,0.06);
  }
  .dark article.card{
    border-color:rgba(255,255,255,0.12);background:#1b1b22;
    box-shadow:0 8px 24px rgba(0,0,0,0.35);
  }
  .row{
    display:flex;align-items:center;gap:8px;height:30px;padding:0 6px;
    border-radius:8px;font-size:12.5px;color:#3d3832;
  }
  .dark .row{color:#dedce6}
  .row svg{width:14px;height:14px;color:#766f67;flex:none}
  .dark .row svg{color:#9a97a6}
</style></head>
<body>
  <article class="card" id="card">
    <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg><span>Lxwxy62</span></div>
    <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><span>本地工作副本</span></div>
    <div class="row" id="anchorRow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg><span>添加项目脚本</span></div>
    <div id="host"></div>
  </article>
</body>
</html>"""

def shot_pair(pw, js, payload, out_path, night, card_w=272):
    with tempfile.TemporaryDirectory() as temp:
        browser = pw.chromium.launch(headless=True, downloads_path=temp)
        page = browser.new_page(viewport=dict(width=card_w*2 + 44, height=760), device_scale_factor=2, accept_downloads=False)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        dark_cls = "dark" if night else ""
        html = f"""<!doctype html><html lang="zh-CN" class="{dark_cls}"><head><meta charset="utf-8"><style>
          *{{box-sizing:border-box}}
          body{{margin:0;padding:16px;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;background:{'#121218' if night else '#f3f2ee'};color:{'#f4f3f8' if night else '#2c2924'}}}
          .wrap{{display:flex;gap:14px;align-items:flex-start}}
          .col{{display:flex;flex-direction:column;gap:6px}}
          .cap{{font-size:11px;color:{'#9a97a6' if night else '#6f6962'};padding-left:4px}}
          article.card{{width:{card_w}px;padding:8px;border-radius:16px;border:1px solid {'rgba(255,255,255,0.12)' if night else 'rgba(23,19,10,0.12)'};background:{'#1b1b22' if night else '#ffffff'};box-shadow:{'0 8px 24px rgba(0,0,0,0.35)' if night else '0 4px 18px rgba(23,19,10,0.06)'}}}
          .row{{display:flex;align-items:center;gap:8px;height:30px;padding:0 6px;border-radius:8px;font-size:12.5px;color:{'#dedce6' if night else '#3d3832'}}}
          .row svg{{width:14px;height:14px;color:{'#9a97a6' if night else '#766f67'};flex:none}}
        </style></head><body><div class="wrap">
          <div class="col"><span class="cap">{'深色' if night else '浅色'} · 收起横幅</span><article class="card">
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg><span>Lxwxy62</span></div>
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><span>本地工作副本</span></div>
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg><span>添加项目脚本</span></div>
            <div id="h1"></div>
          </article></div>
          <div class="col"><span class="cap">{'深色' if night else '浅色'} · 下拉展开（正版图标 · 动态套餐）</span><article class="card">
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg><span>Lxwxy62</span></div>
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><span>本地工作副本</span></div>
            <div class="row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg><span>添加项目脚本</span></div>
            <div id="h2"></div>
          </article></div>
        </div></body></html>"""
        page.set_content(html)
        page.add_script_tag(content=js)
        page.evaluate("""d=>{
          const v1=jadeMount(document.querySelector('#h1'),()=>Promise.resolve(),()=>{}, {persist:false, open:false});
          v1.update(...d);
          const v2=jadeMount(document.querySelector('#h2'),()=>Promise.resolve(),()=>{}, {persist:false, open:true});
          v2.update(...d);
          v2.setOpen(true);
        }""", payload)
        page.wait_for_timeout(260)
        h = page.evaluate("Math.ceil(document.querySelector('.wrap').getBoundingClientRect().height + 32)")
        page.set_viewport_size(dict(width=card_w*2 + 44, height=max(360, h)))
        page.wait_for_timeout(80)
        page.screenshot(path=str(out_path), full_page=True)
        browser.close()
        assert not errors, errors

if __name__=="__main__":
    p, s = data()
    # Use real samples for screenshots, deterministic fixtures for layout assertions.
    snapshot=[p,s]
    now=datetime.now(timezone.utc)
    def window(label,value,h):
        return dict(label=label,usedPercent=value,resetsAt=(now+timedelta(hours=h)).isoformat() if h else None)
    def provider(driver,windows,plan=""):
        return dict(driver=driver,instanceId=driver,plan=plan,usageLimits=dict(windows=windows,checkedAt=now.isoformat()))
    p=[provider("codex",[window("Weekly",5,170)],"Pro 200"),
       provider("antigravity",[window("5 小时",51.2,4),window("Weekly",12.6,73),window("Claude and GPT weekly",0,0)])]
    s=[dict(id="dsh-go",label="DSH · OpenCode Go",checkedAt=now.isoformat(),quotaAccounts=[
        dict(id="dsh-go",label="DSH · Go",windows=[window("5 小时",2,3),window("每周",3,99),window("每月",12,320)])])]
    raw = target.read_bytes()
    packed = unpack(build(raw))[3].decode()
    assert "function JadeQuota(" in packed
    js = packed[packed.index("function JadeQuota("):]
    print("Packaged JS OK")

    out_dir = base / "screenshots"
    out_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as pw, tempfile.TemporaryDirectory() as temp:
        browser = pw.chromium.launch(headless=True, downloads_path=temp)
        ctx = browser.new_context(viewport=dict(width=420, height=820), accept_downloads=False)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

        page.route("http://jade.local/", lambda r: r.fulfill(body=SHELL_HTML, content_type="text/html; charset=utf-8"))
        page.goto("http://jade.local/")
        page.evaluate("localStorage.setItem('t3.jadeQuota.hidden.v1', '[]')")
        page.add_script_tag(content=js)
        page.evaluate("window.view = jadeMount(document.querySelector('#host'), ()=>Promise.resolve(window.reloads=(window.reloads||0)+1), ()=>window.more=(window.more||0)+1)")
        page.evaluate("d => view.update(...d)", [p, s])
        expected = page.evaluate("d => jadeRows(...d)", [p, s])
        print("Rows:", [(r["name"], r["plan"], r["value"], len(r["items"])) for r in expected])
        assert [r["name"] for r in expected] == ["Codex", "Antigravity", "DSH"], expected
        assert [r["plan"] for r in expected] == ["官方 · Pro 200", "官方", ""], expected

        for card_w, night in [(w, dark) for w in (210,220,236,256,280,320,346,360) for dark in (False,True)]:
            page.evaluate("n => document.documentElement.classList.toggle('dark', n)", night)
            page.evaluate("w => { document.querySelector('#card').style.width = w + 'px'; }", card_w)
            page.evaluate("view.setOpen(false)")
            page.wait_for_timeout(120)

            metrics = page.evaluate("""() => {
              const card = document.querySelector('#card').getBoundingClientRect();
              const anchor = document.querySelector('#anchorRow').getBoundingClientRect();
              const sr = document.querySelector('#host').shadowRoot;
              const shell = sr.querySelector('.shell').getBoundingClientRect();
              const bar = sr.querySelector('.bar');
              const items = Array.from(sr.querySelectorAll('.item'));
              const itemRects = items.map(e => e.getBoundingClientRect());
              const names = Array.from(sr.querySelectorAll('.name'));
              const span = arr => arr.length ? Math.max(...arr) - Math.min(...arr) : 0;
              return {
                cardW: card.width,
                anchorL: anchor.left, anchorR: anchor.right,
                shellL: shell.left, shellR: shell.right, shellW: shell.width,
                barOverflow: bar.scrollWidth > bar.clientWidth + 1,
                itemOverflow: items.some(e => e.scrollWidth > e.clientWidth + 1),
                nameClipped: names.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
                itemHSpread: span(itemRects.map(r => r.height)),
                itemWSpread: span(itemRects.map(r => r.width)),
                barIcons: sr.querySelectorAll('.bar .icon-box svg').length,
                closedBarH: bar.getBoundingClientRect().height,
                rings: sr.querySelectorAll('.gauge').length,
                fullDigits: Array.from(sr.querySelectorAll('.pct')).every(e => e.scrollWidth <= e.clientWidth+1),
                drawerHidden: sr.querySelector('.drawer').hidden,
              };
            }""")
            assert metrics["drawerHidden"] is True
            assert abs(metrics["shellL"] - metrics["anchorL"]) <= 1.0, (card_w, metrics)
            assert abs(metrics["shellR"] - metrics["anchorR"]) <= 1.0, (card_w, metrics)
            assert not metrics["barOverflow"], (card_w, night, metrics)
            assert not metrics["itemOverflow"], (card_w, night, metrics)
            assert not metrics["nameClipped"], (card_w, night, metrics)
            assert metrics["itemHSpread"] <= 1.0, (card_w, night, metrics)
            assert metrics["itemWSpread"] <= 1.5, (card_w, night, metrics)
            assert metrics["barIcons"] == 3, (card_w, night, metrics)
            assert metrics["rings"] == 3 and metrics["fullDigits"], (card_w, night, metrics)

            page.locator(".chev-btn").click()
            page.wait_for_timeout(180)
            open_m = page.evaluate("""() => {
              const card = document.querySelector('#card').getBoundingClientRect();
              const anchorIcon = document.querySelector('#anchorRow svg').getBoundingClientRect();
              const sr = document.querySelector('#host').shadowRoot;
              const shell = sr.querySelector('.shell').getBoundingClientRect();
              const drawer = sr.querySelector('.drawer');
              const dr = drawer.getBoundingClientRect();
              const heads = Array.from(sr.querySelectorAll('.group-head')).map(e => e.getBoundingClientRect());
              const groupIcons = Array.from(sr.querySelectorAll('.group-head .icon-box')).map(e => e.getBoundingClientRect());
              const footerMeta = sr.querySelector('footer .meta').getBoundingClientRect();
              const lines = Array.from(sr.querySelectorAll('.line'));
              const lineRects = lines.map(e => e.getBoundingClientRect());
              const tracks = Array.from(sr.querySelectorAll('.drawer .track')).map(e => e.getBoundingClientRect());
              const topTracks = Array.from(sr.querySelectorAll('.group > .line .track')).map(e => e.getBoundingClientRect());
              const subTracks = Array.from(sr.querySelectorAll('.sub-tree .line .track')).map(e => e.getBoundingClientRect());
              const labels = Array.from(sr.querySelectorAll('.label'));
              const vals = Array.from(sr.querySelectorAll('.val'));
              const stamps = Array.from(sr.querySelectorAll('.stamp'));
              const plans = Array.from(sr.querySelectorAll('.group-head')).map(h => [
                h.querySelector('.group-name')?.textContent || '',
                h.querySelector('.plan')?.textContent || '',
              ]);
              const footBtns = Array.from(sr.querySelectorAll('footer button'));
              const footRects = footBtns.map(e => e.getBoundingClientRect());
              const miniBarsVisible = Array.from(sr.querySelectorAll('.mini-bar')).some(e => e.getBoundingClientRect().height > 0);
              const barNamesVisible = Array.from(sr.querySelectorAll('.bar .name')).some(e => e.getBoundingClientRect().height > 0);
              const openBarH = sr.querySelector('.bar').getBoundingClientRect().height;
              const minFillW = Math.min(...Array.from(sr.querySelectorAll('.fill.nonzero')).map(e => e.getBoundingClientRect().width));
              const maxTrackH = Math.max(...tracks.map(r => r.height));
              const span = arr => arr.length ? Math.max(...arr) - Math.min(...arr) : 0;
              return {
                shellW: shell.width,
                cardL: card.left, cardR: card.right,
                drL: dr.left, drR: dr.right,
                axisIconDelta: Math.max(...groupIcons.map(r => Math.abs(r.left - anchorIcon.left))),
                axisFooterDelta: Math.abs(footerMeta.left - anchorIcon.left),
                drawerOverflow: drawer.scrollWidth > drawer.clientWidth + 1,
                toolsOverflow: sr.querySelector('.tools').scrollWidth > sr.querySelector('.tools').clientWidth + 1,
                lineOverflow: lines.some(e => e.scrollWidth > e.clientWidth + 1),
                labelOverflow: labels.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
                valOverflow: vals.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
                stampOverflow: stamps.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
                headHSpread: span(heads.map(r => r.height)),
                lineHSpread: span(lineRects.map(r => r.height)),
                trackLSpread: span(topTracks.map(r => r.left)),
                trackRSpread: span(topTracks.map(r => r.right)),
                subTrackLSpread: span(subTracks.map(r => r.left)),
                subTrackRSpread: span(subTracks.map(r => r.right)),
                footHSpread: span(footRects.map(r => r.height)),
                groupIconCount: sr.querySelectorAll('.group-head .icon-box svg').length,
                plans,
                selectedCount: sr.querySelectorAll('.group.selected').length,
                miniBarsVisible,
                barNamesVisible,
                openBarH,
                minFillW,
                maxTrackH,
                hasOldText: drawer.textContent.includes('旧数据'),
                metaText: sr.querySelector('footer .meta').textContent.trim(),
                moreText: sr.querySelector('footer .act.primary').textContent.trim(),
                trackCount: tracks.length,
                valCount: vals.length,
                pillLeftovers: sr.querySelectorAll('.amount, .rail, .pills').length,
                zeroToggleCount: sr.querySelectorAll('.zero-toggle').length,
                colors: Array.from(sr.querySelectorAll('.fill.nonzero')).map(e => { const cs = getComputedStyle(e); return cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor; }),
              };
            }""")
            assert abs(open_m["shellW"] - metrics["shellW"]) <= 1.0, (card_w, open_m, metrics)
            assert open_m["drL"] >= open_m["cardL"] - 0.5 and open_m["drR"] <= open_m["cardR"] + 0.5, (card_w, open_m)
            assert open_m["axisIconDelta"] <= 1.5, (card_w, open_m)
            assert open_m["axisFooterDelta"] <= 1.5, (card_w, open_m)
            assert not open_m["drawerOverflow"], (card_w, night, open_m)
            assert not open_m["toolsOverflow"], (card_w, night, open_m)
            assert not open_m["lineOverflow"], (card_w, night, open_m)
            assert not open_m["labelOverflow"], (card_w, night, open_m)
            assert not open_m["valOverflow"], (card_w, night, open_m)
            assert not open_m["stampOverflow"], (card_w, night, open_m)
            assert open_m["headHSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["lineHSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["trackLSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["trackRSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["subTrackLSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["subTrackRSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["footHSpread"] <= 1.0, (card_w, night, open_m)
            assert open_m["groupIconCount"] == 3, (card_w, night, open_m)
            assert open_m["plans"] == [["Codex", "官方 · Pro 200"], ["Antigravity", "官方"], ["DSH", ""]], open_m["plans"]
            assert open_m["selectedCount"] == 0, (card_w, night, open_m)
            assert page.locator(".bar .gauge:visible").count()==3
            assert page.locator(".bar .gauge").evaluate_all("gs=>gs.every(g=>g.clientWidth===g.clientHeight && g.clientWidth>=21 && g.clientWidth<=24 && g.scrollWidth<=g.clientWidth+1)")
            assert page.locator(".mini-bar:visible").count()==0
            assert page.locator(".item-top").evaluate_all("tops=>tops.every(t=>t.scrollWidth<=t.clientWidth+1 && t.querySelector('.pct').getBoundingClientRect().left>=t.querySelector('.gauge').getBoundingClientRect().right)")
            assert page.locator(".item").evaluate_all("items=>items.every(t=>t.scrollWidth<=t.clientWidth+1)")
            assert page.locator("#anchorRow").is_visible() and page.locator(".chev-btn").is_visible()
            assert open_m["miniBarsVisible"] is False, (card_w, night, open_m)
            assert open_m["barNamesVisible"] is False, (card_w, night, open_m)
            assert metrics["closedBarH"] >= 50 and open_m["openBarH"] >= 45, (card_w, open_m["openBarH"], metrics["closedBarH"])
            assert open_m["minFillW"] >= 7.5, (card_w, night, open_m["minFillW"])
            assert open_m["maxTrackH"] <= 4.5, (card_w, night, open_m["maxTrackH"])
            assert open_m["hasOldText"] is False, open_m
            assert re.fullmatch(r"\d{2}:\d{2}", open_m["metaText"]), open_m
            assert open_m["moreText"] == "用量", open_m
            assert open_m["trackCount"] > 0 and open_m["trackCount"] == open_m["valCount"], open_m
            assert open_m["pillLeftovers"] == 0, open_m
            assert open_m["zeroToggleCount"] == 0, open_m
            assert len(set(open_m["colors"])) >= 3, open_m["colors"]
            assert any("linear-gradient" in c for c in open_m["colors"]), open_m["colors"]
            print(f"PASS width={card_w} night={night} bars={open_m['trackCount']} axis=OK plans=OK colors=3")

            # Default mode is Remaining (95% left for 5% used Codex)
            assert page.locator(".val").first.inner_text()=="95%"
            assert page.locator(".pct").first.inner_text()=="95%"
            assert page.locator(".tools .mode-flip").inner_text()=="剩余"
            page.locator(".val").first.click()
            assert page.locator(".val").first.inner_text()=="5%"
            assert page.locator(".pct").first.inner_text()=="5%"
            assert page.locator(".tools .mode-flip").inner_text()=="已用"
            assert "距重置" in page.locator(".stamp").first.get_attribute("title")
            assert page.locator(".chev-btn").evaluate("e=>getComputedStyle(e,'::before').content") in ("none","normal")
            assert page.locator(".drawer").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            page.locator(".tools .mode-flip").click()
            if card_w == 280 and not night:
                page.locator(".chev-btn").click()
                page.locator(".item[data-index='1']").click()
                assert page.locator(".group.selected").count() == 1
                page.locator(".chev-btn").press("Escape")
                assert page.locator(".drawer").is_hidden()
                page.locator(".chev-btn").click()
                assert page.locator(".group.selected").count() == 0

                before_n = page.locator(".line").count()
                page.locator(".refresh-btn").click()
                page.wait_for_timeout(50)
                assert page.evaluate("window.reloads") == 1
                page.locator(".prefs-btn").click()
                page.locator("input[aria-label='折叠 0% 项']").uncheck()
                page.locator(".prefs-btn").click()
                after_n = page.locator(".line").count()
                assert after_n > before_n, (before_n, after_n)
                assert page.locator(".drawer").evaluate("e => e.scrollWidth <= e.clientWidth + 1")
                page.locator(".prefs-btn").click()
                page.locator("input[aria-label='横幅显示 Codex']").uncheck()
                assert page.locator(".item").count() == 2
                page.locator("input[aria-label='横幅显示 Codex']").check()
                page.locator("input[aria-label='折叠 0% 项']").check()
                page.locator(".prefs-btn").click()
                assert page.locator(".line").count() == before_n
                page.locator("footer .act.primary").click()
                assert page.evaluate("window.more") == 1

            page.locator(".chev-btn").click()
            assert page.locator(".drawer").is_hidden()

        page.evaluate("""()=>{const t=Date.now();localStorage.setItem('jade.history.v1.local',JSON.stringify([[t-90000000,[['codex',1,t-90000000]]],[t-1200000,[['codex',3,t-1200000]]],[t-600000,[['codex',4,t-600000]]]]));view.setOpen(true)}""")
        page.locator(".tools .mode-btn").click()
        assert page.locator(".plot").count()==1 and "2 个样本" in page.locator(".series").first.inner_text()
        assert "Codex" in page.locator(".advice-text").inner_text() or "Codex" in page.locator(".advice-title").inner_text()
        page.locator(".ranges button").last.click()
        assert "3 个样本" in page.locator(".series").first.inner_text()
        page.evaluate("document.querySelector('#card').style.width='210px'")
        assert page.locator(".drawer").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        page.locator(".tools .mode-btn").click()
        page.evaluate("view.setOpen(false)")
        page.evaluate("""()=>view.update([{instanceId:'codex',driver:'codex',enabled:true,usageLimits:{checkedAt:new Date().toISOString(),windows:[{kind:'weekly',usedPercent:90}]}}],[])""")
        page.evaluate("view.setOpen(true)")
        # Default remaining = 10% for 90% used
        assert page.locator(".pct.hot").inner_text()=="10%"
        assert page.locator(".gauge").evaluate("e=>getComputedStyle(e,'::after').animationName")=="jadePulse"
        assert "10%" in page.locator(".urgent").inner_text()
        page.locator(".val").first.click()
        assert page.locator(".pct.hot").inner_text()=="90%"
        page.locator(".val").first.click()
        page.emulate_media(reduced_motion="reduce")
        assert page.locator(".gauge").first.evaluate("e=>getComputedStyle(e,'::after').animationName")=="none"
        page.evaluate("""()=>view.update([{instanceId:'codex',driver:'codex',enabled:true,usageLimits:{windows:[{kind:'weekly',usedPercent:99.9,resetsAt:new Date(Date.now()+3*86400000).toISOString()}]}}],[])""")
        page.evaluate("view.setOpen(true)")
        assert page.locator(".gauge").evaluate("e=>getComputedStyle(e,'::after').animationName")=="none"
        assert page.locator(".stamp").evaluate("e=>e.textContent.includes(':') && e.scrollWidth<=e.clientWidth+1")
        assert page.locator(".val").inner_text()=="0.1%"
        page.evaluate("view.setOpen(false)")
        # Dynamic DSH carrier channel check + empty-channel check
        now_iso = datetime.now(timezone.utc).isoformat()
        stale_iso = (datetime.now(timezone.utc) - timedelta(minutes=90)).isoformat()
        wb_rows = page.evaluate("""ts => jadeRows([], [{id:'dsh-go',label:'DSH · WorkBuddy',checkedAt:ts,quotaAccounts:[{id:'dsh-go',label:'DSH · WorkBuddy',windows:[{kind:'weekly',usedPercent:15}]}]}])""", now_iso)
        assert wb_rows[0]["name"] == "DSH" and wb_rows[0]["channels"][0]["name"] == "OpenCode Go", wb_rows
        plain_rows = page.evaluate("""ts => jadeRows([], [{id:'dsh-go',label:'DSH',checkedAt:ts,quotaAccounts:[{id:'dsh-go',label:'DSH',windows:[{kind:'weekly',usedPercent:15}]}]}])""", now_iso)
        assert plain_rows[0]["name"] == "DSH" and len(plain_rows[0]["channels"]) == 1, plain_rows

        # Mirror must NOT leak DSH channel onto Codex
        mirror_rows = page.evaluate("""ts => jadeRows([], [{id:'dsh-go',label:'DSH · OpenCode Go',checkedAt:ts,quotaAccounts:[{id:'ag-codex',label:'Codex',windows:[{kind:'weekly',usedPercent:5}]},{id:'dsh-go',label:'DSH · Go',windows:[{kind:'weekly',usedPercent:10}]}]}])""", now_iso)
        by_name = {r["name"]: r["plan"] for r in mirror_rows}
        assert by_name == {"Codex": "", "DSH": ""}, by_name

        # 60-min stale dot test + dynamic zero -> non-zero + hot alert + empty fallback
        page.evaluate("""ts => view.update([{instanceId:'new',enabled:true,displayName:'Test',usageLimits:{checkedAt:ts,windows:[{kind:'weekly',usedPercent:10,resetsAt:new Date(Date.now()+86400000).toISOString()},{kind:'other',label:'Extra',usedPercent:0}]}}],[])""", stale_iso)
        page.locator(".chev-btn").click()
        assert page.locator(".stale-dot").count() == 1
        assert "旧数据" not in page.locator(".drawer").inner_text()
        assert page.locator(".zero-toggle").count() == 0
        assert page.locator(".line").count() == 1
        page.evaluate("""()=>view.update([{instanceId:'new',enabled:true,displayName:'Test',usageLimits:{windows:[{kind:'weekly',usedPercent:10,resetsAt:new Date(Date.now()+86400000).toISOString()},{kind:'other',label:'Extra',usedPercent:92,resetsAt:new Date(Date.now()+600000).toISOString()}]}}],[])""")
        assert page.locator(".stale-dot").count()==1
        page.evaluate("""ts=>view.update([{instanceId:'new',enabled:true,displayName:'Test',usageLimits:{checkedAt:ts,windows:[{kind:'weekly',usedPercent:10},{kind:'other',label:'Extra',usedPercent:92}]}}],[])""",now_iso)
        assert page.locator(".stale-dot").count() == 0
        assert page.locator(".line").count() == 2
        assert page.locator(".val.hot").count() == 1
        assert "8%" in page.locator(".drawer").inner_text()
        page.evaluate("""ts => view.update([{instanceId:'new',enabled:true,displayName:'Test',usageLimits:{checkedAt:ts,windows:[]}}],[])""", now_iso)
        assert page.locator(".line").count() == 2
        assert page.locator(".stale-dot").count() == 1
        assert "上次成功读数" in page.locator(".stale-dot").get_attribute("title")
        assert "8%" in page.locator(".drawer").inner_text()
        page.evaluate("view.update([],[])")
        assert "暂不可用" in page.locator(".drawer").inner_text()
        page.evaluate("view.dispose()")
        browser.close()
        assert not errors, errors

        shot_pair(pw, js, snapshot, out_dir / "额度助手-272-浅色.png", night=False, card_w=272)
        shot_pair(pw, js, snapshot, out_dir / "额度助手-272-深色.png", night=True, card_w=272)
        print("PASS ALL + SAVED SCREENSHOTS")
