export default function HeartbeatStrip({
  checks = [],
  slots = 24,
  isPaused = false,
  compact = false,
}) {
  const normalized = Array.isArray(checks) ? checks.slice(-slots) : [];
  const emptyCount = Math.max(0, slots - normalized.length);

  return (
    <div
      className={`flex items-center gap-[2px] ${compact ? "h-4" : "h-6"}`}
      aria-label="Recent uptime heartbeat"
    >
      {Array.from({ length: emptyCount }).map((_, idx) => (
        <span
          key={`empty-${idx}`}
          className="h-full flex-1 rounded-[2px] bg-slate-200/80"
          title="No check recorded"
        />
      ))}
      {normalized.map((check, idx) => {
        const barColor = isPaused
          ? "bg-slate-300"
          : check.ok
            ? "bg-[#16A34A] hover:bg-[#15803D]"
            : "bg-[#DC2626] hover:bg-[#B91C1C]";
        const timeStr = check.checkedAt
          ? new Date(check.checkedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "";
        const title = check.ok
          ? `UP (${check.responseMs ?? "—"}ms) • ${timeStr}`
          : `FAILED • ${timeStr}`;

        return (
          <span
            key={check._id || `${check.checkedAt}-${idx}`}
            title={title}
            className={`h-full flex-1 rounded-[2px] transition-colors ${barColor}`}
          />
        );
      })}
    </div>
  );
}
