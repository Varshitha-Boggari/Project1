/**
 * Email Service Configuration
 * Nodemailer SMTP transporter for sending OTP emails
 */

import nodemailer, { Transporter } from 'nodemailer';

// Email transporter instance
let transporter: Transporter | null = null;

/**
 * Initialize email transporter
 */
export const initializeEmailService = (): void => {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production',
      },
    });

    console.log('✅ Email service initialized successfully');
  } catch (error) {
    console.error('❌ Email service initialization failed:', error);
    throw error;
  }
};

/**
 * Check if email service is connected
 */
export const checkEmailConnection = async (): Promise<boolean> => {
  try {
    if (!transporter) {
      initializeEmailService();
    }
    await transporter!.verify();
    console.log('✅ Email SMTP connection verified');
    return true;
  } catch (error) {
    console.error('❌ Email SMTP connection failed:', error);
    return false;
  }
};

/**
 * Get email template based on purpose
 */
const getEmailTemplate = (
  otpCode: string,
  purpose: 'signup' | 'login' | 'forgot_password',
  expiryMinutes: number
): { subject: string; html: string; text: string } => {
  const purposeConfig = {
    signup: {
      title: 'Verify Your Email',
      subtitle: 'Complete your Farm2Home registration',
      message: 'Thank you for signing up! Please use the following OTP to verify your email address:',
      subject: 'Farm2Home - Verify Your Email',
    },
    login: {
      title: 'Login Verification',
      subtitle: 'One-time password for login',
      message: 'You requested to login using OTP. Please use the following code:',
      subject: 'Farm2Home - Login OTP',
    },
    forgot_password: {
      title: 'Reset Your Password',
      subtitle: 'Password reset verification',
      message: 'You requested to reset your password. Please use the following OTP to proceed:',
      subject: 'Farm2Home - Password Reset OTP',
    },
  };

  const config = purposeConfig[purpose];

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${config.title}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4;">
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td align="center" style="padding: 40px 0;">
            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <!-- Header -->
              <tr>
                <td style="padding: 40px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); border-radius: 10px 10px 0 0;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">🌱 Farm2Home</h1>
                  <p style="margin: 10px 0 0 0; color: #dcfce7; font-size: 14px;">${config.subtitle}</p>
                </td>
              </tr>
              
              <!-- Body -->
              <tr>
                <td style="padding: 40px;">
                  <h2 style="margin: 0 0 20px 0; font-size: 24px; color: #333333;">${config.title}</h2>
                  <p style="margin: 0 0 30px 0; font-size: 16px; color: #333333; line-height: 1.6;">
                    ${config.message}
                  </p>
                  
                  <!-- OTP Code Box -->
                  <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td align="center" style="padding: 20px;">
                        <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #ffffff; font-size: 36px; font-weight: bold; letter-spacing: 10px; padding: 20px 40px; border-radius: 10px; display: inline-block;">
                          ${otpCode}
                        </div>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="margin: 30px 0 10px 0; font-size: 14px; color: #666666; line-height: 1.6;">
                    ⏱️ This code will expire in <strong>${expiryMinutes} minutes</strong>.
                  </p>
                  <p style="margin: 0 0 20px 0; font-size: 14px; color: #666666; line-height: 1.6;">
                    🔒 If you didn't request this code, please ignore this email.
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="padding: 30px 40px; text-align: center; background-color: #f8f9fa; border-radius: 0 0 10px 10px; border-top: 1px solid #e9ecef;">
                  <p style="margin: 0; font-size: 12px; color: #999999;">
                    This is an automated message. Please do not reply to this email.
                  </p>
                  <p style="margin: 10px 0 0 0; font-size: 12px; color: #999999;">
                    © ${new Date().getFullYear()} Farm2Home - Fresh from Farm to Your Home
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = `
${config.title}

${config.message}

Your OTP code is: ${otpCode}

This code will expire in ${expiryMinutes} minutes.

If you didn't request this code, please ignore this email.

© ${new Date().getFullYear()} Farm2Home
  `.trim();

  return { subject: config.subject, html, text };
};

/**
 * Send OTP email
 */
export const sendOTPEmail = async (
  email: string,
  otpCode: string,
  purpose: 'signup' | 'login' | 'forgot_password'
): Promise<boolean> => {
  try {
    if (!transporter) {
      initializeEmailService();
    }

    const fromName = process.env.EMAIL_FROM_NAME || 'Farm2Home';
    const fromAddress = process.env.EMAIL_FROM_ADDRESS || process.env.SMTP_USER;
    const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '5');

    const { subject, html, text } = getEmailTemplate(otpCode, purpose, expiryMinutes);

    const mailOptions = {
      from: `"${fromName}" <${fromAddress}>`,
      to: email,
      subject,
      html,
      text,
    };

    const info = await transporter!.sendMail(mailOptions);
    console.log(`✅ OTP email sent to ${email}. Message ID: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('❌ Error sending OTP email:', error);
    return false;
  }
};

export default {
  initializeEmailService,
  checkEmailConnection,
  sendOTPEmail,
};
