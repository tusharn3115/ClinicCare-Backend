export const BRAND_COLORS = {
  primary: "#0056b3",
  success: "#15803d",
  danger: "#dc2626",
  text: "#0f172a",
  muted: "#475569",
  subtle: "#64748b",
  border: "#e2e8f0",
  surface: "#f8fafc",
  pageBg: "#f4f6f9",
};

export const renderEmailLayout = ({
  badge = "ClinicCare",
  title = "",
  bodyHtml = "",
  footerNote = "If you didn't request this email, you can safely ignore it.",
  headerBg = BRAND_COLORS.primary,
  maxWidth = 560,
}) => {
  const year = new Date().getFullYear();

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${title || "ClinicCare Notification"}</title>
      </head>
      <body style="margin:0;padding:0;background-color:${BRAND_COLORS.pageBg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_COLORS.text};">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${BRAND_COLORS.pageBg};padding:32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:${maxWidth}px;background-color:#ffffff;border:1px solid ${BRAND_COLORS.border};border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.05);">
                <tr>
                  <td align="center" style="background-color:${headerBg};padding:26px 24px;">
                    <span style="display:inline-block;font-size:22px;font-weight:700;letter-spacing:-0.3px;color:#ffffff;">
                      ClinicCare
                    </span>
                    <div style="font-size:11px;color:#e0f2fe;margin-top:4px;letter-spacing:0.6px;text-transform:uppercase;font-weight:600;">
                      ${badge}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:32px 28px 26px 28px;text-align:center;">
                    ${title ? `<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:700;color:${BRAND_COLORS.text};">${title}</h1>` : ""}
                    ${bodyHtml}
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 28px 24px 28px;border-top:1px solid #f1f5f9;text-align:center;">
                    <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#94a3b8;">
                      ${footerNote}
                    </p>
                    <p style="margin:0;font-size:11px;color:#94a3b8;">
                      &copy; ${year} ClinicCare. All rights reserved.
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
};

export const renderParagraph = (html, align = "center", marginBottom = "18px") =>
  `<p style="margin:0 0 ${marginBottom} 0;font-size:14px;line-height:1.6;color:${BRAND_COLORS.muted};text-align:${align};">${html}</p>`;

export const renderOtpBox = (otp, accentColor = BRAND_COLORS.primary) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:20px auto 20px auto;">
    <tr>
      <td align="center" style="background-color:${BRAND_COLORS.surface};border:1px solid ${BRAND_COLORS.border};border-radius:12px;padding:14px 28px;">
        <span style="font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:700;letter-spacing:8px;color:${accentColor};display:inline-block;">
          ${otp}
        </span>
      </td>
    </tr>
  </table>
`;

export const renderButton = (label, href, bgColor = BRAND_COLORS.primary) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:20px auto 18px auto;">
    <tr>
      <td align="center" bgcolor="${bgColor}" style="border-radius:10px;">
        <a href="${href}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;background-color:${bgColor};">
          ${label}
        </a>
      </td>
    </tr>
  </table>
`;

export const renderInfoBox = (html, borderColor = BRAND_COLORS.border, bgColor = BRAND_COLORS.surface) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${bgColor};border:1px solid ${borderColor};border-radius:10px;margin:16px 0;">
    <tr>
      <td style="padding:14px 16px;text-align:left;font-size:13px;line-height:1.5;color:${BRAND_COLORS.text};">
        ${html}
      </td>
    </tr>
  </table>
`;

export const renderSectionTitle = (title) => `
  <div style="margin:22px 0 8px 0;text-align:left;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:${BRAND_COLORS.primary};">
    ${title}
  </div>
`;

export const renderKeyValueTable = (rows = []) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid ${BRAND_COLORS.border};border-radius:10px;overflow:hidden;border-collapse:separate;margin:0 0 12px 0;">
    ${rows
      .map(
        ([label, value], idx) => `
      <tr>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:${BRAND_COLORS.subtle};background-color:${BRAND_COLORS.surface};border-bottom:${idx === rows.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;width:44%;">
          ${label}
        </td>
        <td style="padding:10px 14px;font-size:13px;font-weight:500;color:${BRAND_COLORS.text};background-color:#ffffff;border-bottom:${idx === rows.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;">
          ${value}
        </td>
      </tr>
    `
      )
      .join("")}
  </table>
`;

export const renderFallbackLink = (label, href) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${BRAND_COLORS.surface};border:1px solid ${BRAND_COLORS.border};border-radius:10px;margin-top:16px;">
    <tr>
      <td style="padding:12px 16px;text-align:center;">
        <p style="margin:0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.subtle};">
          ${label}
          <a href="${href}" target="_blank" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:underline;">
            Click here
          </a>
        </p>
      </td>
    </tr>
  </table>
`;

