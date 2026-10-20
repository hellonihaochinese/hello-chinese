# Hello Chinese

A Mandarin learning website where students can look at the classes, book a place and get a confirmation email. The owner sees every registration in a Google Sheet.

**Live site:** [hellochinese.info](https://hellochinese.info)

## Features

- Multi-step booking flows
- Server-side validation on every step
- Confirmation email sent after booking (Resend)
- Registrations written to Google Sheets, so the owner can manage sign-ups without a separate admin page

## Tech stack

| Part | Tech |
| --- | --- |
| Frontend | React 19 |
| Backend | Flask REST API |
| Email | Resend |
| Admin data | Google Sheets API |
| Local dev | Docker Compose |
| Hosting | Render, with a custom domain |

## Running locally

You need [Docker](https://www.docker.com/) and Docker Compose.

```bash
git clone https://github.com/MohanSG/hello-chinese.git
cd hello-chinese
docker compose up --build
```

### Environment variables

Create a `.env` file for the backend. Never commit it.

<!-- TODO: replace with the real variable names from the code -->

| Variable | What it is |
| --- | --- |
| `RESEND_API_KEY` | Resend API key |
| `GOOGLE_SHEET_ID` | ID of the registrations sheet |
| `GOOGLE_CREDENTIALS` | Google service account credentials |

## What I would improve

- Add automated tests for the booking validation
