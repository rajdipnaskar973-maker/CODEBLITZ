import { motion } from "framer-motion";

export default function ProgressChart({ points = [] }) {
  if (!points.length) {
    return (
      <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] bg-[#F7F7F5] text-xs text-[#6B7280]">
        Complete an exam to see your score trend
      </div>
    );
  }

  const width = 280;
  const height = 96;
  const padX = 12;
  const padY = 12;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (Math.min(100, Math.max(0, p.percentage)) / 100) * (height - padY * 2);
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F5] p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible">
        <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="#E5E7EB" strokeDasharray="3 3" />
        {coords.length > 1 && (
          <motion.path
            d={pathD}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}
        {coords.map((c) => {
          const isDrop = c.delta !== null && c.delta < 0;
          return (
            <circle
              key={c.attempt_id}
              cx={c.x}
              cy={c.y}
              r="4"
              fill={isDrop ? "#DC2626" : "#059669"}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          );
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[#6B7280]">
        <span>{coords[0].label} ({coords[0].percentage}%)</span>
        <span>Latest: {coords[coords.length - 1].percentage}%</span>
      </div>
    </div>
  );
}
