import { useState, useEffect, useRef } from "react";

// ─── TIMETABLE DEFINITION ───────────────────────────────────────────────────
const TIMETABLE = [
  { id: "b1",  start: "6:00",  end: "6:30",  type: "fixed",    label: "Wake / Fresh / Break", color: "#000000" },
  { id: "e1",  start: "6:30",  end: "8:30",  type: "editable" },
  { id: "b2",  start: "8:30",  end: "9:00",  type: "break",    label: "Break",                color: "#000000" },
  { id: "e2",  start: "9:00",  end: "10:30", type: "editable" },
  { id: "e3",  start: "10:30", end: "12:00", type: "editable" },
  { id: "b3",  start: "12:00", end: "12:30", type: "break",    label: "Break",                color: "#000000" },
  { id: "e4",  start: "12:30", end: "14:00", type: "editable" },
  { id: "e5",  start: "14:00", end: "15:30", type: "editable" },
  { id: "b4",  start: "15:30", end: "15:45", type: "break",    label: "Break",                color: "#000000" },
  { id: "e6",  start: "15:45", end: "17:15", type: "editable" },
  { id: "b5",  start: "17:15", end: "17:30", type: "break",    label: "Break",                color: "#000000" },
  { id: "e7",  start: "17:30", end: "19:00", type: "editable" },
  { id: "b6",  start: "19:00", end: "19:10", type: "break",    label: "Break",                color: "#000000" },
  { id: "e8",  start: "19:10", end: "20:40", type: "editable" },
  { id: "b7",  start: "20:40", end: "21:00", type: "break",    label: "Break",                color: "#000000" },
  { id: "e9",  start: "21:00", end: "22:00", type: "editable" },
  { id: "e10", start: "22:00", end: "22:45", type: "editable" },
  { id: "e11", start: "22:45", end: "23:00", type: "editable" },
  { id: "s1",  start: "23:00", end: "6:00",  type: "sleep",    label: "Sleep",                color: "#1a1a2e" },
];

const WORK_TYPES = ["Revision (Full)", "Revision (Old Class)", "Homework", "Notes Making", "Classes"];
const SUBJECTS   = ["Physical Chemistry", "Organic Chemistry", "Inorganic Chemistry", "Physics", "Maths"];

const SUBJECT_COLORS = {
  "Physical Chemistry":  { bg: "#1e3a5f", accent: "#3b82f6", glow: "rgba(59,130,246,0.4)" },
  "Organic Chemistry":   { bg: "#2d1b4e", accent: "#a855f7", glow: "rgba(168,85,247,0.4)" },
  "Inorganic Chemistry": { bg: "#1a3a2a", accent: "#22c55e", glow: "rgba(34,197,94,0.4)"  },
  "Physics":             { bg: "#3a2000", accent: "#f97316", glow: "rgba(249,115,22,0.4)"  },
  "Maths":               { bg: "#3a0a0a", accent: "#ef4444", glow: "rgba(239,68,68,0.4)"   },
};

function parseMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

function blockMinutes(b) {
  const s = parseMinutes(b.start);
  let e   = parseMinutes(b.end);
  if (b.id === "s1") e += 24 * 60; // sleep wraps
  return e - s;
}

const TOTAL_MIN = 24 * 60;

// ─── SVG RING ───────────────────────────────────────────────────────────────
function polarToXY(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx, cy, r, startMin, durationMin) {
  const startDeg = (startMin / TOTAL_MIN) * 360;
  const endDeg   = ((startMin + durationMin) / TOTAL_MIN) * 360;
  const large    = durationMin / TOTAL_MIN > 0.5 ? 1 : 0;
  const s        = polarToXY(cx, cy, r, startDeg);
  const e        = polarToXY(cx, cy, r, endDeg);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

function TimeRing({ data, onArcHover, onArcClick, highlightId, currentBlockId }) {
  const cx = 200, cy = 200, r = 150, stroke = 28;
  const [tooltip, setTooltip] = useState(null);

  const arcs = TIMETABLE.map(block => {
    let startMin = parseMinutes(block.start);
    let dur      = blockMinutes(block);
    if (block.id === "s1") { startMin = parseMinutes("23:00"); dur = (6 * 60); }
    const row    = data[block.id] || {};
    let color    = block.color || "#333";
    if (block.type === "editable" && row.subject) {
      color = SUBJECT_COLORS[row.subject]?.accent || "#555";
    } else if (block.type === "editable") {
      color = "#2a2a3a";
    }
    return { block, startMin, dur, color, row };
  });

  const hourTicks = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <svg width="400" height="400" style={{ display: "block" }}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glowStrong">
            <feGaussianBlur stdDeviation="6" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* Track */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={stroke + 4}/>

        {/* Arcs */}
        {arcs.map(({ block, startMin, dur, color, row }) => {
          const isActive  = block.id === currentBlockId;
          const isHigh    = block.id === highlightId;
          const path      = arcPath(cx, cy, r, startMin, dur);
          return (
            <path
              key={block.id}
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={isHigh ? stroke + 6 : stroke}
              strokeLinecap="round"
              filter={isActive || isHigh ? "url(#glowStrong)" : undefined}
              opacity={isHigh ? 1 : isActive ? 0.95 : 0.75}
              style={{ cursor: block.type === "editable" ? "pointer" : "default", transition: "all 0.3s ease" }}
              onMouseEnter={e => {
                const rect = e.currentTarget.closest("svg").getBoundingClientRect();
                setTooltip({ block, row, x: e.clientX - rect.left, y: e.clientY - rect.top });
                onArcHover && onArcHover(block.id);
              }}
              onMouseLeave={() => { setTooltip(null); onArcHover && onArcHover(null); }}
              onClick={() => block.type === "editable" && onArcClick && onArcClick(block.id)}
            />
          );
        })}

        {/* Hour ticks */}
        {hourTicks.map(h => {
          const deg    = (h / 24) * 360 - 90;
          const rad    = (deg * Math.PI) / 180;
          const isMajor = h % 6 === 0;
          const ri     = r - stroke / 2 - 4;
          const ro     = r + stroke / 2 + (isMajor ? 8 : 3);
          return (
            <line
              key={h}
              x1={cx + ri * Math.cos(rad)} y1={cy + ri * Math.sin(rad)}
              x2={cx + ro * Math.cos(rad)} y2={cy + ro * Math.sin(rad)}
              stroke={isMajor ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.15)"}
              strokeWidth={isMajor ? 2 : 1}
            />
          );
        })}

        {/* Hour labels */}
        {[0, 6, 12, 18].map(h => {
          const deg = (h / 24) * 360 - 90;
          const rad = (deg * Math.PI) / 180;
          const rr  = r + stroke / 2 + 22;
          return (
            <text
              key={h}
              x={cx + rr * Math.cos(rad)}
              y={cy + rr * Math.sin(rad)}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(255,255,255,0.5)"
              fontSize="11"
              fontFamily="'SF Pro Display', system-ui, sans-serif"
            >
              {h === 0 ? "12A" : h === 12 ? "12P" : `${h}`}
            </text>
          );
        })}

        {/* Center */}
        <circle cx={cx} cy={cy} r={80} fill="rgba(10,10,20,0.7)" stroke="rgba(255,255,255,0.08)" strokeWidth={1}/>
        <text x={cx} y={cy - 10} textAnchor="middle" fill="rgba(255,255,255,0.9)" fontSize="13"
          fontFamily="'SF Pro Display', system-ui" fontWeight="600" letterSpacing="2">
          24H
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10"
          fontFamily="'SF Pro Display', system-ui">
          PLANNER
        </text>
      </svg>

      {tooltip && (
        <div style={{
          position: "absolute", left: tooltip.x + 10, top: tooltip.y - 10,
          background: "rgba(15,15,25,0.95)", backdropFilter: "blur(20px)",
          border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12,
          padding: "10px 14px", pointerEvents: "none", zIndex: 100,
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)", minWidth: 160,
        }}>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 4 }}>
            {tooltip.block.start} → {tooltip.block.end}
          </div>
          {tooltip.block.type !== "editable" ? (
            <div style={{ fontSize: 13, color: "#fff", fontWeight: 600 }}>{tooltip.block.label}</div>
          ) : (
            <>
              <div style={{ fontSize: 13, color: "#fff", fontWeight: 600 }}>
                {tooltip.row.subject || "—"}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>
                {tooltip.row.workType || "Not assigned"}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── CUSTOM SELECT ───────────────────────────────────────────────────────────
function Select({ value, onChange, options, placeholder, accentColor }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", minWidth: 140 }}>
      <div
        onClick={() => setOpen(p => !p)}
        style={{
          padding: "6px 10px", borderRadius: 8, cursor: "pointer",
          background: value ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)",
          border: `1px solid ${open ? (accentColor || "rgba(255,255,255,0.3)") : "rgba(255,255,255,0.1)"}`,
          color: value ? "#fff" : "rgba(255,255,255,0.35)",
          fontSize: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6,
          transition: "all 0.2s ease",
          boxShadow: open && accentColor ? `0 0 12px ${accentColor}44` : "none",
        }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {value || placeholder}
        </span>
        <span style={{
          transform: open ? "rotate(180deg)" : "rotate(0deg)",
          transition: "transform 0.2s ease", fontSize: 9, opacity: 0.5, flexShrink: 0,
        }}>▼</span>
      </div>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 200,
          background: "rgba(12,12,22,0.97)", backdropFilter: "blur(30px)",
          border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10,
          overflow: "hidden", boxShadow: "0 16px 48px rgba(0,0,0,0.7)",
          animation: "fadeDown 0.15s ease",
        }}>
          <div
            onClick={() => { onChange(""); setOpen(false); }}
            style={{
              padding: "7px 10px", fontSize: 12, color: "rgba(255,255,255,0.3)",
              cursor: "pointer", transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            — clear —
          </div>
          {options.map(opt => (
            <div
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              style={{
                padding: "7px 10px", fontSize: 12,
                color: value === opt ? (accentColor || "#fff") : "rgba(255,255,255,0.75)",
                cursor: "pointer", transition: "background 0.15s",
                background: value === opt ? "rgba(255,255,255,0.06)" : "transparent",
                fontWeight: value === opt ? 600 : 400,
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"}
              onMouseLeave={e => e.currentTarget.style.background = value === opt ? "rgba(255,255,255,0.06)" : "transparent"}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── TABLE ROW ───────────────────────────────────────────────────────────────
function TableRow({ block, rowData, onChange, highlighted, isActive, onRef }) {
  const rowRef = useRef();
  const [hover, setHover] = useState(false);
  const [noteFocus, setNoteFocus] = useState(false);
  const sc = block.type === "editable" && rowData?.subject ? SUBJECT_COLORS[rowData.subject] : null;

  useEffect(() => {
    if (highlighted && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlighted]);

  if (onRef) onRef(block.id, rowRef);

  const rowBg = () => {
    if (highlighted) return sc ? `${sc.bg}cc` : "rgba(255,255,255,0.08)";
    if (rowData?.done) return sc ? `${sc.bg}88` : "rgba(255,255,255,0.04)";
    if (hover && block.type === "editable") return sc ? `${sc.bg}66` : "rgba(255,255,255,0.04)";
    if (block.type === "break" || block.type === "fixed") return "rgba(0,0,0,0.5)";
    if (block.type === "sleep") return "rgba(10,10,30,0.8)";
    return "transparent";
  };

  const borderLeft = () => {
    if (block.type === "sleep") return "3px solid #2a2a4a";
    if (block.type === "break" || block.type === "fixed") return "3px solid #111";
    if (sc) return `3px solid ${sc.accent}`;
    if (isActive) return "3px solid rgba(255,255,255,0.3)";
    return "3px solid transparent";
  };

  return (
    <tr
      ref={rowRef}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: rowBg(),
        borderLeft: borderLeft(),
        transition: "all 0.25s ease",
        boxShadow: highlighted && sc ? `inset 0 0 20px ${sc.glow}` : isActive ? "inset 0 0 12px rgba(255,255,255,0.05)" : "none",
      }}>

      {/* Time */}
      <td style={{ padding: "10px 14px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
        <span style={{
          fontSize: 12, fontFamily: "'SF Mono', 'Fira Code', monospace",
          color: block.type === "sleep" ? "#3a3a5a" : block.type !== "editable" ? "rgba(255,255,255,0.3)" : isActive ? "#fff" : "rgba(255,255,255,0.6)",
          fontWeight: isActive ? 700 : 400,
        }}>
          {block.start}–{block.end}
        </span>
        {isActive && (
          <span style={{
            display: "inline-block", width: 6, height: 6, borderRadius: "50%",
            background: sc?.accent || "#fff", marginLeft: 6,
            animation: "pulse 1.5s infinite",
          }}/>
        )}
      </td>

      {/* Fixed / Break / Sleep rows */}
      {block.type !== "editable" ? (
        <>
          <td colSpan={3} style={{ padding: "10px 14px" }}>
            <span style={{
              fontSize: 12, letterSpacing: 1,
              color: block.type === "sleep" ? "#2a2a4a" : "rgba(255,255,255,0.2)",
              fontWeight: 500, textTransform: "uppercase",
            }}>
              {block.label}
            </span>
          </td>
          <td style={{ padding: "10px 14px" }}/>
        </>
      ) : (
        <>
          {/* Work Type */}
          <td style={{ padding: "8px 10px" }}>
            <Select
              value={rowData?.workType || ""}
              onChange={v => onChange({ ...rowData, workType: v })}
              options={WORK_TYPES}
              placeholder="Work Type"
              accentColor={sc?.accent}
            />
          </td>

          {/* Subject */}
          <td style={{ padding: "8px 10px" }}>
            <Select
              value={rowData?.subject || ""}
              onChange={v => onChange({ ...rowData, subject: v })}
              options={SUBJECTS}
              placeholder="Subject"
              accentColor={sc?.accent}
            />
          </td>

          {/* Notes */}
          <td style={{ padding: "8px 10px" }}>
            <input
              value={rowData?.notes || ""}
              onChange={e => onChange({ ...rowData, notes: e.target.value })}
              onFocus={() => setNoteFocus(true)}
              onBlur={() => setNoteFocus(false)}
              placeholder="Notes…"
              style={{
                width: "100%", background: "transparent",
                border: `1px solid ${noteFocus ? (sc?.accent || "rgba(255,255,255,0.4)") : "rgba(255,255,255,0.08)"}`,
                borderRadius: 8, padding: "5px 9px", color: "#fff", fontSize: 12, outline: "none",
                boxShadow: noteFocus && sc ? `0 0 10px ${sc.glow}` : "none",
                transition: "all 0.2s ease",
              }}
            />
          </td>

          {/* Done */}
          <td style={{ padding: "8px 14px", textAlign: "center" }}>
            <label style={{ cursor: "pointer", display: "inline-flex", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={rowData?.done || false}
                onChange={e => onChange({ ...rowData, done: e.target.checked })}
                style={{ display: "none" }}
              />
              <div style={{
                width: 22, height: 22, borderRadius: 6,
                border: `2px solid ${rowData?.done ? (sc?.accent || "#22c55e") : "rgba(255,255,255,0.2)"}`,
                background: rowData?.done ? (sc?.accent || "#22c55e") : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s ease",
                boxShadow: rowData?.done && sc ? `0 0 10px ${sc.glow}` : "none",
              }}>
                {rowData?.done && (
                  <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                    <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
            </label>
          </td>
        </>
      )}
    </tr>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData]           = useState({});
  const [highlight, setHighlight] = useState(null);
  const [ringHover, setRingHover] = useState(null);
  const rowRefs                   = useRef({});

  // Current time block
  const [currentBlock, setCurrentBlock] = useState(null);
  useEffect(() => {
    const update = () => {
      const now  = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const found = TIMETABLE.find(b => {
        const s = parseMinutes(b.start);
        const e = b.id === "s1" ? parseMinutes(b.end) + TOTAL_MIN : parseMinutes(b.end);
        return mins >= s && mins < e;
      });
      setCurrentBlock(found?.id || null);
    };
    update();
    const iv = setInterval(update, 60000);
    return () => clearInterval(iv);
  }, []);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("tbp_data_v2");
      if (saved) setData(JSON.parse(saved));
    } catch {}
  }, []);

  // Auto-save
  useEffect(() => {
    localStorage.setItem("tbp_data_v2", JSON.stringify(data));
  }, [data]);

  const updateRow = (id, val) => setData(p => ({ ...p, [id]: val }));

  const newDay = () => {
    const reset = {};
    TIMETABLE.filter(b => b.type === "editable").forEach(b => { reset[b.id] = {}; });
    setData(reset);
  };

  const handleArcClick = id => {
    setHighlight(id);
    setTimeout(() => setHighlight(null), 2000);
  };

  const completedCount = TIMETABLE.filter(b => b.type === "editable" && data[b.id]?.done).length;
  const totalEditable  = TIMETABLE.filter(b => b.type === "editable").length;
  const assignedCount  = TIMETABLE.filter(b => b.type === "editable" && data[b.id]?.subject).length;

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at 20% 0%, #0d0d1a 0%, #060608 60%)",
      color: "#fff", fontFamily: "'SF Pro Display', -apple-system, system-ui, sans-serif",
    }}>
      <style>{`
        @keyframes fadeDown { from { opacity:0; transform:translateY(-6px) } to { opacity:1; transform:translateY(0) } }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.8)} }
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        td { border-bottom: 1px solid rgba(255,255,255,0.04); }
        input::placeholder { color: rgba(255,255,255,0.2); }
      `}</style>

      {/* Header */}
      <header style={{
        padding: "24px 32px 20px",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)",
        background: "rgba(255,255,255,0.02)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 16,
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div>
          <h1 style={{
            fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px",
            background: "linear-gradient(135deg, #fff 40%, rgba(255,255,255,0.4))",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            Time Block Planner
          </h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginTop: 2, letterSpacing: "0.5px" }}>
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          {/* Stats */}
          {[
            { label: "Assigned", val: `${assignedCount}/${totalEditable}`, color: "#3b82f6" },
            { label: "Completed", val: `${completedCount}/${totalEditable}`, color: "#22c55e" },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.val}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", letterSpacing: "0.5px", textTransform: "uppercase" }}>{s.label}</div>
            </div>
          ))}

          <button
            onClick={newDay}
            style={{
              padding: "9px 20px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.15)",
              background: "rgba(255,255,255,0.06)", color: "#fff", cursor: "pointer",
              fontSize: 13, fontWeight: 600, letterSpacing: "0.3px",
              transition: "all 0.2s ease",
              backdropFilter: "blur(10px)",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.12)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.3)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; }}
          >
            ↻ New Day
          </button>
        </div>
      </header>

      <div style={{ display: "flex", gap: 0, alignItems: "flex-start", flexWrap: "wrap" }}>
        {/* Ring panel */}
        <div style={{
          padding: "32px 24px",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          position: "sticky", top: 73,
          flexShrink: 0,
        }}>
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: "1px", textTransform: "uppercase", textAlign: "center" }}>
              24-Hour Ring
            </p>
          </div>
          <TimeRing
            data={data}
            onArcHover={setRingHover}
            onArcClick={handleArcClick}
            highlightId={highlight || ringHover}
            currentBlockId={currentBlock}
          />

          {/* Legend */}
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 6 }}>
            {Object.entries(SUBJECT_COLORS).map(([subj, c]) => (
              <div key={subj} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: c.accent, flexShrink: 0 }}/>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{subj}</span>
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#333" }}/>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Break</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#1a1a2e" }}/>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Sleep</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{ flex: 1, overflowX: "auto", minWidth: 0 }}>
          <table style={{
            width: "100%", borderCollapse: "collapse",
            tableLayout: "fixed",
          }}>
            <colgroup>
              <col style={{ width: 130 }}/>
              <col style={{ width: 170 }}/>
              <col style={{ width: 190 }}/>
              <col/>
              <col style={{ width: 60 }}/>
            </colgroup>
            <thead>
              <tr style={{
                background: "rgba(255,255,255,0.03)",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                position: "sticky", top: 73,
              }}>
                {["Time", "Work Type", "Subject", "Notes", "Done"].map(h => (
                  <th key={h} style={{
                    padding: "12px 14px", textAlign: "left", fontSize: 10,
                    color: "rgba(255,255,255,0.3)", fontWeight: 600,
                    letterSpacing: "1.5px", textTransform: "uppercase",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIMETABLE.map(block => (
                <TableRow
                  key={block.id}
                  block={block}
                  rowData={data[block.id] || {}}
                  onChange={val => updateRow(block.id, val)}
                  highlighted={highlight === block.id || ringHover === block.id}
                  isActive={block.id === currentBlock}
                  onRef={(id, ref) => { rowRefs.current[id] = ref; }}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
