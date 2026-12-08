const nodemailer = require("nodemailer");

let cachedTransporter = null;

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.MAIL_FROM
  );
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  if (!isSmtpConfigured()) return null;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
}

/**
 * Sends a downtime or recovery email alert when SMTP env vars are configured.
 * Safely no-ops in local/dev environments without SMTP credentials.
 */
async function sendIncidentEmail({ to, monitor, incident, event }) {
  const transporter = getTransporter();
  if (!transporter || !to) return false;

  const isDown = event === "down";
  const subject = isDown
    ? `[PingWatch] DOWN: ${monitor.name}`
    : `[PingWatch] RESOLVED: ${monitor.name}`;

  const text = isDown
    ? `Monitor "${monitor.name}" (${monitor.url}) is DOWN.\nReason: ${incident.reason || "Unknown error"}\nStarted at: ${incident.startedAt.toISOString()}`
    : `Monitor "${monitor.name}" (${monitor.url}) has RECOVERED.\nResolved at: ${incident.resolvedAt.toISOString()}`;

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
    });
    return true;
  } catch (err) {
    console.error("[AlertService] Failed to send email:", err.message);
    return false;
  }
}

module.exports = {
  isSmtpConfigured,
  sendIncidentEmail,
};
