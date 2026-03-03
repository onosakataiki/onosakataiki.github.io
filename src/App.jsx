import React, { useState, useEffect, useRef } from 'react';

// ═══════════════════════════════════════════
// CONSTANTS & DATA
// ═══════════════════════════════════════════
const TOTAL = 400;
const HALFLIFE_YRS = 5730;

const FP_SITES = [
  { id: 0, letter: 'A', barCol: '#f59e0b', icon: '🏔',
    name: 'SITE NEPAL-A', loc: 'หิมาลัย, เนปาล',
    gps: '28.1°N, 84.6°E', date: '14 Jan 2024',
    strat: 'Glacial till · limestone breccia',
    depth: '3.20 m', spec: 'Femur (hindlimb)', cond: '~70% complete', mass: '6.4 g', code: 'NPL-2024-031',
    species: 'Mammuthus primigenius', emoji: '🦣', boneCol: '#d4b888',
    soilCols: ['#1a1208','#2c1d0e','#3d2912','#4a3218'],
    n0: 32000, n: 2000, pct: 6.25, hl: 4
  },
  { id: 1, letter: 'B', barCol: '#38bdf8', icon: '🏜',
    name: 'SITE MOROCCO-B', loc: 'ซาฮารา, โมร็อกโก',
    gps: '31.3°N, 3.9°W', date: '02 Mar 2024',
    strat: 'Lacustrine silt · aeolian sand',
    depth: '1.80 m', spec: 'Cranium (partial)', cond: '~90% complete', mass: '3.2 g', code: 'MAR-2024-018',
    species: 'Homo sapiens', emoji: '💀', boneCol: '#e0c89a',
    soilCols: ['#1a1505','#2a2010','#3d3015','#4a3a18'],
    n0: 12000, n: 3000, pct: 25, hl: 2
  },
  { id: 2, letter: 'C', barCol: '#4ade80', icon: '🌊',
    name: 'SITE CHILE-C', loc: 'อาตากามา, ชิลี',
    gps: '27.4°S, 70.6°W', date: '22 Feb 2024',
    strat: 'Coastal marine sediment · gravel',
    depth: '4.50 m', spec: 'Rib fragment (thoracic)', cond: '~55% complete', mass: '8.1 g', code: 'CHL-2024-007',
    species: 'Megatherium americanum', emoji: '🦥', boneCol: '#b8c4d4',
    soilCols: ['#050f18','#0a1f35','#0e2d4a','#123555'],
    n0: 24000, n: 3000, pct: 12.5, hl: 3
  }
];

export default function CarbonDecaySimulation() {
  // ── UI STATE ──
  const [activeTab, setActiveTab] = useState('sim');
  const [notif, setNotif] = useState({ show: false, msg: '' });

  const showNotif = (msg) => {
    setNotif({ show: true, msg });
    setTimeout(() => setNotif({ show: false, msg: '' }), 3500);
  };

  // ── SIMULATION STATE ──
  const [simYear, setSimYear] = useState(0);
  const [c14, setC14] = useState(TOTAL);
  const [n14, setN14] = useState(0);
  const [logHalfLife, setLogHalfLife] = useState(1);
  const [chartData, setChartData] = useState({ yrs: [0], c14: [400], n14: [0] });
  const [atoms, setAtoms] = useState(Array.from({ length: TOTAL }, (_, i) => ({ id: i, state: 'c14' })));
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const chartCanvasRef = useRef(null);

  const isPlayingRef = useRef(isPlaying);
  const speedIdxRef = useRef(speedIdx);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    speedIdxRef.current = speedIdx;
  }, [isPlaying, speedIdx]);

  // ── FIELD EXPEDITION STATE ──
  const [fieldView, setFieldView] = useState('picker'); 
  const [labPhase, setLabPhase] = useState('dig'); 
  const [activeSiteIdx, setActiveSiteIdx] = useState(null);
  const [completedSites, setCompletedSites] = useState([false, false, false]);
  
  const [isDigging, setIsDigging] = useState(false);
  const [digProgress, setDigProgress] = useState(0);
  const digCanvasRef = useRef(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [amsProgress, setAmsProgress] = useState(0);
  const amsCanvasRef = useRef(null);
  
  const [isPrinting, setIsPrinting] = useState(false);
  const [printIndex, setPrintIndex] = useState(0);
  const poBodyRef = useRef(null);

  const activeSite = activeSiteIdx !== null ? FP_SITES[activeSiteIdx] : null;

  // ═══════════════════════════════════════════
  // SIMULATION LOGIC (REAL-TIME)
  // ═══════════════════════════════════════════

  // Continuous timer logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPlayingRef.current) {
        setSimYear(y => y + [50, 150, 400][speedIdxRef.current]);
      }
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Sync atoms and data logs based on simYear changes
  useEffect(() => {
    const expectedC14 = Math.max(0, Math.round(TOTAL * Math.pow(0.5, simYear / HALFLIFE_YRS)));
    
    // Decay logic
    if (expectedC14 < c14) {
      const toDecay = c14 - expectedC14;
      setC14(expectedC14);
      setN14(TOTAL - expectedC14);
      
      setAtoms(prev => {
        const c14Indices = prev.map((a, i) => a.state === 'c14' ? i : -1).filter(i => i !== -1);
        for(let i = c14Indices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [c14Indices[i], c14Indices[j]] = [c14Indices[j], c14Indices[i]];
        }
        const toDecaySet = new Set(c14Indices.slice(0, toDecay));
        return prev.map((a, i) => toDecaySet.has(i) ? {...a, state: 'animating'} : a);
      });

      setTimeout(() => {
        setAtoms(prev => prev.map(a => a.state === 'animating' ? {...a, state: 'n14'} : a));
      }, 350);
    }

    // Auto-stop when empty
    if (c14 <= 0 && isPlaying) {
      setIsPlaying(false);
    }

    // History Log exactly at half-life milestones
    const currentHL = Math.floor(simYear / HALFLIFE_YRS);
    if (currentHL >= logHalfLife) {
      setChartData(prev => {
        const newYrs = [...prev.yrs];
        const newC14 = [...prev.c14];
        const newN14 = [...prev.n14];
        for (let hl = logHalfLife; hl <= currentHL; hl++) {
            const exactYr = hl * HALFLIFE_YRS;
            const exactC14 = Math.round(TOTAL * Math.pow(0.5, hl));
            newYrs.push(exactYr);
            newC14.push(exactC14);
            newN14.push(TOTAL - exactC14);
        }
        return { yrs: newYrs, c14: newC14, n14: newN14 };
      });
      setLogHalfLife(currentHL + 1);
      
      if (currentHL === 1) showNotif('⏳ ผ่านมา 5,730 ปี — C-14 เหลือครึ่งหนึ่ง!');
      if (currentHL === 3) showNotif('📌 C-14 เหลือ 50 อะตอม — ลองไปดูแหล่งฟอสซิลได้เลย!');
    }

  }, [simYear, c14, isPlaying, logHalfLife]);

  const resetSim = () => {
    setIsPlaying(false);
    setSimYear(0);
    setC14(TOTAL);
    setN14(0);
    setLogHalfLife(1);
    setChartData({ yrs: [0], c14: [400], n14: [0] });
    setAtoms(Array.from({ length: TOTAL }, (_, i) => ({ id: i, state: 'c14' })));
  };

  // Continuous Chart Rendering
  useEffect(() => {
    const cvs = chartCanvasRef.current;
    if (!cvs || activeTab !== 'sim') return;
    
    const box = cvs.parentElement;
    cvs.width = box.clientWidth - 24;
    cvs.height = Math.max(box.clientHeight - 48, 150);

    const ctx = cvs.getContext('2d');
    const W = cvs.width, H = cvs.height;
    if (!W || !H) return;
    
    const P = {t: 20, r: 12, b: 38, l: 40};
    const pw = W - P.l - P.r, ph = H - P.t - P.b;

    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = '#0d1117'; ctx.fillRect(0,0,W,H);

    // Background Grid
    ctx.strokeStyle = '#21262d'; ctx.lineWidth = 1;
    ctx.font = '9px Space Mono, monospace';
    ctx.fillStyle = '#8b949e'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = P.t + ph * i / 4;
      ctx.beginPath(); ctx.moveTo(P.l, y); ctx.lineTo(P.l + pw, y); ctx.stroke();
      ctx.fillText(Math.round(TOTAL * (1 - i / 4)), P.l - 4, y + 3);
    }

    const maxStep = Math.max(Math.ceil(simYear / HALFLIFE_YRS), 4);
    const xRange = maxStep * HALFLIFE_YRS;
    
    // Dynamic X labels
    ctx.fillStyle = '#8b949e'; ctx.font = '8px Sarabun, sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i <= maxStep; i++) {
      const yr = i * HALFLIFE_YRS;
      const x = P.l + (yr / xRange) * pw;
      const label = yr === 0 ? '0' : yr >= 10000 ? (yr / 1000).toFixed(1) + 'k' : yr.toString();
      ctx.fillText(label, x, H - P.b + 13);
    }
    ctx.fillText('เวลาที่ผ่านไป (ปี)', P.l + pw / 2, H - 3);

    const gx = (yr) => P.l + (yr / xRange) * pw;
    const gy = (v) => P.t + ph - (v / TOTAL) * ph;

    // Combine history with exact current real-time point
    const plotYrs = [...chartData.yrs];
    const plotC14 = [...chartData.c14];
    const plotN14 = [...chartData.n14];
    
    if (simYear > chartData.yrs[chartData.yrs.length - 1]) {
       plotYrs.push(simYear);
       plotC14.push(c14);
       plotN14.push(n14);
    }

    // N14 Area
    if (plotN14.length > 1) {
      ctx.beginPath();
      ctx.moveTo(gx(plotYrs[0]), gy(0));
      plotN14.forEach((v, i) => ctx.lineTo(gx(plotYrs[i]), gy(v)));
      ctx.lineTo(gx(plotYrs[plotYrs.length - 1]), gy(0)); ctx.closePath();
      ctx.fillStyle = 'rgba(63,185,80,.07)'; ctx.fill();
      
      ctx.beginPath();
      plotN14.forEach((v, i) => i === 0 ? ctx.moveTo(gx(plotYrs[i]), gy(v)) : ctx.lineTo(gx(plotYrs[i]), gy(v)));
      ctx.strokeStyle = '#3fb950'; ctx.lineWidth = 1.5; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
    }

    // C14 Area
    ctx.beginPath();
    ctx.moveTo(gx(plotYrs[0]), gy(plotC14[0]));
    plotC14.forEach((v, i) => { if (i > 0) ctx.lineTo(gx(plotYrs[i]), gy(v)); });
    ctx.lineTo(gx(plotYrs[plotYrs.length - 1]), P.t + ph);
    ctx.lineTo(gx(plotYrs[0]), P.t + ph); ctx.closePath();
    ctx.fillStyle = 'rgba(88,166,255,.1)'; ctx.fill();

    // C14 Line
    ctx.beginPath();
    plotC14.forEach((v, i) => i === 0 ? ctx.moveTo(gx(plotYrs[i]), gy(v)) : ctx.lineTo(gx(plotYrs[i]), gy(v)));
    ctx.strokeStyle = '#58a6ff'; ctx.lineWidth = 2; ctx.stroke();

    // Dots for specific history milestones only
    chartData.c14.forEach((v, i) => {
      ctx.beginPath(); ctx.arc(gx(chartData.yrs[i]), gy(v), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#58a6ff'; ctx.fill();
    });

    // Draw Half-life milestone lines & labels
    ctx.strokeStyle = 'rgba(227, 179, 65, 0.4)'; // Yellowish dashed line
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.fillStyle = '#e3b341';
    ctx.font = '9px Sarabun, sans-serif';
    
    for (let i = 1; i < chartData.yrs.length; i++) {
      const x = gx(chartData.yrs[i]);
      const y = gy(chartData.c14[i]);
      
      // Line from Y-axis
      ctx.beginPath(); ctx.moveTo(P.l, y); ctx.lineTo(x, y); ctx.stroke();
      // Line from X-axis
      ctx.beginPath(); ctx.moveTo(x, P.t + ph); ctx.lineTo(x, y); ctx.stroke();
      
      // Label
      ctx.textAlign = 'left';
      ctx.fillText('ครึ่งชีวิตที่ ' + i, x + 5, y - 5);
    }
    ctx.setLineDash([]);

    // Legend
    ctx.fillStyle = '#58a6ff'; ctx.fillRect(P.l, P.t - 6, 14, 3);
    ctx.fillStyle = '#c9d1d9'; ctx.font = '9px Sarabun, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('C-14', P.l + 17, P.t - 2);
    ctx.strokeStyle = '#3fb950'; ctx.lineWidth = 1.5; ctx.setLineDash([4,3]);
    ctx.beginPath(); ctx.moveTo(P.l + 55, P.t - 4); ctx.lineTo(P.l + 69, P.t - 4); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#c9d1d9'; ctx.fillText('N-14', P.l + 72, P.t - 2);
  }, [chartData, simYear, c14, n14, activeTab]);

  // ═══════════════════════════════════════════
  // FIELD EXPEDITION LOGIC
  // ═══════════════════════════════════════════

  const openSite = (idx) => {
    setActiveSiteIdx(idx);
    setFieldView('lab');
    setLabPhase('dig');
    setDigProgress(0);
    setAmsProgress(0);
    setPrintIndex(0);
    setIsDigging(false);
    setIsAnalyzing(false);
    setIsPrinting(false);
  };

  const closeLab = () => {
    setFieldView('picker');
    setActiveSiteIdx(null);
  };

  // Digging Animation
  useEffect(() => {
    let timer;
    if (isDigging && digProgress < 1) {
      timer = setTimeout(() => {
        setDigProgress(p => Math.min(p + 0.013 + Math.random() * 0.007, 1));
      }, 75);
    } else if (isDigging && digProgress >= 1) {
      setIsDigging(false);
      setTimeout(() => setLabPhase('ams'), 700);
    }
    return () => clearTimeout(timer);
  }, [isDigging, digProgress]);

  // Draw Dig Canvas
  useEffect(() => {
    const cvs = digCanvasRef.current;
    if (!cvs || fieldView !== 'lab' || labPhase !== 'dig' || !activeSite) return;
    
    cvs.width = cvs.parentElement.clientWidth;
    cvs.height = 210;
    
    const ctx = cvs.getContext('2d');
    const W = cvs.width, H = cvs.height, sc = activeSite.soilCols, p = digProgress;
    
    ctx.clearRect(0,0,W,H);
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0, sc[0]); g.addColorStop(.3, sc[1]); g.addColorStop(.6, sc[2]); g.addColorStop(1, sc[3]);
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    
    ctx.strokeStyle = 'rgba(196,154,108,.09)'; ctx.lineWidth = 1;
    ctx.font = '8px Space Mono, monospace'; ctx.fillStyle = 'rgba(196,154,108,.26)'; ctx.textAlign = 'left';
    [[.23,'TOPSOIL'],[.46,'SUBSOIL'],[.70,'CLAY / BEDROCK']].forEach(([y,l]) => {
      ctx.beginPath(); ctx.moveTo(0, H*y); ctx.lineTo(W, H*y); ctx.stroke();
      ctx.fillText(l, 7, H*y-3);
    });

    if (p > .05) {
      const hw = W * .4, hx = (W - hw) / 2, hd = H * .75 * p;
      const g2 = ctx.createLinearGradient(0, H*.07, 0, H*.07 + hd);
      g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(1, 'rgba(0,0,0,.28)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.ellipse(W/2, H*.08, hw/2, 10, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillRect(hx, H*.08, hw, hd);
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.beginPath(); ctx.ellipse(W/2, H*.08 + hd, hw/2, 9, 0, 0, Math.PI*2); ctx.fill();
    }

    const ly = H * .07 + H * .73 * p;
    ctx.strokeStyle = 'rgba(245,158,11,.4)'; ctx.setLineDash([4,4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(245,158,11,.65)'; ctx.font = '9px Space Mono, monospace'; ctx.textAlign = 'right';
    ctx.fillText((parseFloat(activeSite.depth) * p).toFixed(2) + ' m', W - 7, ly - 3);

    if (p > .7) {
      const ba = Math.min((p - .7) / .3, 1);
      ctx.globalAlpha = ba;
      const bc = activeSite.boneCol, bx = W / 2, by = H * .72 + H * .05 * p;
      ctx.fillStyle = bc;
      ctx.beginPath(); ctx.ellipse(bx - 26, by, 13, 8, 0, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 26, by, 13, 8, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillRect(bx - 15, by - 4, 32, 8);
      if (ba > .4) {
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        ctx.beginPath(); ctx.ellipse(bx - 26, by - 3, 5, 3, 0, 0, Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }, [digProgress, activeSite, fieldView, labPhase]);

  const handleDigTap = (e) => {
    if (!activeSite || digProgress >= 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    const parent = e.currentTarget.parentElement;
    for (let i = 0; i < 4; i++) {
      const p = document.createElement('div');
      const dx = (Math.random() - .5) * 28, dy = -Math.random() * 18 - 5;
      p.style.cssText = `position:absolute;width:5px;height:5px;border-radius:50%;background:${activeSite.soilCols[2]};left:${e.clientX-r.left}px;top:${e.clientY-r.top}px;pointer-events:none;z-index:5`;
      parent.appendChild(p);
      let t = 0;
      const a = setInterval(() => {
        t += .08;
        p.style.left = (e.clientX - r.left + dx*t) + 'px';
        p.style.top = (e.clientY - r.top + dy*t + 13*t*t) + 'px';
        p.style.opacity = 1 - t;
        if (t >= 1) { clearInterval(a); p.remove(); }
      }, 20);
    }
  };

  // AMS Animation
  useEffect(() => {
    let timer;
    if (isAnalyzing && amsProgress < 100) {
      timer = setTimeout(() => {
        setAmsProgress(p => Math.min(p + 3, 100));
      }, 55);
    } else if (isAnalyzing && amsProgress >= 100) {
      setIsAnalyzing(false);
      setIsPrinting(true);
    }
    return () => clearTimeout(timer);
  }, [isAnalyzing, amsProgress]);

  // Draw AMS Canvas
  useEffect(() => {
    const cvs = amsCanvasRef.current;
    if (!cvs || fieldView !== 'lab' || labPhase !== 'ams' || !activeSite) return;
    const ctx = cvs.getContext('2d'), W = cvs.width, H = cvs.height, p = amsProgress / 100;
    
    ctx.clearRect(0,0,W,H); ctx.fillStyle = '#010810'; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle = 'rgba(56,189,248,.07)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, H*i/4); ctx.lineTo(W, H*i/4); ctx.stroke(); }
    
    if (p < 1) { ctx.fillStyle = 'rgba(56,189,248,.4)'; ctx.fillRect(0, H*p, W, 1); }
    const frac = activeSite.pct / 100;
    
    const pk = (x, h, col, lbl) => {
      if (h <= 0) return;
      const g = ctx.createLinearGradient(0, H-h, 0, H);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x-8, H); ctx.quadraticCurveTo(x, H-h*1.1, x+8, H); ctx.fill();
      if (h > 12) { ctx.fillStyle = col; ctx.font = '8px Space Mono, monospace'; ctx.textAlign = 'center'; ctx.fillText(lbl, x, H-h-3); }
    };
    
    pk(W*.22, H*.88 * Math.min(p*1.3, 1), '#4ade80', '¹²C');
    pk(W*.50, H*.11 * Math.min(p*1.5, 1), 'rgba(74,222,128,.5)', '¹³C');
    pk(W*.78, H*frac*2.5 * Math.min(p*1.5, 1), '#58a6ff', '¹⁴C');
    
    ctx.strokeStyle = 'rgba(56,189,248,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, H-1); ctx.lineTo(W, H-1); ctx.stroke(); ctx.textAlign = 'left';
  }, [amsProgress, activeSite, fieldView, labPhase]);

  // AMS Print lines logic
  const amsTargetLines = React.useMemo(() => {
    if (!activeSite) return [];
    const s = activeSite;
    return [
      {c:'po-sep',v:'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'},
      {c:'po-dim',v:'SPECIMEN ID   : '+s.code},
      {c:'po-dim',v:'SAMPLE MASS   : '+s.mass},
      {c:'po-dim',v:'SPECIES       : '+s.species},
      {c:'po-dim',v:'COLLECTION    : '+s.date},
      {c:'po-sep',v:'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'},
      {c:'po-dim',v:'METHOD        : Accelerator Mass Spec.'},
      {c:'po-dim',v:'STANDARD      : NIST SRM 4990C'},
      {c:'po-dim',v:'CORRECTION    : δ¹³C normalised'},
      {c:'po-sep',v:'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'},
      {c:'po-hi', v:'RESULTS'},
      {c:'po-hi', v:'  pMC (% modern C)  : '+s.pct.toFixed(2)},
      {c:'po-hi', v:'  C-14 measured (N) : '+s.n.toLocaleString()+' atoms'},
      {c:'po-hi', v:'  C-14 ref.   (N₀)  : '+s.n0.toLocaleString()+' atoms'},
      {c:'po-sep',v:'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'},
      {c:'po-dim',v:'Analyst : Dr. S. Ratthaphon, Ph.D.'},
      {c:'po-dim',v:'STATUS  : CERTIFIED  ✓'},
      {c:'po-sep',v:'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'},
    ];
  }, [activeSite]);

  useEffect(() => {
    let timer;
    if (isPrinting && printIndex < amsTargetLines.length) {
      timer = setTimeout(() => {
        setPrintIndex(i => i + 1);
        if (poBodyRef.current) poBodyRef.current.scrollTop = 9999;
      }, 80);
    } else if (isPrinting && printIndex >= amsTargetLines.length) {
      setIsPrinting(false);
      setTimeout(() => setLabPhase('data'), 500);
    }
    return () => clearTimeout(timer);
  }, [isPrinting, printIndex, amsTargetLines.length]);

  const completeFieldReport = () => {
    const newCompleted = [...completedSites];
    newCompleted[activeSiteIdx] = true;
    setCompletedSites(newCompleted);
    showNotif('✓ บันทึกข้อมูล ' + activeSite.name + ' ลงใบงานแล้ว');
    
    closeLab();
    
    if (newCompleted.every(Boolean)) {
      setTimeout(() => {
        const cb = document.getElementById('compare-block');
        if (cb) cb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  };

  // ═══════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════

  const pct = Math.round((c14 / TOTAL) * 100);

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Space+Mono:wght@400;700&display=swap');

        :root {
          --bg: #0d1117;
          --s1: #161b22;
          --s2: #1c2128;
          --bd: #30363d;
          --c14: #58a6ff;
          --n14: #3fb950;
          --acc: #f0883e;
          --pur: #bc8cff;
          --tx: #e6edf3;
          --mu: #8b949e;
          --red: #ff7b72;
          --yel: #e3b341;
        }

        .c14-app * { box-sizing: border-box; }
        
        .c14-app {
          background: var(--bg);
          color: var(--tx);
          font-family: 'Sarabun', sans-serif;
          height: 100vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        /* ── HEADER ── */
        .c14-app header {
          padding: 10px 20px;
          background: var(--s1);
          border-bottom: 1px solid var(--bd);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }

        .c14-app .hd-left { display: flex; align-items: center; gap: 12px; }

        .c14-app .logo {
          width: 32px; height: 32px;
          background: var(--c14); border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Space Mono', monospace; font-size: 10px; font-weight: 700;
          color: var(--bg); flex-shrink: 0;
        }

        .c14-app header h1 { font-size: 15px; font-weight: 700; margin:0; }
        .c14-app header p  { font-size: 11px; color: var(--mu); margin:0; }

        .c14-app .tabs {
          display: flex; gap: 4px;
          background: var(--bg); padding: 4px;
          border-radius: 8px; border: 1px solid var(--bd);
        }

        .c14-app .tab {
          padding: 6px 14px; border-radius: 6px;
          font-size: 12px; font-weight: 600; font-family: 'Sarabun', sans-serif;
          cursor: pointer; border: none;
          background: transparent; color: var(--mu);
          transition: all .2s;
        }
        .c14-app .tab.active { background: var(--s1); color: var(--tx); }

        /* ── BODY ── */
        .c14-app .body {
          display: grid;
          grid-template-columns: 1fr 290px;
          flex: 1;
          overflow: hidden;
        }
        
        .c14-app .body.field-mode {
          grid-template-columns: 1fr;
        }
        .c14-app .body.field-mode .right {
          display: none;
        }

        .c14-app .left {
          padding: 14px 18px;
          border-right: 1px solid var(--bd);
          display: flex;
          flex-direction: column;
          gap: 12px;
          overflow-y: auto;
        }

        .c14-app .tab-panel { display: none; flex-direction: column; gap: 12px; height:100%; }
        .c14-app .tab-panel.active { display: flex; }

        /* ── SIM PANEL ── */
        .c14-app .info-bar {
          background: linear-gradient(90deg, #1a2332, #1c2128);
          border: 1px solid #2d3f55;
          border-radius: 8px;
          padding: 10px 16px;
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: 13px;
          color: #c9d1d9;
        }
        .c14-app .info-bar .year-badge {
          background: var(--acc);
          color: var(--bg);
          font-family: 'Space Mono', monospace;
          font-size: 13px; font-weight: 700;
          padding: 4px 12px; border-radius: 6px;
          white-space: nowrap;
        }
        .c14-app .info-bar p { line-height: 1.5; margin:0; }
        .c14-app .info-bar strong { color: var(--acc); }

        .c14-app .viz-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .c14-app .panel-box {
          background: var(--s1);
          border: 1px solid var(--bd);
          border-radius: 10px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .c14-app .panel-box .ph {
          font-size: 11px; font-weight: 600;
          color: var(--mu); text-transform: uppercase; letter-spacing: .8px;
        }

        .c14-app .grid-hd {
          display: flex; justify-content: space-between;
          align-items: center; font-size: 11px; color: var(--mu);
        }

        .c14-app .legend { display: flex; gap: 10px; }
        .c14-app .leg-item { display: flex; align-items: center; gap: 4px; font-size: 11px; }
        .c14-app .dot { width: 8px; height: 8px; border-radius: 50%; }

        .c14-app #atom-grid {
          display: grid;
          grid-template-columns: repeat(20, 1fr);
          gap: 2px;
        }
        .c14-app .atom {
          width: 100%; aspect-ratio: 1; border-radius: 50%;
          transition: transform .15s;
        }
        .c14-app .atom.c14 { background: var(--c14); box-shadow: 0 0 3px rgba(88,166,255,.5); }
        .c14-app .atom.n14  { background: var(--n14); }
        .c14-app .atom.decay-anim { animation: pop .35s ease forwards; }
        @keyframes pop {
          0%   { transform: scale(1);   opacity: 1; }
          40%  { transform: scale(1.9); opacity: .7; }
          100% { transform: scale(1);   opacity: 1; }
        }

        .c14-app #decay-chart { width: 100%; display: block; min-height: 160px; }

        /* ── RIGHT PANEL ── */
        .c14-app .right {
          padding: 14px;
          background: var(--s1);
          display: flex; flex-direction: column; gap: 10px;
          overflow-y: auto;
        }

        .c14-app .card {
          background: var(--bg); border: 1px solid var(--bd);
          border-radius: 10px; padding: 12px;
        }
        .c14-app .card h3 {
          font-size: 10px; font-weight: 600; color: var(--mu);
          text-transform: uppercase; letter-spacing: .8px; margin: 0 0 9px 0;
        }

        .c14-app .stat-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 4px 0; border-bottom: 1px solid var(--bd); font-size: 12px;
        }
        .c14-app .stat-row:last-of-type { border-bottom: none; }
        .c14-app .sv { font-family: 'Space Mono', monospace; font-size: 13px; font-weight: 700; }
        .c14-app .sv.b { color: var(--c14); } .c14-app .sv.g { color: var(--n14); } .c14-app .sv.o { color: var(--acc); } .c14-app .sv.y { color: var(--yel); }

        .c14-app .year-display {
          text-align: center;
          font-family: 'Space Mono', monospace;
          font-size: 20px; font-weight: 700;
          color: var(--acc); padding: 4px 0;
        }
        .c14-app .year-sub { text-align: center; font-size: 11px; color: var(--mu); margin-top: 2px; }

        .c14-app .ratio-bar { height: 8px; border-radius: 4px; background: var(--bd); overflow: hidden; margin-top: 6px; }
        .c14-app .ratio-fill { height: 100%; background: var(--c14); border-radius: 4px; transition: width .5s ease; }

        .c14-app .phase-row { margin-top: 8px; }
        .c14-app .ph-label  { font-size: 10px; color: var(--mu); margin-bottom: 4px; }
        .c14-app .ph-dots   { display: flex; gap: 4px; flex-wrap: wrap; }
        .c14-app .ph-dot {
          width: 22px; height: 22px; border-radius: 4px;
          background: var(--bd); border: 1px solid var(--bd);
          display: flex; align-items: center; justify-content: center;
          font-size: 9px; color: var(--mu); transition: all .3s;
          font-family: 'Space Mono', monospace;
        }
        .c14-app .ph-dot.done     { background: rgba(63,185,80,.15); border-color: var(--n14); color: var(--n14); }
        .c14-app .ph-dot.current { background: rgba(240,136,62,.15); border-color: var(--acc); color: var(--acc); }

        .c14-app .controls { display: flex; flex-direction: column; gap: 7px; }
        .c14-app .btn {
          width: 100%; padding: 9px; border: none; border-radius: 7px;
          font-family: 'Sarabun', sans-serif; font-size: 13px; font-weight: 600;
          cursor: pointer; transition: all .2s;
        }
        .c14-app .btn-p { background: var(--c14); color: var(--bg); }
        .c14-app .btn-p:hover { background: #79b8ff; transform: translateY(-1px); }
        .c14-app .btn-p:disabled { background: var(--bd); color: var(--mu); cursor: not-allowed; transform: none; }
        .c14-app .btn-g { background: transparent; color: var(--mu); border: 1px solid var(--bd); }
        .c14-app .btn-g:hover { background: var(--s2); color: var(--tx); }
        .c14-app .btn-d { background: transparent; color: var(--red); border: 1px solid var(--red); }
        .c14-app .btn-d:hover { background: rgba(255,123,114,.1); }

        .c14-app .speed-ctrl { background: var(--bg); border: 1px solid var(--bd); border-radius: 8px; padding: 10px; }
        .c14-app .sp-label { display: flex; justify-content: space-between; font-size: 11px; color: var(--mu); margin-bottom: 5px; }
        .c14-app input[type=range] { width: 100%; accent-color: var(--c14); cursor: pointer; }

        .c14-app .hist-card { background: var(--bg); border: 1px solid var(--bd); border-radius: 10px; padding: 12px; }
        .c14-app .hist-card h3 { font-size: 10px; font-weight: 600; color: var(--mu); text-transform: uppercase; letter-spacing: .8px; margin:0 0 8px 0; }

        .c14-app #ht { width: 100%; border-collapse: collapse; font-size: 11px; }
        .c14-app #ht th { text-align: left; padding: 4px 5px; color: var(--mu); font-size: 10px; border-bottom: 1px solid var(--bd); font-weight: 600; }
        .c14-app #ht td { padding: 5px 5px; border-bottom: 1px solid #1c2128; font-family: 'Space Mono', monospace; font-size: 10px; }
        .c14-app #ht tr:last-child td { border-bottom: none; }
        .c14-app #ht td:nth-child(1) { color: var(--mu); }
        .c14-app #ht td:nth-child(2) { color: var(--acc); }
        .c14-app #ht td:nth-child(3) { color: var(--c14); }
        .c14-app #ht td:nth-child(4) { color: var(--n14); }
        .c14-app .hrow td { background: rgba(88,166,255,.04); }

        .c14-app #notif {
          position: fixed; top: 14px; left: 50%;
          transform: translateX(-50%) translateY(-60px);
          background: var(--s1); border: 1px solid var(--acc); color: var(--acc);
          padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600;
          transition: transform .3s; z-index: 200; pointer-events: none;
        }
        .c14-app #notif.show { transform: translateX(-50%) translateY(0); }

        .c14-app .tip { font-size: 11px; color: var(--mu); text-align: center; font-style: italic; padding: 2px; }

        /* ═══ FIELD PANEL ═══ */
        .c14-app .fp-wrap{display:flex;flex-direction:column;gap:0;height:100%;overflow:hidden;}
        
        .c14-app .picker{display:flex;flex-direction:column;gap:12px;overflow-y:auto;padding:16px;flex:1;}
        .c14-app .picker-hd{background:linear-gradient(120deg,#071009,#0d1810);border:1px solid #1c3a22;border-radius:10px;padding:14px 18px;display:flex;gap:14px;align-items:flex-start;}
        .c14-app .phd-icon{font-size:30px;line-height:1;}
        .c14-app .phd-title{font-family:'Space Mono',monospace;font-size:12px;font-weight:700;color:var(--n14);margin-bottom:4px;letter-spacing:.5px;}
        .c14-app .phd-sub{font-size:12px;color:var(--mu);line-height:1.6;}
        .c14-app .site-cards{display:flex;flex-direction:column;gap:8px;}
        .c14-app .scard{display:flex;align-items:stretch;border:1px solid var(--bd);border-radius:10px;overflow:hidden;cursor:pointer;transition:all .2s;background:var(--s1);}
        .c14-app .scard:hover:not(.sc-done){border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.03);transform:translateX(3px);}
        .c14-app .scard.sc-done{opacity:.55;cursor:default;}
        .c14-app .sc-bar{width:4px;flex-shrink:0;}
        .c14-app .sc-icon{width:52px;display:flex;align-items:center;justify-content:center;font-size:22px;background:rgba(0,0,0,.25);flex-shrink:0;}
        .c14-app .sc-body{flex:1;padding:10px 14px;}
        .c14-app .sc-name{font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:3px;}
        .c14-app .sc-desc{font-size:11px;color:var(--mu);line-height:1.55;}
        .c14-app .sc-tag{padding:0 12px;display:flex;align-items:center;font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:var(--mu);white-space:nowrap;}
        .c14-app .sc-tag.done{color:var(--n14);}
        
        .c14-app .compare-block{display:none;flex-direction:column;gap:12px;margin-top:4px;}
        .c14-app .cb-rule{height:1px;background:var(--bd);}
        .c14-app .cb-title{font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:var(--n14);letter-spacing:.8px;}
        .c14-app .cb-table{width:100%;border-collapse:collapse;font-size:11px;}
        .c14-app .cb-table th{padding:6px 10px;background:var(--s2);color:var(--mu);font-size:10px;border:1px solid var(--bd);text-align:left;letter-spacing:.4px;}
        .c14-app .cb-table td{padding:6px 10px;border:1px solid var(--bd);font-family:'Space Mono',monospace;}
        .c14-app .cb-disc{background:rgba(188,140,255,.06);border:1px solid rgba(188,140,255,.2);border-radius:8px;padding:14px;font-size:12px;line-height:1.8;color:#c9d1d9;}
        .c14-app .cb-disc strong{color:var(--pur);}
        
        .c14-app .labshell{display:none;flex-direction:column;flex:1;overflow:hidden;background:var(--s1);border:1px solid var(--bd);border-radius:12px;}
        .c14-app .labshell.on{display:flex;}
        .c14-app .topbar{display:flex;align-items:center;gap:10px;padding:9px 14px;background:rgba(0,0,0,.4);border-bottom:1px solid var(--bd);flex-shrink:0;}
        .c14-app .tb-back{background:none;border:1px solid var(--bd);color:var(--mu);font-family:'Sarabun',sans-serif;font-size:12px;padding:3px 10px;border-radius:5px;cursor:pointer;transition:all .15s;}
        .c14-app .tb-back:hover{border-color:var(--tx);color:var(--tx);}
        .c14-app .tb-crumb{flex:1;font-size:12px;font-weight:600;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .c14-app .tb-phase{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;letter-spacing:.8px;padding:3px 9px;border-radius:3px;background:rgba(63,185,80,.12);color:var(--n14);border:1px solid rgba(63,185,80,.18);}
        
        .c14-app .phase{display:none;flex-direction:column;gap:12px;padding:16px;overflow-y:auto;flex:1;}
        .c14-app .phase.on{display:flex;}
        
        .c14-app .exc-layout{display:grid;grid-template-columns:1fr 210px;gap:12px;min-height:200px;}
        .c14-app .exc-canvas-wrap{position:relative;border:1px solid var(--bd);border-radius:8px;overflow:hidden;cursor:crosshair;}
        .c14-app #exc-cvs{display:block;width:100%;}
        .c14-app .exc-hint-lbl{position:absolute;bottom:9px;left:0;right:0;text-align:center;font-family:'Space Mono',monospace;font-size:9px;color:rgba(196,154,108,.5);pointer-events:none;animation:exc-blink 2.2s infinite;}
        @keyframes exc-blink{0%,100%{opacity:.35}55%{opacity:.9}}
        .c14-app .field-log{background:#08100a;border:1px solid #152212;border-radius:8px;padding:11px;display:flex;flex-direction:column;}
        .c14-app .fl-hd{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;color:#3a6640;letter-spacing:1px;margin-bottom:10px;text-transform:uppercase;}
        .c14-app .fl-entry{display:flex;flex-direction:column;padding:4px 0;border-bottom:1px solid #0f1f10;}
        .c14-app .fl-entry:last-child{border-bottom:none;}
        .c14-app .fl-k{font-family:'Space Mono',monospace;font-size:8px;color:#3a6640;letter-spacing:.6px;text-transform:uppercase;}
        .c14-app .fl-v{font-family:'Space Mono',monospace;font-size:10px;color:#7ab87a;margin-top:1px;line-height:1.3;}
        .c14-app .fl-v.pend{color:#213a22;font-style:italic;}
        .c14-app .exc-bar{height:3px;background:var(--bd);border-radius:2px;overflow:hidden;flex-shrink:0;}
        .c14-app .exc-bar-fill{height:100%;background:linear-gradient(90deg,#92400e,#f59e0b);border-radius:2px;transition:width .2s;width:0%;}
        .c14-app .pf-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;padding:9px;border:none;border-radius:7px;font-family:'Sarabun',sans-serif;font-size:13px;font-weight:700;cursor:pointer;transition:all .2s;}
        .c14-app .pf-amber{background:var(--acc);color:#1a0800;}
        .c14-app .pf-amber:hover{background:#ffa94d;transform:translateY(-1px);}
        .c14-app .pf-amber:disabled{background:var(--bd);color:var(--mu);cursor:not-allowed;transform:none;}
        .c14-app .pf-blue{background:var(--c14);color:#001a30;}
        .c14-app .pf-blue:hover{background:#79b8ff;transform:translateY(-1px);}
        .c14-app .pf-blue:disabled{background:var(--bd);color:var(--mu);cursor:not-allowed;transform:none;}
        .c14-app .pf-green{background:var(--n14);color:#001a08;}
        .c14-app .pf-green:hover{background:#56d364;transform:translateY(-1px);}
        
        .c14-app .ams-layout{display:grid;grid-template-columns:220px 1fr;gap:14px;}
        .c14-app .ams-col-l{display:flex;flex-direction:column;gap:10px;}
        .c14-app .ams-sample{background:rgba(0,0,0,.4);border:1px solid var(--bd);border-radius:8px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;}
        .c14-app .ams-sid{font-family:'Space Mono',monospace;font-size:9px;color:var(--mu);letter-spacing:.5px;}
        .c14-app .ams-sname{font-size:10px;color:var(--mu);font-style:italic;}
        .c14-app .ams-device{background:#010810;border:1px solid rgba(56,189,248,.14);border-radius:8px;overflow:hidden;}
        .c14-app .ams-dev-hd{display:flex;align-items:center;gap:7px;padding:7px 10px;border-bottom:1px solid rgba(56,189,248,.1);font-family:'Space Mono',monospace;font-size:8px;color:rgba(56,189,248,.4);letter-spacing:.8px;}
        .c14-app .dev-led{width:7px;height:7px;border-radius:50%;background:#1a1a1a;flex-shrink:0;transition:all .3s;}
        .c14-app .dev-led.run{background:var(--acc);box-shadow:0 0 5px var(--acc);animation:ledpulse .8s infinite;}
        .c14-app .dev-led.ok{background:var(--n14);box-shadow:0 0 5px var(--n14);}
        @keyframes ledpulse{0%,100%{opacity:1}50%{opacity:.25}}
        .c14-app #ams-cvs{display:block;}
        .c14-app .ams-dev-ft{padding:6px 10px;font-family:'Space Mono',monospace;font-size:8px;color:rgba(56,189,248,.3);letter-spacing:.5px;}
        .c14-app .ams-col-r{display:flex;flex-direction:column;}
        .c14-app .printout{background:#f5f0e6;border-radius:8px;display:flex;flex-direction:column;flex:1;min-height:220px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1);}
        .c14-app .po-hd{background:#251a06;padding:9px 14px;border-radius:8px 8px 0 0;display:flex;flex-direction:column;gap:2px;}
        .c14-app .po-lab{font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:#f5f0e6;letter-spacing:.8px;}
        .c14-app .po-sub{font-family:'Space Mono',monospace;font-size:8px;color:rgba(245,240,230,.45);}
        .c14-app .po-body{padding:10px 14px;font-family:'Space Mono',monospace;font-size:10px;line-height:1.95;color:#1a1006;flex:1;overflow-y:auto;max-height:195px;}
        .c14-app .po-body::-webkit-scrollbar{width:3px;}
        .c14-app .po-body::-webkit-scrollbar-thumb{background:#d0c4a8;}
        .c14-app .po-hi{color:#6e1200;font-weight:700;}
        .c14-app .po-dim{color:#8c7a5a;}
        .c14-app .po-sep{color:#c8b898;}
        
        .c14-app .data-layout{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
        .c14-app .cert{background:#f4efe4;border-radius:10px;overflow:hidden;box-shadow:2px 2px 8px rgba(0,0,0,.35);}
        .c14-app .cert-hd{background:#1e1206;padding:9px 14px;display:flex;justify-content:space-between;}
        .c14-app .cert-hd-l{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;color:#f4efe4;letter-spacing:.9px;}
        .c14-app .cert-hd-r{font-family:'Space Mono',monospace;font-size:9px;color:var(--n14);font-weight:700;}
        .c14-app .cert-fossil{background:#ede7d8;padding:10px 14px;display:flex;align-items:center;gap:12px;}
        .c14-app .cert-fossil-e{font-size:32px;}
        .c14-app .cert-fossil-n{font-size:10px;color:#4a3a1a;line-height:1.55;font-style:italic;}
        .c14-app .cert-data{padding:10px 14px;}
        .c14-app .cd-row{display:flex;justify-content:space-between;align-items:baseline;padding:4px 0;border-bottom:1px solid #e0d4be;font-family:'Space Mono',monospace;font-size:10px;}
        .c14-app .cd-row:last-child{border-bottom:none;}
        .c14-app .cd-k{color:#7a6840;}
        .c14-app .cd-v{font-weight:700;color:#1a1006;}
        .c14-app .cd-v.emp{color:#7a1400;font-size:12px;}
        .c14-app .constants{background:#08101a;border:1px solid rgba(56,189,248,.12);border-radius:8px;padding:12px;margin-top:10px;}
        .c14-app .const-hd{font-family:'Space Mono',monospace;font-size:9px;font-weight:700;color:rgba(56,189,248,.55);letter-spacing:.8px;margin-bottom:9px;}
        .c14-app .const-row{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(56,189,248,.07);font-size:11px;}
        .c14-app .const-row:last-child{border-bottom:none;}
        .c14-app .const-k{color:var(--mu);}
        .c14-app .const-v{font-family:'Space Mono',monospace;font-weight:700;color:var(--c14);}
        .c14-app .data-right{display:flex;flex-direction:column;gap:10px;}
        .c14-app .mission{background:linear-gradient(135deg,#180f24,#130e1e);border:1px solid rgba(188,140,255,.18);border-radius:8px;padding:18px 20px;}
        .c14-app .mission-hd{display:flex;align-items:center;gap:8px;margin-bottom:12px;}
        .c14-app .mission-icon{font-size:22px;}
        .c14-app .mission-title{font-family:'Space Mono',monospace;font-size:14px;font-weight:700;color:var(--pur);}
        .c14-app .mission-body{font-size:13px;color:#ccc5d9;line-height:1.8;}
      `}} />
      
      <div className="c14-app">
        <div id="notif" className={notif.show ? 'show' : ''}>{notif.msg}</div>

        <header>
          <div className="hd-left">
            <div className="logo">C<sup style={{fontSize: '8px'}}>14</sup></div>
            <div>
              <h1>การสลายตัวของ C-14 และการหาอายุฟอสซิล</h1>
              <p>สังเกต บันทึก และค้นพบด้วยตัวเอง</p>
            </div>
          </div>
          <div className="tabs">
            <button className={`tab ${activeTab === 'sim' ? 'active' : ''}`} onClick={() => setActiveTab('sim')}>🔬 Simulation</button>
            <button className={`tab ${activeTab === 'field' ? 'active' : ''}`} onClick={() => setActiveTab('field')}>🌍 สำรวจพื้นที่</button>
          </div>
        </header>

        <div className={`body ${activeTab === 'field' ? 'field-mode' : ''}`}>
          {/* ════ LEFT PANEL ════ */}
          <div className="left">
            
            {/* SIMULATION PANEL */}
            <div className={`tab-panel ${activeTab === 'sim' ? 'active' : ''}`}>
              <div className="info-bar">
                <div>
                  <p>กระดูกชิ้นนี้มี C-14 <strong>400 อะตอม</strong> ตอนสัตว์ยังมีชีวิต<br/>
                  กด เริ่มเวลา แล้วสังเกตกราฟและจำนวนอะตอมที่เปลี่ยนไป</p>
                </div>
                <div className="year-badge">ปีที่ {simYear.toLocaleString()}</div>
              </div>

              <div className="viz-row">
                <div className="panel-box">
                  <div className="grid-hd">
                    <span className="ph">อะตอมในกระดูก</span>
                    <div className="legend">
                      <div className="leg-item"><div className="dot" style={{background: 'var(--c14)'}}></div>C-14</div>
                      <div className="leg-item"><div className="dot" style={{background: 'var(--n14)'}}></div>N-14</div>
                    </div>
                  </div>
                  <div id="atom-grid">
                    {atoms.map(a => (
                      <div key={a.id} className={`atom ${a.state === 'c14' ? 'c14' : a.state === 'n14' ? 'n14' : 'c14 decay-anim'}`} />
                    ))}
                  </div>
                </div>

                <div className="panel-box">
                  <span className="ph">📈 กราฟจำนวน C-14 ตามเวลา</span>
                  <canvas ref={chartCanvasRef} id="decay-chart"></canvas>
                </div>
              </div>
              <p className="tip">💡 สังเกตรูปทรงของกราฟ — มันเป็นเส้นตรงหรือโค้ง? และทุกครั้งที่เวลาผ่านไป 5,730 ปี เกิดอะไรขึ้นกับ C-14?</p>
            </div>

            {/* FIELD EXPEDITION PANEL */}
            <div className={`tab-panel ${activeTab === 'field' ? 'active' : ''}`}>
              <div className="fp-wrap">
                
                {/* SITE PICKER */}
                <div className="picker" style={{ display: fieldView === 'picker' ? 'flex' : 'none' }}>
                  <div className="picker-hd">
                    <div className="phd-icon">🌍</div>
                    <div>
                      <div className="phd-title">PALEONTOLOGY FIELD EXPEDITION</div>
                      <div className="phd-sub">มีรายงานพบซากดึกดำบรรพ์จาก 3 แหล่งทั่วโลก<br/>
                      เลือกพื้นที่ → ขุดค้น → ส่งห้องแล็บวิเคราะห์ C-14 → นำข้อมูลไปคำนวณลงในใบงาน</div>
                    </div>
                  </div>

                  <div className="site-cards">
                    {FP_SITES.map((site, i) => (
                      <div key={i} className={`scard ${completedSites[i] ? 'sc-done' : ''}`} onClick={() => !completedSites[i] && openSite(i)}>
                        <div className="sc-bar" style={{background: site.barCol}}></div>
                        <div className="sc-icon">{site.icon}</div>
                        <div className="sc-body">
                          <div className="sc-name">{site.name} &nbsp;·&nbsp; {site.loc}</div>
                          <div className="sc-desc" dangerouslySetInnerHTML={{__html: `${site.gps} · ระดับ ${site.depth} · ${site.strat}<br>รายงาน: พบชิ้นส่วนกระดูก`}} />
                        </div>
                        <div className={`sc-tag ${completedSites[i] ? 'done' : ''}`}>
                          {completedSites[i] ? '[ ✓ DONE ]' : '[ PENDING ]'}
                        </div>
                      </div>
                    ))}
                  </div>

                  {completedSites.every(Boolean) && (
                    <div className="compare-block" id="compare-block" style={{ display: 'flex' }}>
                      <div className="cb-rule"></div>
                      <div className="cb-title">RAW DATA — สรุปข้อมูลดิบจากทุกแหล่ง</div>
                      <table className="cb-table">
                        <thead><tr>
                          <th>Site</th><th>Species</th><th>Depth</th>
                          <th>C-14 measured (N)</th><th>C-14 reference (N₀)</th><th>% remain</th>
                        </tr></thead>
                        <tbody>
                          {FP_SITES.map((s, i) => (
                            <tr key={i}>
                              <td>{s.emoji} {s.letter}</td>
                              <td style={{fontStyle: 'italic', fontSize: '10px', color: 'var(--mu)'}}>{s.species}</td>
                              <td style={{fontFamily: "'Space Mono', monospace"}}>{s.depth}</td>
                              <td style={{fontFamily: "'Space Mono', monospace", color: 'var(--acc)'}}>{s.n.toLocaleString()}</td>
                              <td style={{fontFamily: "'Space Mono', monospace", color: 'var(--c14)'}}>{s.n0.toLocaleString()}</td>
                              <td style={{fontFamily: "'Space Mono', monospace", color: 'var(--yel)'}}>{s.pct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="cb-disc">
                        <strong>คำถามสำหรับคิดต่อ</strong><br/>
                        จากข้อมูลทั้งหมดในตาราง — ฟอสซิลจาก site ใดน่าจะเก่าที่สุด? เพราะอะไร?<br/>
                        ความลึกของชั้นดินสัมพันธ์กับอายุของฟอสซิลเสมอหรือไม่? ลองใช้ข้อมูลจากการสำรวจนี้อ้างอิง
                      </div>
                    </div>
                  )}
                </div>

                {/* LAB SHELL */}
                <div className={`labshell ${fieldView === 'lab' ? 'on' : ''}`}>
                  <div className="topbar">
                    <button className="tb-back" onClick={closeLab}>← Sites</button>
                    <div className="tb-crumb">{activeSite ? `${activeSite.icon} ${activeSite.name} · ${activeSite.loc}` : '—'}</div>
                    <div className="tb-phase">
                      {labPhase === 'dig' ? 'EXCAVATION' : labPhase === 'ams' ? 'AMS ANALYSIS' : 'LAB REPORT'}
                    </div>
                  </div>

                  {/* PHASE 1: DIG */}
                  <div className={`phase ${labPhase === 'dig' ? 'on' : ''}`}>
                    <div className="exc-layout">
                      <div className="exc-canvas-wrap" onClick={handleDigTap}>
                        <canvas ref={digCanvasRef}></canvas>
                        {digProgress < 1 && <div className="exc-hint-lbl">⛏ TAP TO DIG</div>}
                      </div>
                      <div className="field-log">
                        <div className="fl-hd">📓 Field Log</div>
                        <div className="fl-entry"><div className="fl-k">SITE ID</div><div className="fl-v">{activeSite?.code || '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">GPS</div><div className="fl-v">{activeSite?.gps || '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">DATE</div><div className="fl-v">{activeSite?.date || '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">STRATIGRAPHY</div><div className={`fl-v ${digProgress <= .3 ? 'pend' : ''}`}>{digProgress > .3 ? activeSite?.strat : 'logging…'}</div></div>
                        <div className="fl-entry"><div className="fl-k">DEPTH</div><div className={`fl-v ${digProgress <= .5 ? 'pend' : ''}`}>{digProgress > .5 ? activeSite?.depth : 'measuring…'}</div></div>
                        <div className="fl-entry"><div className="fl-k">SPECIMEN</div><div className={`fl-v ${digProgress <= .5 ? 'pend' : ''}`}>{digProgress > .5 ? activeSite?.spec : '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">CONDITION</div><div className={`fl-v ${digProgress <= .75 ? 'pend' : ''}`}>{digProgress > .75 ? activeSite?.cond : '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">MASS</div><div className={`fl-v ${digProgress <= .75 ? 'pend' : ''}`}>{digProgress > .75 ? activeSite?.mass : '—'}</div></div>
                        <div className="fl-entry"><div className="fl-k">LAB CODE</div><div className={`fl-v ${digProgress <= .75 ? 'pend' : ''}`}>{digProgress > .75 ? activeSite?.code : '—'}</div></div>
                      </div>
                    </div>
                    <div className="exc-bar"><div className="exc-bar-fill" style={{ width: `${digProgress * 100}%` }}></div></div>
                    <button className="pf-btn pf-amber" disabled={isDigging || digProgress >= 1} onClick={() => setIsDigging(true)}>
                      {digProgress >= 1 ? '✓ Specimen collected' : isDigging ? '⛏ Excavating…' : '⛏ เริ่มขุดค้น'}
                    </button>
                  </div>

                  {/* PHASE 2: AMS */}
                  <div className={`phase ${labPhase === 'ams' ? 'on' : ''}`}>
                    <div className="ams-layout">
                      <div className="ams-col-l">
                        <div className="ams-sample">
                          <div className="ams-sid">SAMPLE: {activeSite?.code}</div>
                          <div>
                            {activeSite && (
                              <svg width="110" height="52" viewBox="0 0 110 52">
                                <ellipse cx="17" cy="32" rx="15" ry="10" fill={activeSite.boneCol} opacity=".88"/>
                                <ellipse cx="93" cy="32" rx="15" ry="10" fill={activeSite.boneCol} opacity=".88"/>
                                <rect x="30" y="27" width="52" height="10" rx="4" fill={activeSite.boneCol}/>
                                <ellipse cx="17" cy="27" rx="7" ry="4.5" fill="white" opacity=".18"/>
                              </svg>
                            )}
                          </div>
                          <div className="ams-sname">{activeSite?.emoji} {activeSite?.species}</div>
                        </div>
                        <div className="ams-device">
                          <div className="ams-dev-hd">
                            <div className={`dev-led ${isAnalyzing ? 'run' : amsProgress >= 100 ? 'ok' : ''}`}></div>
                            <span>AMS-2400 ACCELERATOR MASS SPECTROMETER</span>
                          </div>
                          <canvas ref={amsCanvasRef} width="220" height="115" style={{ display: 'block' }}></canvas>
                          <div className="ams-dev-ft">
                            {isAnalyzing ? 'ANALYZING ISOTOPE RATIOS…' : amsProgress >= 100 ? 'ANALYSIS COMPLETE' : '[ STANDBY ]'}
                          </div>
                        </div>
                      </div>
                      <div className="ams-col-r">
                        <div className="printout">
                          <div className="po-hd">
                            <div className="po-lab">◈ ISOTECH RADIOCARBON LABORATORIES</div>
                            <div className="po-sub">Certified AMS Analysis · ISO/IEC 17025:2017</div>
                          </div>
                          <div className="po-body" ref={poBodyRef}>
                            {printIndex === 0 && <span className="po-dim">Awaiting sample insertion…</span>}
                            {amsTargetLines.slice(0, printIndex).map((line, i) => (
                              <div key={i} className={line.c}>{line.v}</div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <button className="pf-btn pf-blue" disabled={isAnalyzing || amsProgress > 0} onClick={() => setIsAnalyzing(true)}>
                      {amsProgress >= 100 ? '✓ Done' : isAnalyzing ? '⚡ Analyzing…' : '⚡ Insert Sample & Run AMS'}
                    </button>
                  </div>

                  {/* PHASE 3: DATA (NO REVEAL, NO NOTEBOOK) */}
                  <div className={`phase ${labPhase === 'data' ? 'on' : ''}`}>
                    <div className="data-layout">
                      <div>
                        <div className="cert">
                          <div className="cert-hd">
                            <span className="cert-hd-l">◈ ISOTECH LABS — CERTIFIED REPORT</span>
                            <span className="cert-hd-r">✓ VERIFIED</span>
                          </div>
                          <div className="cert-fossil">
                            <div className="cert-fossil-e">{activeSite?.emoji}</div>
                            <div className="cert-fossil-n">
                              <em>{activeSite?.species}</em><br/>
                              {activeSite?.icon} {activeSite?.loc} · {activeSite?.code}<br/>
                              Depth: {activeSite?.depth} · {activeSite?.spec}
                            </div>
                          </div>
                          <div className="cert-data">
                            <div className="cd-row"><span className="cd-k">Preservation</span><span className="cd-v">{activeSite?.cond}</span></div>
                            <div className="cd-row"><span className="cd-k">Sample mass</span><span className="cd-v">{activeSite?.mass}</span></div>
                            <div className="cd-row"><span className="cd-k">pMC (% modern)</span><span className="cd-v emp">{activeSite?.pct}%</span></div>
                            <div className="cd-row"><span className="cd-k">C-14 measured (N)</span><span className="cd-v emp">{activeSite?.n.toLocaleString()} atoms</span></div>
                            <div className="cd-row"><span className="cd-k">C-14 reference (N₀)</span><span className="cd-v emp">{activeSite?.n0.toLocaleString()} atoms</span></div>
                          </div>
                        </div>
                        <div className="constants">
                          <div className="const-hd">KNOWN CONSTANTS</div>
                          <div className="const-row"><span className="const-k">Half-life of C-14</span><span className="const-v">5,730 yr</span></div>
                          <div className="const-row"><span className="const-k">C-14 at time of death (N₀)</span><span className="const-v">{activeSite?.n0.toLocaleString()} atoms</span></div>
                          <div className="const-row"><span className="const-k">Reliable dating range</span><span className="const-v">≤ ~50,000 yr</span></div>
                        </div>
                      </div>
                      
                      <div className="data-right">
                        <div className="mission" style={{flex: 1}}>
                          <div className="mission-hd">
                            <div className="mission-icon">🧭</div>
                            <div className="mission-title">FIELD ASSIGNMENT</div>
                          </div>
                          <div className="mission-body">
                            คุณได้รับผลวิเคราะห์จากห้องแล็บแล้ว<br/>
                            ข้อมูลทั้งหมดที่จำเป็นอยู่ในใบรับรองด้านซ้าย<br/><br/>
                            <strong style={{color: 'var(--pur)'}}>ภารกิจ:</strong><br/>
                            จงนำข้อมูล C-14 ที่วัดได้ ไปคำนวณหา <strong>อายุของฟอสซิลชิ้นนี้เป็นปี</strong> <br/>และบันทึกผลลงในใบงานของนักเรียน
                          </div>
                          
                          <div style={{marginTop: 'auto', paddingTop: '20px'}}>
                            <button className="pf-btn pf-green" onClick={completeFieldReport}>
                              ✓ บันทึกลงใบงานเรียบร้อย & ไปพื้นที่อื่นต่อ
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>

          {/* ════ RIGHT PANEL (ONLY VISIBLE IN SIMULATION) ════ */}
          <div className="right">
            <div className="card">
              <h3>⏱ เวลาที่ผ่านไป</h3>
              <div className="year-display">{simYear.toLocaleString()}</div>
              <div className="year-sub">ปี นับจากสัตว์ตาย</div>
              <div className="phase-row">
                <div className="ph-label">แต่ละช่วง = 5,730 ปี</div>
                <div className="ph-dots">
                  {Array.from({length: 8}).map((_, i) => {
                    const yr = (i + 1) * HALFLIFE_YRS;
                    const label = yr >= 10000 ? (yr / 1000).toFixed(1) + 'k' : yr;
                    const isPassed = simYear >= yr;
                    const isCurrent = simYear < yr && simYear >= i * HALFLIFE_YRS;
                    return (
                      <div key={i} className={`ph-dot ${isPassed ? 'done' : isCurrent ? 'current' : ''}`}>
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="card">
              <h3>📊 อะตอมในกระดูก</h3>
              <div className="stat-row">
                <span>C-14 เหลืออยู่</span>
                <span className="sv b">{c14}</span>
              </div>
              <div className="stat-row">
                <span>N-14 ที่เกิดขึ้น</span>
                <span className="sv g">{n14}</span>
              </div>
              <div className="stat-row">
                <span>สัดส่วน C-14</span>
                <span className="sv o">{pct}%</span>
              </div>
              <div className="ratio-bar"><div className="ratio-fill" style={{ width: `${pct}%` }}></div></div>
            </div>

            <div className="controls">
              <button className="btn btn-p" disabled={c14 <= 0} onClick={() => setIsPlaying(!isPlaying)}>
                {c14 <= 0 ? '✓ C-14 หมดแล้ว' : isPlaying ? '⏸ หยุดเวลา' : '▶ เริ่มเวลา'}
              </button>
              <button className="btn btn-d" onClick={resetSim}>
                ↺ รีเซ็ต
              </button>
            </div>

            <div className="speed-ctrl">
              <div className="sp-label"><span>ความเร็ว</span><span>{['ช้า', 'ปกติ', 'เร็ว'][speedIdx]}</span></div>
              <input type="range" min="1" max="3" value={speedIdx + 1} onChange={(e) => setSpeedIdx(parseInt(e.target.value) - 1)} />
            </div>

            <div className="hist-card">
              <h3>📋 ตารางบันทึก</h3>
              <table id="ht">
                <thead>
                  <tr><th>ปีที่ผ่านไป</th><th>C-14</th><th>N-14</th></tr>
                </thead>
                <tbody>
                  {chartData.yrs.map((yr, i) => (
                    <tr key={i} className="hrow">
                      <td>{yr.toLocaleString()}</td>
                      <td>{chartData.c14[i]}</td>
                      <td>{chartData.n14[i]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}