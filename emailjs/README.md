# DawaUP — EmailJS Template Setup Guide

Service ID (from your Gmail connection): `service_mf2lnj7`  
Connected Email: `care.dawaup@gmail.com`

## Template 1 — Admin New Registration Alert
1. Open **EmailJS Dashboard → Email Templates → Create New Template**.
2. Click **Source Code (`<>`)** in the editor and paste the full HTML from **`emailjs/admin-registration-alert.html`**.
3. On the right-hand settings panel:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **From Name:** `DawaUP Alerts`
   - **Reply To:** `{{client_email}}`
4. Click **Save** and copy the **Template ID** into `EMAILJS_ADMIN_TEMPLATE_ID`.

## Template 2 — Client Website Live Approval Email
1. Create a second EmailJS template.
2. Click **Source Code (`<>`)** and paste the full HTML from **`emailjs/client-approval-live.html`**.
3. On the right-hand settings panel:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **From Name:** `DawaUP`
   - **Reply To:** `care.dawaup@gmail.com`
4. Click **Save** and copy the **Template ID** into `EMAILJS_APPROVAL_TEMPLATE_ID`.

## Security Setting (Required for Next.js API Routes)
Go to **EmailJS Dashboard → Account → Security** and enable:
- **Allow EmailJS API for non-browser applications**

## Environment Variables (`.env.local` & Netlify / Vercel)
```env
NEXT_PUBLIC_APP_URL=https://dawaup.in
NEXT_PUBLIC_ROOT_DOMAIN=dawaup.in

EMAILJS_SERVICE_ID=service_mf2lnj7
EMAILJS_PUBLIC_KEY=your_public_key_here
EMAILJS_PRIVATE_KEY=your_private_key_here
EMAILJS_ADMIN_TEMPLATE_ID=template_xxx_admin
EMAILJS_APPROVAL_TEMPLATE_ID=template_xxx_approval
ADMIN_NOTIFICATION_EMAIL=care.dawaup@gmail.com
```
