const nodemailer = require('nodemailer');

/**
 * Tạo transporter Nodemailer từ biến môi trường.
 * Nếu chưa cấu hình SMTP_USER/SMTP_PASS, dùng JSON transport (ghi log ra console để không làm gián đoạn luồng đặt hàng).
 */
const createTransporter = () => {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return nodemailer.createTransport({ jsonTransport: true });
};

/**
 * Gửi email thông báo đơn hàng cho khách hàng.
 */
const sendOrderEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  const from = process.env.EMAIL_FROM || 'no-reply@officefurniture.vn';
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  if (!process.env.SMTP_USER) {
    console.log('[Email Mock Preview]', { to, subject, messageId: info.messageId });
  }
  return info;
};

module.exports = {
  sendOrderEmail,
};
