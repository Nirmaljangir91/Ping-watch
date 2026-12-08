import { formatDistanceToNowStrict } from "date-fns";

export function formatRelativeTime(dateInput) {
  if (!dateInput) return "Never";
  try {
    return `${formatDistanceToNowStrict(new Date(dateInput))} ago`;
  } catch {
    return "—";
  }
}

export function formatInterval(intervalSec) {
  if (!intervalSec) return "5 min";
  if (intervalSec < 60) return `${intervalSec}s`;
  const mins = Math.round(intervalSec / 60);
  return `${mins} min`;
}

export function formatDuration(startedAt, resolvedAt) {
  if (!startedAt) return "—";
  const start = new Date(startedAt).getTime();
  const end = resolvedAt ? new Date(resolvedAt).getTime() : Date.now();
  const totalSec = Math.max(0, Math.floor((end - start) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const hrs = Math.floor(mins / 60);

  if (hrs > 0) {
    return `${hrs}h ${mins % 60}m`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${secs}s`;
}

export function formatUptime(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${Number(value).toFixed(2)}%`;
}

export function exportRowsToCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
