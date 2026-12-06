# Registration email setup

The registration form is static, so GitHub Pages cannot send email by itself. The project includes a Vercel serverless endpoint that uses Gmail SMTP. Registration details are emailed to `godwincarballo@gmail.com`; they are not saved to a database.

## 1. Prepare Gmail

Use the Gmail account that should send notifications. Turn on 2-Step Verification, then create an App Password in your Google Account security settings. Do not use your normal Gmail password. Keep the App Password private and do not add it to project files or GitHub.

## 2. Deploy the API to Vercel

Import this project into Vercel and deploy it. In the Vercel project settings, add these environment variables for Production (and Preview if needed):

- `GMAIL_USER`: the Gmail account that will send notifications
- `GMAIL_APP_PASSWORD`: its Google App Password
- `REGISTRATION_EMAIL_TO`: `godwincarballo@gmail.com`
- `ALLOWED_ORIGINS`: the exact origin of the GitHub Pages site, such as `https://username.github.io` (no trailing slash). For a custom domain, use that domain's origin instead.
- `TURNSTILE_SECRET_KEY`: the secret key for the Cloudflare Turnstile widget configured in the next step

Redeploy after adding or changing environment variables. The API endpoint will be `https://YOUR-VERCEL-PROJECT.vercel.app/api/registration`.

## 3. Configure anti-spam verification

Create a Cloudflare Turnstile widget for the GitHub Pages domain. In `index.html`, set the registration form's `data-turnstile-site-key` to the widget's public site key. Add the matching secret key to Vercel as `TURNSTILE_SECRET_KEY`.

## 4. Connect the form

In `index.html`, set the registration form's `data-api-url` to the Vercel endpoint and its `data-turnstile-site-key` to the Turnstile widget's site key, for example:

```html
<form class="registration-form" id="registrationForm"
      data-api-url="https://YOUR-VERCEL-PROJECT.vercel.app/api/registration"
      data-turnstile-site-key="YOUR-PUBLIC-TURNSTILE-SITE-KEY">
```

In Vercel, make sure `ALLOWED_ORIGINS` exactly matches the deployed website's origin. Commit and push the frontend change to publish it on GitHub Pages.

The form only emails the submitted name, email, grade, and program. It does not send passwords or write records to an official school database.
