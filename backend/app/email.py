"""Async email helper.

If SMTP is not configured (smtp_host is empty), the email body is written to
stdout so developers can grab reset tokens during local development without
needing a mail server.
"""
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import aiosmtplib

from app.config import settings

logger = logging.getLogger("robita.email")


async def send_email(to: str, subject: str, html_body: str, text_body: str = "") -> None:
    """Send a transactional email. Fails silently (logs) if SMTP is unconfigured."""
    if not settings.email_configured:
        logger.info(
            "Email not configured — would send to %s | Subject: %s\n%s",
            to, subject, text_body or html_body,
        )
        return

    msg = MIMEMultipart("alternative")
    msg["From"] = settings.smtp_from
    msg["To"] = to
    msg["Subject"] = subject
    if text_body:
        msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_user,
            password=settings.smtp_pass,
            start_tls=settings.smtp_tls,
        )
        logger.info("Email sent to %s: %s", to, subject)
    except Exception as exc:
        logger.error("Failed to send email to %s: %s", to, exc)


# ── Template helpers ──────────────────────────────────────────────────────────

def _base_html(title: str, body: str) -> str:
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>{title}</title></head>
<body style="background:#0A0F1E;color:#F9FAFB;font-family:Inter,sans-serif;padding:32px;">
  <div style="max-width:520px;margin:0 auto;background:#111827;border:1px solid #1F2937;border-radius:12px;padding:32px;">
    <h2 style="color:#00C9A7;margin-top:0;">{title}</h2>
    {body}
    <hr style="border-color:#1F2937;margin:24px 0;">
    <p style="color:#6B7280;font-size:12px;">
      This email was sent by Robita CIR Portal · IIIT-Allahabad.<br>
      If you did not request this, you can safely ignore this email.
    </p>
  </div>
</body>
</html>"""


async def send_password_reset(to: str, reset_url: str, username: str) -> None:
    html = _base_html("Reset your Robita password", f"""
        <p>Hi <strong>{username}</strong>,</p>
        <p>We received a request to reset your password for the Robita CIR Portal.</p>
        <p style="text-align:center;margin:24px 0;">
          <a href="{reset_url}"
             style="background:#00C9A7;color:#0A0F1E;font-weight:600;padding:12px 28px;
                    border-radius:8px;text-decoration:none;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color:#6B7280;font-size:13px;">
          This link expires in <strong>1 hour</strong>.<br>
          If the button doesn't work, copy this URL:<br>
          <a href="{reset_url}" style="color:#00C9A7;word-break:break-all;">{reset_url}</a>
        </p>
    """)
    text = (
        f"Hi {username},\n\n"
        f"Reset your Robita CIR Portal password by visiting:\n{reset_url}\n\n"
        "This link expires in 1 hour.\n"
        "If you did not request a reset, ignore this email."
    )
    await send_email(to, "Reset your Robita password", html, text)


async def send_contact_message(sender_name: str, sender_email: str, subject: str, message: str) -> None:
    admin_to = settings.smtp_from  # reply goes to the From address (admin)
    html = _base_html(f"Contact form: {subject}", f"""
        <p><strong>From:</strong> {sender_name} &lt;{sender_email}&gt;</p>
        <p><strong>Subject:</strong> {subject}</p>
        <hr style="border-color:#1F2937;">
        <p style="white-space:pre-wrap;">{message}</p>
        <hr style="border-color:#1F2937;">
        <p style="color:#6B7280;font-size:12px;">Reply directly to {sender_email}.</p>
    """)
    text = f"From: {sender_name} <{sender_email}>\nSubject: {subject}\n\n{message}"
    await send_email(admin_to, f"[Robita Contact] {subject}", html, text)


async def send_invite_notification(to: str, group_name: str, inviter_name: str, portal_url: str) -> None:
    html = _base_html(f"You've been added to {group_name}", f"""
        <p>Hi,</p>
        <p><strong>{inviter_name}</strong> has added you to the
           <strong>{group_name}</strong> research group on the Robita CIR Portal.</p>
        <p style="text-align:center;margin:24px 0;">
          <a href="{portal_url}"
             style="background:#00C9A7;color:#0A0F1E;font-weight:600;padding:12px 28px;
                    border-radius:8px;text-decoration:none;display:inline-block;">
            Open Portal
          </a>
        </p>
    """)
    await send_email(to, f"Added to {group_name} on Robita Portal", html)
