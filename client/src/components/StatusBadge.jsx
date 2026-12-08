const STATUS_STYLES = {
  up: {
    label: "UP",
    bg: "bg-[#DCFCE7]",
    text: "text-[#15803D]",
    dot: "bg-[#16A34A]",
    ping: true,
  },
  down: {
    label: "DOWN",
    bg: "bg-[#FEE2E2]",
    text: "text-[#B91C1C]",
    dot: "bg-[#DC2626]",
    ping: false,
  },
  degraded: {
    label: "DEGRADED",
    bg: "bg-[#FEF3C7]",
    text: "text-[#B45309]",
    dot: "bg-[#D97706]",
    ping: false,
  },
  paused: {
    label: "PAUSED",
    bg: "bg-[#F1F5F9]",
    text: "text-[#475569]",
    dot: "bg-[#64748B]",
    ping: false,
  },
  pending: {
    label: "PENDING",
    bg: "bg-[#EEF2FF]",
    text: "text-[#4338CA]",
    dot: "bg-[#4F46E5]",
    ping: true,
  },
};

export default function StatusBadge({ status, isPaused = false, label }) {
  const key = isPaused ? "paused" : status || "pending";
  const cfg = STATUS_STYLES[key] || STATUS_STYLES.pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cfg.bg} ${cfg.text}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {cfg.ping && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${cfg.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      </span>
      {label || cfg.label}
    </span>
  );
}
