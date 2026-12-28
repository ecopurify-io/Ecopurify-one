# EcoPurify One

One app for the whole EcoPurify team, live at https://one.ecopurify.io. The login decides what each person sees:

| Access | What they see |
|---|---|
| Admin (one master login) | Everything, and it is the only login that creates people and sets their access |
| Director | Leads, To do, Jobs, Reports and the business pages |
| Sales | Leads, To do, Jobs and Reports |
| Technician | Only their own jobs |

| Folder | What it is |
|---|---|
| `site/` | The app. `site/business/` is the business dashboard, shown inside the app |
| `apps-script/` | The Google script behind leads, jobs, logins and saved places |
| `android/` | The Android app. It opens the live site, so most changes need no new APK |

Any change pushed to `main` goes live by itself, and every phone updates the next time the app is opened.

Leads, jobs and business records stay in Google Sheets. Job photos stay in a private Drive folder.
This project is public: never add customer data, passwords, the APK signing key or the dashboard's Google script to it.

The Business tab uses the app's own login: the app's script signs a short pass with `BIZ_KEY`, and the dashboard's script checks it.
`BIZ_KEY` is the same random text in the Script Properties of both scripts.
