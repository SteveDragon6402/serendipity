# Director reports, collector, CRM, and WhatsApp

Daily, Weekly, and Monthly director reports are high-level. They do not list every call. The granular call log and transcripts stay in `data/call-records/`.

Sending WhatsApp is **off** until `WHATSAPP_SEND_ENABLED=true`. A dry-run writes the Cloud API payload under `data/whatsapp/dry-run/` and does not contact Meta.

## Scorecard workbook

The workbook was not readable at `/workspace/ihr-scorecard/IHR_Guwahati_call_scorecard_template.xlsx`, and it is not in this checkout. GitHub `main` still has the earlier `/calls` sales analyser. Director reports use the headlines Aryan specified:

- Daily (8AM–8AM IST): calls analysed, enquiries, new pregnancy/delivery, new vs returning, booked, booking rate, handled well, follow-up, flagged, missed only when CDR exists, up to 3 important calls
- Weekly (Mon–Sun, 8AM boundary): the daily headlines plus IVF/fertility vs pregnancy/delivery, reasons not booked, attended if known, commentary vs previous week
- Monthly: headlines vs previous month, booking rate, show rate, commentary, actions, a few important calls

## Collector

`npm run collector:run` or **Run collector** on `/calls`.

- `CALL_COLLECTOR_MODE=scheduled-export` (default): reads a folder drop of recordings and a CDR CSV
- `CALL_COLLECTOR_MODE=web-download`: downloads only if `CALL_COLLECTOR_WEB_CDR_URL` and/or `CALL_COLLECTOR_WEB_RECORDINGS_INDEX_URL` are set

No Clixxo credentials are invented. The collector does not probe a PBX. Recordings are copied, matched to CDR, stored in history, and analysed with Sarvam when `SARVAM_API_KEY` is set.

Period reports and `/api/calls/export` cover stored calls for the selected period.

## Caller lookup

`/calls` can look up a phone number in stored history: name if known, last call, previous outcomes, new/returning, follow-up needed. No Zoho. The lookup JSON is exportable later.

## WhatsApp templates to submit

| Kind | Default name | Body |
| --- | --- | --- |
| Daily | `ihr_daily_call_report` | IHR Guwahati daily director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached. |
| Weekly | `ihr_weekly_call_report` | IHR Guwahati weekly director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached. |
| Monthly | `ihr_monthly_call_report` | IHR Guwahati monthly director report for {{1}}. Calls analysed {{2}}. Booked {{3}}. Booking rate {{4}}. {{5}} The report PDF is attached. |

Each template needs a document header for the report PDF. Language default: `en`.

## What Aryan must provide

Do not paste secrets into chat. Put them in `.env` or `config/whatsapp-directors.json`.

| Item | Where it goes |
| --- | --- |
| Access token | `.env` → `WHATSAPP_ACCESS_TOKEN` |
| Phone number ID | `.env` → `WHATSAPP_PHONE_NUMBER_ID` |
| WhatsApp Business Account ID | `.env` → `WHATSAPP_BUSINESS_ACCOUNT_ID` |
| App secret | `.env` → `WHATSAPP_APP_SECRET` |
| Webhook verify token | `.env` → `WHATSAPP_VERIFY_TOKEN` |
| Approved template names | `.env` → `WHATSAPP_TEMPLATE_DAILY` / `_WEEKLY` / `_MONTHLY` |
| Template language | `.env` → `WHATSAPP_TEMPLATE_LANGUAGE` |
| Director numbers and opt-in | `config/whatsapp-directors.json` |
| Webhook URL | `/api/calls/whatsapp/webhook` |
| Live send, after dry-run review | `.env` → `WHATSAPP_SEND_ENABLED=true` |
| Collector folders or download URLs | `.env` → `CALL_COLLECTOR_*` |
| Sarvam key for unattended analysis | `.env` → `SARVAM_API_KEY` |

## Commands

```bash
npm run collector:run
npm run whatsapp:dry-run -- daily
npm run test:whatsapp
npm run test:reporting
```
