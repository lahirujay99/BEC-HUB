export function getBaseEmailHtml(content: string, title?: string) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title || 'BEC Hub'}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #f8fafc;
          margin: 0;
          padding: 0;
          -webkit-font-smoothing: antialiased;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        }
        .header {
          background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
          padding: 30px;
          text-align: center;
        }
        .header h1 {
          color: #ffffff;
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .header p {
          color: #a5b4fc;
          margin: 5px 0 0 0;
          font-size: 14px;
        }
        .content {
          padding: 40px 30px;
          color: #334155;
          line-height: 1.6;
          font-size: 16px;
        }
        .footer {
          background-color: #f1f5f9;
          padding: 24px 30px;
          text-align: center;
          border-top: 1px solid #e2e8f0;
        }
        .footer p {
          margin: 0;
          color: #64748b;
          font-size: 13px;
        }
        .btn {
          display: inline-block;
          background-color: #4f46e5;
          color: #ffffff;
          text-decoration: none;
          padding: 12px 28px;
          border-radius: 8px;
          font-weight: 600;
          margin-top: 24px;
          margin-bottom: 8px;
        }
        .btn:hover {
          background-color: #4338ca;
        }
        .alert {
          background-color: #fffbeb;
          border-left: 4px solid #f59e0b;
          padding: 16px;
          margin: 24px 0;
          font-size: 14px;
          color: #b45309;
        }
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
}
