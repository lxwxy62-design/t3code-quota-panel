function jadeCreateTrendsModule(ctx) {
  const {
    tr,
    node, svgEl, svgPaths, jadeIcon,
    body, agUid,
    visibleRows, isPoolRow, pct, lineColor, bjDate, flip, details, readSamples,
  } = ctx
  const rowDisp = r => (r && r.key === "balances") ? tr("余额", "Balances") : String((r && r.name) || "")
  function fmtUsd(v) {
    const n = Number(v || 0)
    if (!Number.isFinite(n) || n <= 0) return "$0.00"
    if (n < 0.01) return "<$0.01"
    if (n >= 100) return "$" + n.toFixed(0)
    return "$" + n.toFixed(2)
  }
  function fmtTok(v) {
    const n = Number(v || 0)
    if (!Number.isFinite(n) || n <= 0) return "0"
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B"
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M"
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K"
    return String(Math.round(n))
  }
  function bucketTokens(b) {
    return (Number(b.uncachedInput) || 0) + (Number(b.cacheRead) || 0) + (Number(b.cacheWrite) || 0) + (Number(b.output) || 0) + (Number(b.reasoning) || 0)
  }
  function renderActivityFallback(rangeKey) {
    const usageData = ctx.getUsageData()
    const entry = usageData && usageData[rangeKey]
    const sum = entry && entry.status === "ready" ? entry.summary : null
    const buckets = (sum && Array.isArray(sum.buckets)) ? sum.buckets : []
    if (!buckets.length) return false
    const bySlot = new Map()
    for (const b of buckets) {
      const k = rangeKey === "24h" ? (b.hourStart || b.day) : b.day
      if (!k) continue
      const prev = bySlot.get(k) || { tok: 0, cost: 0 }
      prev.tok += bucketTokens(b)
      prev.cost += Number(b.costUsd) || 0
      bySlot.set(k, prev)
    }
    const pts = [...bySlot.entries()].sort(([a], [b]) => a.localeCompare(b))
    if (!pts.length) return false
    const div = node(body, "div", "series")
    const head = node(div, "div", "series-head")
    const strong = node(head, "strong", "")
    svgPaths(strong, "", ["M4 17l5-5 3 3 7-8", "M16 7h4v4"], 12, 1.8)
    node(strong, "span", "", tr("T3 本地用量活动", "T3 Local Activity"))
    const totalCost = pts.reduce((s, [, v]) => s + v.cost, 0)
    const totalTok = pts.reduce((s, [, v]) => s + v.tok, 0)
    node(head, "small", "", fmtTok(totalTok) + " tok")
    const maxV = Math.max(...pts.map(([, v]) => totalCost > 0 ? v.cost : v.tok), 1)
    const svg = svgEl("svg", {class:"plot", viewBox:"0 0 240 40", preserveAspectRatio:"none", role:"img", "aria-label":tr("T3 本地用量活动趋势","T3 local activity trend")})
    div.append(svg)
    const color = "var(--line-dsh)"
    for (const y of [4, 20, 36]) svg.append(svgEl("path", {d:"M0 "+y+"H240", stroke:"var(--edge-soft)", "stroke-width":1}))
    const defs = svgEl("defs")
    const gid = "jadeAct"+agUid+"_"+ctx.nextId()
    const grad = svgEl("linearGradient", {id:gid, x1:"0", y1:"0", x2:"0", y2:"1"})
    grad.append(svgEl("stop", {offset:"0%", "stop-color":color, "stop-opacity":"0.22"}))
    grad.append(svgEl("stop", {offset:"100%", "stop-color":color, "stop-opacity":"0"}))
    defs.append(grad); svg.append(defs)
    const coords = pts.map(([k, v], i) => {
      const x = pts.length === 1 ? 120 : 4 + (232 * i) / (pts.length - 1)
      const val = totalCost > 0 ? v.cost : v.tok
      const y = 36 - (val / maxV) * 32
      return [x, y, k, v]
    })
    if (coords.length > 1) {
      const line = coords.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ")
      const area = line + " L" + coords.at(-1)[0].toFixed(1) + " 36 L" + coords[0][0].toFixed(1) + " 36 Z"
      svg.append(svgEl("path", {d:area, fill:`url(#${gid})`, stroke:"none"}))
      svg.append(svgEl("path", {d:line, stroke:color, "stroke-width":1.65, fill:"none", "stroke-linejoin":"round", "stroke-linecap":"round"}))
    }
    node(div, "div", "note", tr("额度样本不足 2 个，先展示 " + (rangeKey === "24h" ? "24 小时" : "7 天") + " T3 本地活动" + (totalCost > 0 ? "（" + fmtUsd(totalCost) + "）" : ""), "Fewer than 2 quota samples; showing " + rangeKey + " T3 local activity" + (totalCost > 0 ? " (" + fmtUsd(totalCost) + ")" : "")))
    return true
  }
  function fmtSimpleNum(v){
    const n=Number(v)
    if(!Number.isFinite(n))return "0"
    if(Math.abs(n-Math.round(n))<0.05)return String(Math.round(n))
    return n.toFixed(1)
  }
  function fmtCommaNum(v){
    const s=fmtSimpleNum(v)
    const [ip,fp]=s.split(".")
    const c=ip.replace(/\B(?=(\d{3})+(?!\d))/g,",")
    return fp?c+"."+fp:c
  }
  function fmtWithUnit(v, unit){
    const s = fmtCommaNum(v)
    if (unit === "$" || unit === "¥") return unit + s
    return s
  }
  function matchRelaySlug(r){
    const extraData = ctx.getExtraData()
    const stats=extraData?.history?.relayStats
    if(!stats||typeof stats!=="object")return null
    const keys=Object.keys(stats)
    if(!keys.length)return null
    const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/local$/,"")
    const candidates=[r.key,r.plan,r.name].map(x=>String(x||"").replace(/^dsh:/i,"").replace(/^workbuddy:/i,""))
    for(const k of keys){
      const nk=norm(k)
      if(!nk)continue
      if(candidates.some(c=>{const nc=norm(c);return nc&&(nc===nk||nc.includes(nk)||nk.includes(nc))}))return k
    }
    return null
  }
  function mergedHistorySamples(startMs){
    const byBucket=new Map()
    const local=readSamples().filter(p=>p[0]>=startMs)
    for(const [t,vals] of local){
      const b=Math.floor(t/300000)
      byBucket.set(b,{t,vals,src:"local"})
    }
    const extraData = ctx.getExtraData()
    const bg=Array.isArray(extraData?.history?.samples)?extraData.history.samples:[]
    let bgCount=0
    for(const entry of bg){
      if(!Array.isArray(entry)||!Number.isFinite(entry[0])||!Array.isArray(entry[1]))continue
      if(entry[0]<startMs)continue
      bgCount++
      const b=Math.floor(entry[0]/300000)
      byBucket.set(b,{t:entry[0],vals:entry[1],src:"bg"})
    }
    const sorted=[...byBucket.values()].sort((a,b)=>a.t-b.t).map(x=>[x.t,x.vals])
    return {samples:sorted,hasBg:bgCount>0}
  }
  function attachPlotScrub(svg, readBadge, defaultText, pts, color, endDot) {
    if (!svg || !readBadge || !pts.length) return
    svg.setAttribute("tabindex", "0")
    svg.setAttribute("aria-roledescription", tr("趋势图，按左右方向键查看采样点", "Chart, use Left/Right arrows to inspect points"))
    readBadge.setAttribute("aria-live", "polite")
    const sLine = svgEl("line", { class:"scrub-line", x1:0, y1:4, x2:0, y2:36, stroke:color, "stroke-width":1, "stroke-opacity":"0.55", "stroke-dasharray":"2 2", visibility:"hidden" })
    const sHLine = svgEl("line", { class:"scrub-hline", x1:0, y1:0, x2:240, y2:0, stroke:"var(--sub)", "stroke-width":"0.75", "stroke-opacity":"0.32", "stroke-dasharray":"2 2", visibility:"hidden" })
    const sDot = svgEl("circle", { class:"scrub-dot", cx:0, cy:0, r:2.8, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.4", visibility:"hidden" })
    svg.append(sLine, sHLine, sDot)
    let activeIdx = -1
    const showIdx = (idx) => {
      activeIdx = Math.max(0, Math.min(pts.length - 1, idx))
      const best = pts[activeIdx]
      if (endDot) endDot.setAttribute("visibility", "hidden")
      sLine.setAttribute("x1", best.x.toFixed(1))
      sLine.setAttribute("x2", best.x.toFixed(1))
      sLine.setAttribute("visibility", "visible")
      sHLine.setAttribute("y1", best.y.toFixed(1))
      sHLine.setAttribute("y2", best.y.toFixed(1))
      sHLine.setAttribute("visibility", "visible")
      sDot.setAttribute("cx", best.x.toFixed(1))
      sDot.setAttribute("cy", best.y.toFixed(1))
      sDot.setAttribute("visibility", "visible")
      readBadge.textContent = best.label
      readBadge.classList.add("scrubbing")
    }
    const clearScrub = () => {
      activeIdx = -1
      if (endDot) endDot.setAttribute("visibility", "visible")
      sLine.setAttribute("visibility", "hidden")
      sHLine.setAttribute("visibility", "hidden")
      sDot.setAttribute("visibility", "hidden")
      readBadge.textContent = defaultText
      readBadge.classList.remove("scrubbing")
    }
    svg.addEventListener("pointermove", (ev) => {
      const rect = svg.getBoundingClientRect()
      if (!rect.width) return
      const vx = ((ev.clientX - rect.left) / rect.width) * 240
      let bestIdx = 0, bestDist = Math.abs(pts[0].x - vx)
      for (let i = 1; i < pts.length; i++) {
        const d = Math.abs(pts[i].x - vx)
        if (d < bestDist) { bestIdx = i; bestDist = d }
      }
      showIdx(bestIdx)
    })
    svg.addEventListener("pointerleave", clearScrub)
    svg.addEventListener("blur", clearScrub)
    svg.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") {
        ev.preventDefault()
        showIdx(activeIdx < 0 ? pts.length - 1 : activeIdx - 1)
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault()
        showIdx(activeIdx < 0 ? 0 : activeIdx + 1)
      } else if (ev.key === "Home") {
        ev.preventDefault()
        showIdx(0)
      } else if (ev.key === "End") {
        ev.preventDefault()
        showIdx(pts.length - 1)
      } else if (ev.key === "Escape" && activeIdx >= 0) {
        ev.preventDefault()
        ev.stopPropagation()
        clearScrub()
      }
    })
  }
  function trends(){
    const hours = ctx.getHours()
    const remaining = ctx.getRemaining()
    const extraData = ctx.getExtraData()
    const rows = ctx.getRows()
    const vRows=visibleRows()
    const head=node(body,"div","trend-head")
    const controls=node(head,"div","seg ranges")
    controls.setAttribute("role","group")
    controls.setAttribute("aria-label",tr("趋势时间范围","Trend window"))
    for(const [n,label] of [[24,tr("24 小时","24h")],[168,tr("7 天","7d")]]){
      const btn=node(controls,"button","",label)
      btn.type="button"
      btn.setAttribute("aria-pressed",String(hours===n))
      btn.onclick=()=>{ctx.setHours(n);details()}
    }
    const start=Date.now()-hours*3600000
    const merged=mergedHistorySamples(start)
    const samples=merged.samples
    const modeTag = remaining ? tr("剩余","Left") : tr("已用","Used")
    const captionNode=node(head,"button","trend-caption",modeTag)
    captionNode.type="button"
    captionNode.title=tr("点击切换剩余 / 已用","Click to toggle left / used")
    captionNode.onclick=()=>flip()
    const hasChart=vRows.some(r=>{
      let c=0
      const keys=(r.key==="dsh"||r.key==="dsh-go"||r.key==="dsh:opencode")?["dsh","dsh:opencode","dsh-go"]:[r.key]
      for(const [,vals] of samples){if(vals.some(x=>keys.includes(x?.[0])&&Number.isFinite(x[1])))c++}
      return c>=2
    })
    const normSlug = s => String(s || "").toLowerCase().replace(/^dsh:/, "").replace(/[^a-z0-9\u4e00-\u9fff]/g, "").replace(/local$/, "")
    const relayBals=extraData?.history?.relayBalances||{}
    const relayMeta=extraData?.history?.relayMeta||{}
    const visibleChSlugs = new Set()
    const chBySlug = new Map()
    const ownerBySlug = new Map()
    for (const r of vRows) {
      for (const ch of (r.channels || [])) {
        chBySlug.set(normSlug(ch.id), ch)
        chBySlug.set(normSlug(ch.name), ch)
        ownerBySlug.set(normSlug(ch.id), r)
        ownerBySlug.set(normSlug(ch.name), r)
        visibleChSlugs.add(normSlug(ch.id))
        visibleChSlugs.add(normSlug(ch.name))
      }
      if (isPoolRow(r)) {
        ownerBySlug.set(normSlug(r.key), r)
        ownerBySlug.set(normSlug(r.name), r)
      }
    }
    const allKnownChSlugs = new Set()
    for (const r of rows) {
      for (const ch of (r.channels || [])) {
        allKnownChSlugs.add(normSlug(ch.id))
        allKnownChSlugs.add(normSlug(ch.name))
      }
    }
    const relayEntries = Object.entries(relayBals).filter(([slug, arr]) => {
      if (!Array.isArray(arr) || arr.filter(p=>Array.isArray(p)&&p[0]>=start&&Number.isFinite(p[1])).length < 2) return false
      const nsSlug = normSlug(slug)
      if (allKnownChSlugs.has(nsSlug)) return visibleChSlugs.has(nsSlug)
      return true
    })
    if(!hasChart && !relayEntries.length && renderActivityFallback(hours===24?"24h":"7d")){
      captionNode.textContent=tr("本地活动","Activity")
      captionNode.disabled=true
      captionNode.onclick=null
      return
    }
    for(const r of vRows){
      if(isPoolRow(r) || r.key === "balances" || (Array.isArray(r.items) && r.items.length > 0 && r.items.every(jadeIsBalanceItem)))continue
      const keys=(r.key==="dsh"||r.key==="dsh-go"||r.key==="dsh:opencode")?["dsh","dsh:opencode","dsh-go"]:[r.key]
      const points=[]
      for(const [t,vals] of samples){
        const point=vals.find(x=>keys.includes(x?.[0]))
        if(point&&Number.isFinite(point[1]))points.push([t,point[1]])
      }
      const div=node(body,"div","series")
      const title=node(div,"div","series-head")
      const name=node(title,"strong","")
      jadeIcon(name,r.key,rowDisp(r),r.driver,13)
      const trendTitle = r.key === "dsh" ? "DSH · OpenCode Go" : rowDisp(r)
      node(name,"span","",trendTitle)
      const readBadge = node(title,"small","","")
      if(points.length<2){
        node(div,"div","note",points.length?tr("等待更多采样","Waiting for samples"):tr("暂无采样","No samples yet"))
        continue
      }
      const plotWrap=node(div,"div","plot-wrap")
      const axes=node(plotWrap,"div","plot-axes")
      node(axes,"span","plot-axis top","100%")
      node(axes,"span","plot-axis bot","0%")
      const svg=svgEl("svg",{class:"plot",viewBox:"0 0 240 40",preserveAspectRatio:"none",role:"img","aria-label":rowDisp(r)+" "+modeTag+" "+tr("趋势","trend")})
      plotWrap.append(svg)
      const color=lineColor(r)
      for(const y of [4,20,36]){
        const attrs = {d:"M0 "+y+"H240",stroke:"var(--edge-soft)","stroke-width":1}
        if(y===20) attrs["stroke-dasharray"]="2 3"
        else if(y===4) attrs["stroke-dasharray"]="1 3"
        svg.append(svgEl("path",attrs))
      }
      const defs=svgEl("defs")
      const gid="jadeT"+agUid+"_"+ctx.nextId()
      const grad=svgEl("linearGradient",{id:gid,x1:"0",y1:"0",x2:"0",y2:"1"})
      grad.append(svgEl("stop",{offset:"0%","stop-color":color,"stop-opacity":"0.18"}))
      grad.append(svgEl("stop",{offset:"100%","stop-color":color,"stop-opacity":"0"}))
      defs.append(grad); svg.append(defs)
      let prev,run=[],runs=[],dots=[],resetTicks=[]
      for(const [t,p] of points){
        const pv = remaining ? Math.max(0, 100 - p) : p
        const x=2+236*(t-start)/(hours*3600000),y=36-pv*.32
        const timeGap = prev && t - prev.t >= 21600000
        const resetDrop = prev && p < prev.p - 15
        if(prev && !timeGap && !resetDrop && run.length)run.push([x,y])
        else{
          if(resetDrop && prev)resetTicks.push((prev.x + x) / 2)
          if(run.length>1)runs.push(run)
          run=[[x,y]]
        }
        dots.push([x,y,t,pv,Boolean(resetDrop)])
        prev={t,p,x}
      }
      if(run.length>1)runs.push(run)
      for(const rx of resetTicks){
        svg.append(svgEl("line",{class:"reset-tick",x1:rx.toFixed(1),y1:4,x2:rx.toFixed(1),y2:36,stroke:"var(--sub)","stroke-opacity":"0.32","stroke-width":1,"stroke-dasharray":"2 2"}))
      }
      for(const seg of runs){
        const line=seg.map((q,i)=>(i?"L":"M")+q[0].toFixed(1)+" "+q[1].toFixed(1)).join(" ")
        const area=line+" L"+seg.at(-1)[0].toFixed(1)+" 36 L"+seg[0][0].toFixed(1)+" 36 Z"
        svg.append(svgEl("path",{d:area,fill:`url(#${gid})`,stroke:"none"}))
        svg.append(svgEl("path",{d:line,stroke:color,"stroke-width":1.65,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"}))
      }
      const scrubPts = []
      for(const [x,y,t,pv,wasReset] of dots){
        const shortTag = remaining ? tr("剩 ","Left ") : tr("用 ","Used ")
        scrubPts.push({x,y,label:bjDate(t)+" · "+shortTag+pct(pv)+(wasReset?tr(" · 重置"," · Reset"):"")})
      }
      const dispVals = points.map(x => remaining ? Math.max(0, 100 - x[1]) : x[1])
      const latest=dispVals.at(-1)
      const latestText = pct(latest)
      const extremeLabel = remaining ? tr("最低 ","Min ") + pct(Math.min(...dispVals)) : tr("峰值 ","Peak ") + pct(Math.max(...dispVals))
      const lastPt = dots.at(-1)
      const endDot = lastPt ? svgEl("circle", { class:"end-dot", cx:lastPt[0].toFixed(1), cy:lastPt[1].toFixed(1), r:2.3, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.2" }) : null
      if (endDot) svg.append(endDot)
      readBadge.textContent = latestText
      attachPlotScrub(svg, readBadge, latestText, scrubPts, color, endDot)
      node(div,"div","note",extremeLabel)
    }
    for(const [slug,arr] of relayEntries){
      const pts=arr.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=start).sort((a,b)=>a[0]-b[0])
      if(pts.length<2)continue
      const ns = normSlug(slug)
      const matchedCh = chBySlug.get(ns)
      const ownerRow = ownerBySlug.get(ns)
      const unit = String(relayMeta[slug]?.unit || "")
      const pretty = matchedCh ? matchedCh.name : slug.replace(/-local$/i,"").replace(/(^|-)([a-z])/g,(_,sep,ch)=> (sep?" ":"")+ch.toUpperCase()).replace(/^Workbuddy$/i,"WorkBuddy")
      const ownerPrefix = ownerRow && ownerRow.key !== "balances" && ownerRow.name !== pretty ? ownerRow.name + " · " : (!ownerRow && /workbuddy/i.test(slug) ? "DSH · " : "")
      const div=node(body,"div","series")
      const title=node(div,"div","series-head")
      const name=node(title,"strong","")
      const chBrand = matchedCh ? (matchedCh.brand || jadeBrandKind(pretty, pretty, pretty)) : (/workbuddy/i.test(slug) ? "workbuddy" : jadeBrandKind(pretty, pretty, pretty))
      jadeIcon(name, chBrand, pretty, chBrand, 13)
      node(name,"span","",ownerPrefix+pretty)
      const relayBadge = node(title,"small","","")
      const vals=pts.map(p=>p[1])
      const minV=Math.min(...vals), maxV=Math.max(...vals)
      const pad=Math.max(1,(maxV-minV)*0.15)
      const lo=Math.max(0,minV-pad), hi=maxV+pad
      const span=Math.max(1,hi-lo)
      const plotWrap=node(div,"div","plot-wrap")
      const axes=node(plotWrap,"div","plot-axes")
      node(axes,"span","plot-axis top",fmtWithUnit(hi, unit))
      node(axes,"span","plot-axis bot",fmtWithUnit(lo, unit))
      const svg=svgEl("svg",{class:"plot",viewBox:"0 0 240 40",preserveAspectRatio:"none",role:"img","aria-label":pretty+tr(" 余额走势"," balance trend")})
      plotWrap.append(svg)
      const color = ownerRow && ownerRow.key !== "balances" ? lineColor(ownerRow) : (matchedCh ? "var(--line-balances)" : "var(--line-dsh)")
      for(const y of [4,20,36]){
        const attrs = {d:"M0 "+y+"H240",stroke:"var(--edge-soft)","stroke-width":1}
        if(y===20) attrs["stroke-dasharray"]="2 3"
        else if(y===4) attrs["stroke-dasharray"]="1 3"
        svg.append(svgEl("path",attrs))
      }
      const defs=svgEl("defs")
      const gid="jadeR"+agUid+"_"+ctx.nextId()
      const grad=svgEl("linearGradient",{id:gid,x1:"0",y1:"0",x2:"0",y2:"1"})
      grad.append(svgEl("stop",{offset:"0%","stop-color":color,"stop-opacity":"0.20"}))
      grad.append(svgEl("stop",{offset:"100%","stop-color":color,"stop-opacity":"0"}))
      defs.append(grad);svg.append(defs)
      const coords=pts.map(([t,v])=>{
        const x=pts.length===1?120:2+(236*(t-start))/(hours*3600000)
        const y=36-((v-lo)/span)*30
        return [x,y,t,v]
      })
      const line=coords.map(([x,y],i)=>(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1)).join(" ")
      const area=line+" L"+coords.at(-1)[0].toFixed(1)+" 36 L"+coords[0][0].toFixed(1)+" 36 Z"
      svg.append(svgEl("path",{d:area,fill:`url(#${gid})`,stroke:"none"}))
      svg.append(svgEl("path",{d:line,stroke:color,"stroke-width":1.65,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"}))
      const relayScrubPts = []
      for(const [x,y,t,v] of coords){
        relayScrubPts.push({x,y,label:bjDate(t)+" · "+fmtWithUnit(v, unit)})
      }
      const lastRC = coords.at(-1)
      const rEndDot = lastRC ? svgEl("circle", { class:"end-dot", cx:lastRC[0].toFixed(1), cy:lastRC[1].toFixed(1), r:2.3, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.2" }) : null
      if (rEndDot) svg.append(rEndDot)
      const latestRelayText = fmtWithUnit(pts.at(-1)[1], unit)
      relayBadge.textContent = latestRelayText
      attachPlotScrub(svg, relayBadge, latestRelayText, relayScrubPts, color, rEndDot)
      node(div,"div","note",fmtWithUnit(pts[0][1], unit)+" → "+fmtWithUnit(pts.at(-1)[1], unit))
    }
    const budgets = Array.isArray(extraData?.history?.budgets) ? extraData.history.budgets : []
    if (budgets.length) {
      const box = node(body, "div", "series budget-digest")
      const bh = node(box, "div", "series-head")
      node(bh, "strong", "", tr("预算账本", "Budget Ledgers"))
      node(bh, "small", "", tr(budgets.length + " 项", budgets.length + " total"))
      for (const b of budgets) {
        const cyc = b.budgetCycle === "monthly"
          ? tr("每月 " + (b.budgetResetDay || 1) + " 日", "Monthly day " + (b.budgetResetDay || 1))
          : tr("累计", "Cumulative")
        const cap = Number(b.budgetTotal) > 0 ? (String(b.unit || "$") + fmtSimpleNum(b.budgetTotal)) : tr("纯花费", "Spend-only")
        node(box, "div", "note", String(b.label || b.id) + " · " + cyc + " · " + cap)
      }
    }
  }
  return { fmtSimpleNum, fmtCommaNum, matchRelaySlug, trends }
}
