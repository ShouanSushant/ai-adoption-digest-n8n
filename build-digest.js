// n8n Code node: "Build digest" (mode: Run Once for All Items)
// Input: the tracker sheet as CSV text in $json.data (from the HTTP Request node)
// Output: one item with a Discord-ready message plus the raw numbers

const csv = $input.first().json.data;

// --- parse CSV (handles quoted values with commas) ---
function parseLine(line) {
  const out = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"' && quoted) { cur += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const lines = csv.split(/\r?\n/).filter(l => l.trim());
const headers = parseLine(lines[0]).map(h => h.toLowerCase());
const rows = lines.slice(1).map(l => {
  const cells = parseLine(l);
  return Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? '']));
});

const yes = v => String(v).trim().toLowerCase().startsWith('y');
const num = v => Number.parseFloat(v) || 0;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// --- totals ---
const total = rows.length;
const onboarded = rows.filter(r => yes(r.onboarded)).length;
const trained = rows.filter(r => yes(r.ai_basics_done)).length;
const hoursSaved = rows.reduce((s, r) => s + num(r.hours_saved_per_week), 0);
const automations = rows.reduce((s, r) => s + num(r.automations_built), 0);

// --- by team ---
const teams = {};
for (const r of rows) {
  const t = (teams[r.team] ??= { people: 0, onboarded: 0, hours: 0 });
  t.people++;
  if (yes(r.onboarded)) t.onboarded++;
  t.hours += num(r.hours_saved_per_week);
}
const teamList = Object.entries(teams)
  .map(([name, t]) => ({ name, ...t, adoption: pct(t.onboarded, t.people) }))
  .sort((a, b) => b.adoption - a.adoption || b.hours - a.hours);

const needsHelp = teamList.filter(t => t.adoption < 50);

// --- message ---
const teamLines = teamList
  .map(t => `- **${t.name}**: ${t.adoption}% onboarded (${t.onboarded}/${t.people}), ${t.hours} hrs/week saved`)
  .join('\n');

const message = [
  `**AI Adoption Digest**`,
  ``,
  `**${pct(onboarded, total)}%** of people onboarded (${onboarded}/${total})`,
  `**${pct(trained, total)}%** finished AI Basics (${trained}/${total})`,
  `**${hoursSaved} hrs/week** saved, about **${Math.round(hoursSaved * 48)} hrs/year**`,
  `**${automations}** automations built by employees`,
  ``,
  `**By team**`,
  teamLines,
  ``,
  needsHelp.length
    ? `**Needs a training push:** ${needsHelp.map(t => t.name).join(', ')} (under 50% onboarded)`
    : `Every team is at 50%+ adoption.`,
].join('\n');

return [{
  json: {
    content: message.slice(0, 1990), // Discord's limit is 2000 characters
    totals: { total, onboarded, trained, hoursSaved, automations },
    teams: teamList,
  },
}];
