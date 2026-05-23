const nodemailer = require('nodemailer');

// ── Create Transporter ───────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const FROM = process.env.EMAIL_FROM || '"SwachhSeva" <noreply@swachhseva.in>';

// ── Base HTML Template ───────────────────────────────────────────────────────
function wrapTemplate(title, bodyContent) {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  </head>
  <body style="margin:0;padding:0;background:#f0fdf4;font-family:'Segoe UI',Arial,sans-serif;">
    <div style="max-width:600px;margin:0 auto;padding:20px;">
      <!-- Header -->
      <div style="background:linear-gradient(135deg,#064e3b,#16a34a);padding:24px 30px;border-radius:12px 12px 0 0;text-align:center;">
        <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px;">🌿 SwachhSeva</h1>
        <p style="color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px;">Municipal Garbage Complaint Management</p>
      </div>
      <!-- Body -->
      <div style="background:#ffffff;padding:30px;border:1px solid #e5e7eb;border-top:none;">
        <h2 style="color:#1f2937;font-size:18px;margin:0 0 16px;font-weight:700;">${title}</h2>
        ${bodyContent}
      </div>
      <!-- Footer -->
      <div style="background:#f9fafb;padding:16px 30px;border-radius:0 0 12px 12px;border:1px solid #e5e7eb;border-top:none;text-align:center;">
        <p style="color:#9ca3af;font-size:12px;margin:0;">SwachhSeva &copy; ${new Date().getFullYear()} &bull; Swachh Bharat Initiative</p>
        <p style="color:#9ca3af;font-size:11px;margin:4px 0 0;">This is an automated email. Please do not reply.</p>
      </div>
    </div>
  </body>
  </html>`;
}

// ── Send Mail Helper ─────────────────────────────────────────────────────────
async function sendMail(to, subject, html) {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`📧 [DEV MODE] Email would be sent to: ${to}`);
      console.log(`   Subject: ${subject}`);
      return { success: true, dev: true };
    }
    const info = await transporter.sendMail({ from: FROM, to, subject, html });
    console.log(`✅ Email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Email failed to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

// ── OTP Email (Forgot Password) ─────────────────────────────────────────────
async function sendOtpEmail(email, name, otp) {
  const html = wrapTemplate('Password Reset OTP', `
    <p style="color:#374151;font-size:14px;line-height:1.6;">Hello <strong>${name}</strong>,</p>
    <p style="color:#374151;font-size:14px;line-height:1.6;">We received a request to reset your SwachhSeva account password. Use the OTP below to verify your identity:</p>
    <div style="text-align:center;margin:24px 0;">
      <div style="display:inline-block;background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:2px solid #16a34a;border-radius:12px;padding:16px 40px;">
        <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#064e3b;font-family:monospace;">${otp}</span>
      </div>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.5;">⏰ This OTP is valid for <strong>10 minutes</strong>.</p>
    <p style="color:#6b7280;font-size:13px;line-height:1.5;">If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
  `);
  return sendMail(email, '🔐 Password Reset OTP – SwachhSeva', html);
}

// ── Complaint Confirmation Email ─────────────────────────────────────────────
async function sendComplaintConfirmation(email, name, complaintId, description, category, location) {
  const html = wrapTemplate('Complaint Registered Successfully!', `
    <p style="color:#374151;font-size:14px;line-height:1.6;">Hello <strong>${name}</strong>,</p>
    <p style="color:#374151;font-size:14px;line-height:1.6;">Your complaint has been successfully registered with SwachhSeva. Here are the details:</p>
    <div style="background:#f9fafb;border-radius:8px;padding:16px;margin:16px 0;border:1px solid #e5e7eb;">
      <table style="width:100%;font-size:13px;color:#374151;">
        <tr><td style="padding:6px 0;font-weight:600;width:120px;">Complaint ID:</td><td style="padding:6px 0;font-family:monospace;color:#16a34a;font-weight:700;">${complaintId}</td></tr>
        <tr><td style="padding:6px 0;font-weight:600;">Category:</td><td style="padding:6px 0;">${category}</td></tr>
        <tr><td style="padding:6px 0;font-weight:600;">Location:</td><td style="padding:6px 0;">${location}</td></tr>
        <tr><td style="padding:6px 0;font-weight:600;">Description:</td><td style="padding:6px 0;">${description.substring(0, 150)}${description.length > 150 ? '…' : ''}</td></tr>
        <tr><td style="padding:6px 0;font-weight:600;">Status:</td><td style="padding:6px 0;"><span style="background:#fef9c3;color:#854d0e;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;">🕐 Pending</span></td></tr>
      </table>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.5;">📌 Save your Complaint ID to track your complaint status anytime at our <strong>Track Your Complaint</strong> page.</p>
    <p style="color:#6b7280;font-size:13px;line-height:1.5;">We will notify you when there's an update on your complaint.</p>
  `);
  return sendMail(email, `✅ Complaint ${complaintId} Registered – SwachhSeva`, html);
}

// ── Status Update Email ──────────────────────────────────────────────────────
async function sendStatusUpdate(email, name, complaintId, oldStatus, newStatus, adminRemarks) {
  const statusColors = {
    'Pending':     { bg: '#fef9c3', color: '#854d0e', icon: '🕐' },
    'In Progress': { bg: '#dbeafe', color: '#1e40af', icon: '🔧' },
    'Resolved':    { bg: '#dcfce7', color: '#15803d', icon: '✅' },
    'Rejected':    { bg: '#fee2e2', color: '#991b1b', icon: '❌' }
  };
  const s = statusColors[newStatus] || statusColors['Pending'];

  const html = wrapTemplate('Complaint Status Updated', `
    <p style="color:#374151;font-size:14px;line-height:1.6;">Hello <strong>${name}</strong>,</p>
    <p style="color:#374151;font-size:14px;line-height:1.6;">Your complaint <strong style="font-family:monospace;color:#16a34a;">${complaintId}</strong> has been updated:</p>
    <div style="text-align:center;margin:20px 0;">
      <div style="display:inline-flex;align-items:center;gap:12px;">
        <span style="background:#f3f4f6;color:#6b7280;padding:6px 16px;border-radius:999px;font-size:13px;font-weight:600;">${oldStatus}</span>
        <span style="font-size:20px;color:#9ca3af;">→</span>
        <span style="background:${s.bg};color:${s.color};padding:6px 16px;border-radius:999px;font-size:13px;font-weight:700;">${s.icon} ${newStatus}</span>
      </div>
    </div>
    ${adminRemarks ? `
    <div style="background:#f9fafb;border-radius:8px;padding:14px;margin:16px 0;border-left:4px solid #16a34a;">
      <p style="color:#374151;font-size:13px;margin:0;"><strong>💬 Admin Remarks:</strong></p>
      <p style="color:#4b5563;font-size:13px;margin:6px 0 0;line-height:1.5;">${adminRemarks}</p>
    </div>` : ''}
    <p style="color:#6b7280;font-size:13px;line-height:1.5;">You can track your complaint status anytime using your Complaint ID on our <strong>Track Your Complaint</strong> page.</p>
  `);
  return sendMail(email, `${s.icon} Complaint ${complaintId} – ${newStatus} – SwachhSeva`, html);
}

module.exports = { sendMail, sendOtpEmail, sendComplaintConfirmation, sendStatusUpdate };
