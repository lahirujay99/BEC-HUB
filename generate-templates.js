const fs = require('fs');

const baseLayout = (content, title) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title || 'BEC Hub'}</title>
    <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
    .header { background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); padding: 30px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px; }
    .header p { color: #a5b4fc; margin: 5px 0 0 0; font-size: 14px; }
    .content { padding: 40px 30px; color: #334155; line-height: 1.6; font-size: 16px; font-family: inherit; }
    .footer { background-color: #f1f5f9; padding: 24px 30px; text-align: center; border-top: 1px solid #e2e8f0; }
    .footer p { margin: 0; color: #64748b; font-size: 13px; font-family: inherit; }
    .btn { display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; margin-top: 24px; margin-bottom: 8px; }
    .btn:hover { background-color: #4338ca; }
    .alert { background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; font-size: 14px; color: #b45309; }
    </style>
</head>
<body>
    <div class="container">
    <div class="header">
        <h1>BRIANS ENGINEERING</h1>
        <p>CENTRAL HUB</p>
    </div>
    <div class="content">
        ${content}
    </div>
    <div class="footer">
        <p>© ${new Date().getFullYear()} Brians Engineering. All rights reserved.</p>
        <p style="margin-top: 8px; font-size: 11px;">This email was sent securely via BEC Hub.</p>
    </div>
    </div>
</body>
</html>
`;

// Supabase uses Handlebars-like templates, so we embed {{ .ConfirmationURL }} and {{ .Data.full_name }}
const passwordResetContent = `
<div style="text-align: center;">
    <h2 style="color: #1e293b; margin-top: 0;">Password Reset Request</h2>
    <p style="color: #475569; font-size: 16px; margin-bottom: 24px;">
    We received a request to reset your password for your BEC Hub account.
    </p>
    
    <a href="{{ .ConfirmationURL }}" class="btn">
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

const inviteContent = `
<div style="text-align: center;">
    <h2 style="color: #1e293b; margin-top: 0;">Welcome to BEC Hub!</h2>
    <p style="color: #64748b; font-size: 16px; margin-bottom: 24px;">
    You have been invited to join the Brians Engineering Central Hub.
    </p>
    
    <div class="alert">
    <strong>Important:</strong> You need to set up your password to activate your account.
    </div>
    
    <a href="{{ .ConfirmationURL }}" class="btn">
    Set Up Your Password
    </a>
    <p style="margin-top: 24px; font-size: 14px; color: #94a3b8;">
    This link will expire in 24 hours. If it expires, you can request a new one by clicking "Forgot password?" on the login page.
    </p>
</div>
`;

fs.writeFileSync('supabase-password-reset.html', baseLayout(passwordResetContent, "Password Reset"));
fs.writeFileSync('supabase-invite.html', baseLayout(inviteContent, "You've been invited to BEC Hub"));

console.log('Successfully generated supabase-password-reset.html and supabase-invite.html');
