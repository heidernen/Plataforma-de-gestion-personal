// Exportar e importar eventos en formato iCalendar (.ics) para llevarlos a/desde Google, Outlook o Apple.
const pad = n => String(n).padStart(2, '0');
const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const unesc = t => t.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
const fold = line => { const out = []; let l = line; while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); } out.push(l); return out.join('\r\n'); };
const stamp = (date, time) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

export function toIcs(events, todayIso) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Astrolabio//ES', 'CALSCALE:GREGORIAN'];
  for (const e of events) lines.push('BEGIN:VEVENT', `UID:${e.id}@astrolabio`, `DTSTAMP:${todayIso.replace(/-/g, '')}T000000Z`, `DTSTART:${stamp(e.date, e.start)}`, `DTEND:${stamp(e.date, e.end)}`, `SUMMARY:${esc(e.title)}`, 'END:VEVENT');
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

function toLocal(value, utc) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/.exec(value); if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (!utc) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
  const dt = new Date(Date.UTC(y, mo - 1, d, h, mi));
  return { date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`, time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}` };
}

export function parseIcs(text) {
  const lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/), events = []; let skipped = 0, cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') {
      if (cur) {
        const s = cur.DTSTART && !/VALUE=DATE(;|$)/.test(cur.DTSTART.params) && /T/.test(cur.DTSTART.value) ? toLocal(cur.DTSTART.value, /Z$/.test(cur.DTSTART.value)) : null;
        if (!s) skipped++;
        else {
          const en = cur.DTEND && /T/.test(cur.DTEND.value) ? toLocal(cur.DTEND.value, /Z$/.test(cur.DTEND.value)) : null;
          let end = en && en.date === s.date && en.time > s.time ? en.time : '23:59';
          if (!en) { const t = Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3)) + 60; end = t < 1440 ? `${pad(Math.floor(t / 60))}:${pad(t % 60)}` : '23:59'; }
          if (end > s.time) events.push({ title: unesc(cur.SUMMARY ? cur.SUMMARY.value : 'Evento').slice(0, 120) || 'Evento', date: s.date, start: s.time, end, kind: 'personal' }); else skipped++;
        }
      }
      cur = null; continue;
    }
    if (!cur) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const [name, ...params] = line.slice(0, i).split(';'); cur[name.toUpperCase()] = { value: line.slice(i + 1), params: params.join(';') };
  }
  return { events, skipped };
}
