export function getPasswordResetHtml(resetLink: string) {
    return `
    <div style="text-align: center;">
      <h2 style="color: #1e293b; margin-top: 0;">Password Reset Request</h2>
      <p style="color: #475569; font-size: 16px; margin-bottom: 24px;">
        We received a request to reset your password for your BEC Hub account.
      </p>
      
      <a href="${resetLink}" class="btn">
        Reset My Password
      </a>
      
      <p style="margin-top: 32px; font-size: 14px; color: #64748b; text-align: left;">
        If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
      </p>
      <p style="margin-top: 8px; font-size: 14px; color: #64748b; text-align: left;">
        This link will expire in 1 hour for security reasons.
      </p>
    </div>
  `;
}
