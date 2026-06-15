// src/lib/email.ts
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendVerificationEmailProps {
  to: string;
  name: string;
  url: string;
}

export async function sendVerificationEmail({
  to,
  name,
  url,
}: SendVerificationEmailProps) {
  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to,
    subject: "Verify your Sambad.AI account",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </head>
        <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                  
                  <!-- Header -->
                  <tr>
                    <td style="background:linear-gradient(135deg,#1e1b4b 0%,#312e81 100%);padding:40px 40px 32px;text-align:center;">
                      <p style="margin:0 0 8px;font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">SAMBAD.AI</p>
                      <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.7);letter-spacing:1px;text-transform:uppercase;">Your Intelligent Conversation Hub</p>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:40px 40px 32px;">
                      <p style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111827;">
                        Hello, ${name} 👋
                      </p>
                      <p style="margin:0 0 24px;font-size:15px;color:#6b7280;line-height:1.6;">
                        Welcome to Sambad.AI! Please verify your email address to activate your account and start using your intelligent conversation hub.
                      </p>

                      <!-- CTA Button -->
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="center" style="padding:8px 0 32px;">
                            <a href="${url}"
                               style="display:inline-block;background:linear-gradient(135deg,#1e1b4b 0%,#4f46e5 100%);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:8px;font-size:15px;font-weight:600;letter-spacing:0.3px;">
                              Verify Email Address
                            </a>
                          </td>
                        </tr>
                      </table>

                      <!-- Security note -->
                      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                        <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#374151;">🔒 Security Notice</p>
                        <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.5;">
                          This link expires in <strong>1 hour</strong>. If you didn't create a Sambad.AI account, you can safely ignore this email — no account will be created.
                        </p>
                      </div>

                      <!-- Link fallback -->
                      <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
                        If the button doesn't work, paste this link in your browser:<br/>
                        <a href="${url}" style="color:#4f46e5;word-break:break-all;">${url}</a>
                      </p>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:24px 40px;text-align:center;">
                      <p style="margin:0;font-size:12px;color:#9ca3af;">
                        © ${new Date().getFullYear()} Sambad.AI · All rights reserved
                      </p>
                      <p style="margin:8px 0 0;font-size:12px;color:#9ca3af;">
                        You received this email because you registered at sambad.ai
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    console.error("Failed to send verification email:", error);
    throw new Error("Failed to send verification email");
  }
}

interface SendPasswordResetEmailProps {
  to: string;
  name: string;
  url: string;
}

export async function sendPasswordResetEmail({
  to,
  name,
  url,
}: SendPasswordResetEmailProps) {
  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to,
    subject: "Reset your Sambad.AI password",
    html: `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                  <tr>
                    <td style="background:linear-gradient(135deg,#1e1b4b 0%,#312e81 100%);padding:40px;text-align:center;">
                      <p style="margin:0 0 8px;font-size:28px;font-weight:700;color:#ffffff;">SAMBAD.AI</p>
                      <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.7);letter-spacing:1px;text-transform:uppercase;">Password Reset</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:40px;">
                      <p style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111827;">Reset your password</p>
                      <p style="margin:0 0 24px;font-size:15px;color:#6b7280;line-height:1.6;">
                        Hi ${name}, we received a request to reset the password for your Sambad.AI account.
                      </p>
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="center" style="padding:8px 0 32px;">
                            <a href="${url}" style="display:inline-block;background:linear-gradient(135deg,#dc2626 0%,#ef4444 100%);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:8px;font-size:15px;font-weight:600;">
                              Reset Password
                            </a>
                          </td>
                        </tr>
                      </table>
                      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#991b1b;line-height:1.5;">
                          ⚠️ This link expires in <strong>1 hour</strong>. If you didn't request a password reset, please ignore this email and your password will remain unchanged.
                        </p>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:24px 40px;text-align:center;">
                      <p style="margin:0;font-size:12px;color:#9ca3af;">© ${new Date().getFullYear()} Sambad.AI · All rights reserved</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    console.error("Failed to send password reset email:", error);
    throw new Error("Failed to send password reset email");
  }
}
