# AI Adoption Weekly Digest (n8n)

An n8n workflow that reports on how a company's AI tool rollout is going. Every Monday at 9 am it reads an adoption tracker from Google Sheets, works out the numbers, and posts a summary to a Discord channel. Nobody has to build the report by hand.

![workflow](screenshot.png)

## What it reports

- % of people onboarded to AI tools, and % who finished the AI Basics training
- Hours saved per week across the company, and roughly per year
- How many automations employees have built themselves
- Adoption by team, with any team under 50% flagged for a training push

Example output:

![Digest posted in Discord](discord.png)

```
AI Adoption Digest

65% of people onboarded (13/20)
50% finished AI Basics (10/20)
42.5 hrs/week saved, about 2040 hrs/year
13 automations built by employees

By team
- Marketing: 100% onboarded (2/2), 7 hrs/week saved
- Customer Success: 75% onboarded (3/4), 11.5 hrs/week saved
...
Needs a training push: HR (under 50% onboarded)
```

## How it works

```
Every Monday 9am ─┐
                  ├─> Get tracker sheet (CSV) ─> Build digest ─> Post to Discord
Test run ─────────┘
```

| Node | Type | What it does |
|---|---|---|
| Every Monday 9am | Schedule Trigger | Runs the workflow weekly |
| Test run | Manual Trigger | Runs it on demand while testing |
| Get tracker sheet (CSV) | HTTP Request | Downloads the Google Sheet as CSV text |
| Build digest | Code (JavaScript) | Parses the CSV, calculates totals and per-team adoption, writes the message |
| Post to Discord | HTTP Request | Sends the message to a Discord webhook |

The Code node's script is also saved as `build-digest.js` so it's easy to read and review.

## Set it up

1. **Start n8n.** Either `npx n8n` (needs Node 24+) or Docker:
   ```
   docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
   ```
   Then open http://localhost:5678.
2. **Make the tracker sheet.** Import `sample-ai-adoption-tracker.csv` into a new Google Sheet. Then go to File → Share → Publish to web, pick the sheet, choose **CSV**, and copy the link.
   (This makes the sheet public, which is fine for sample data. With real employee data, swap the HTTP Request for n8n's Google Sheets node with a proper Google login.)
3. **Make a Discord webhook.** In your Discord server: Server Settings → Integrations → Webhooks → New Webhook → Copy Webhook URL.
4. **Import the workflow.** In n8n: Workflows → Import from File → `ai-adoption-digest.workflow.json`.
5. **Paste in your URLs.** Put the CSV link in *Get tracker sheet (CSV)* and the webhook URL in *Post to Discord*.
6. **Test it.** Click *Execute workflow*. The digest shows up in Discord.
7. **Turn it on.** Publish/activate the workflow so the Monday schedule runs.

## Files

```
ai-adoption-digest.workflow.json   the n8n workflow (import this)
build-digest.js                    the Code node's JavaScript
sample-ai-adoption-tracker.csv     sample data for the Google Sheet
```
