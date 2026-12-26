const nodemailer = require('nodemailer');

// SMTP_URL comes from the email service, e.g. smtps://name:password@smtp.example.com
const ready = () => !!(process.env.SMTP_URL && process.env.MAIL_FROM);

let transport;
const send = async ({ to, subject, text }) => {
  transport ??= nodemailer.createTransport(process.env.SMTP_URL);
  await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
};

module.exports = { ready, send };
