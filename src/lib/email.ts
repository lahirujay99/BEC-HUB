import { createClient } from "@/utils/supabase/server";
import { Resend } from "resend";
import { createLogger } from "@/lib/logger";

export const resend = new Resend(process.env.RESEND_API_KEY);
const logger = createLogger('email');

function escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
}

export async function sendUniversalAlert({
  profile_id, email, title, message, link_url, send_email = false
}: {
  profile_id: string;
  email?: string;
  title: string;
  message: string;
  link_url?: string;
  send_email?: boolean;
}) {
  const supabase = await createClient();

  // 1. Create In-App Notification (Database)
  const { error } = await supabase.from('notifications').insert({
    profile_id,
    title,
    message,
    link_url
  });

  if (error) {
    logger.error({ err: error, profile_id, title }, "Failed to insert notification");
    // We still try to send the email even if DB insert fails
  }

  // 2. Trigger External Email via Resend if Requested
  if (send_email && email) {
    try {
      // Using a default sender if domain isn't verified yet, or onboarding@resend.dev for testing
      // It's best practice to use a generic verified domain sender
      const sender = process.env.NODE_ENV === 'production'
        ? "BEC Hub <noreply@bechub.com>"
        : "BEC Hub <onboarding@resend.dev>";

      await resend.emails.send({
        from: sender,
        to: email,
        subject: title,
        // Simple inline HTML for universal alerts.
        html: `
                <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto; color: #334155;">
                  <h2 style="color: #4f46e5;">BEC Hub Alert</h2>
                  <p><strong>${escapeHtml(title)}</strong></p>
                  <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
                  ${link_url ? `<a href="${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}${escapeHtml(link_url)}" style="display: inline-block; padding: 10px 20px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px;">View Details</a>` : ''}
                  <hr style="border: none; border-top: 1px solid #e2e8f0; margin-top: 40px; margin-bottom: 20px;" />
                  <p style="font-size: 12px; color: #94a3b8;">This is an automated message from Brians Engineering Central Hub. Please do not reply.</p>
                </div>
              `
      });
    } catch (emailError) {
      logger.error({ err: emailError, to: email, subject: title }, "Failed to send Resend email");
    }
  }
}
