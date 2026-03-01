export function getWelcomeEmailHtml(fullName: string, inviteLink?: string) {
    return `
    <div style="text-align: center;">
      <h2 style="color: #1e293b; margin-top: 0;">Welcome to BEC Hub, ${fullName}!</h2>
      <p style="color: #64748b; font-size: 16px; margin-bottom: 24px;">
        You have been invited to join the Brians Engineering Central Hub as an Auditor.
      </p>
      
      <div class="alert">
        <strong>Important:</strong> You need to set up your password to activate your account.
      </div>
      
      ${inviteLink ? `
      <a href="${inviteLink}" class="btn">
        Set Up Your Password
      </a>
      <p style="margin-top: 24px; font-size: 14px; color: #94a3b8;">
        This link will expire in 24 hours. If it expires, you can request a new one by clicking "Forgot password?" on the login page.
      </p>
      ` : `
      <p style="margin-top: 24px; font-size: 14px; color: #94a3b8;">
        Please check for a separate email containing your secure password setup link.
      </p>
      `}
    </div>
  `;
}
