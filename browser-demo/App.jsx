import { useState } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  CopyX,
  MailWarning,
  Table2,
  ShieldCheck,
  Braces,
} from 'lucide-react';
export const brand = 'GrowEasy',
  Logo = FileSpreadsheet;
const sample =
  'Lead,Email,Company\nAsh,ash@example.com,Orbit\nKai,kai@example.com,North\nAsh,ash@example.com,Orbit\nRobin,,Atlas';
function mapCSV(text) {
  const parse = (s) =>
    s
      .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((v) => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
  const [header, ...rows] = text.trim().split(/\r?\n/).slice(0, 101).map(parse);
  const name = header.findIndex((h) => /^(name|full.?name|lead|contact|customer)/i.test(h)),
    company = header.findIndex((h) => /^(company|org|business)/i.test(h));
  const seen = new Set();
  return rows.map((row) => {
    const email = (row.join(' ').match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i) || [
      '',
    ])[0].toLowerCase();
    const status = !email ? 'Missing email' : seen.has(email) ? 'Duplicate' : 'Ready';
    if (email) seen.add(email);
    return { name: row[name] || 'Unnamed', company: row[company] || '—', email, status };
  });
}
export default function App() {
  const [text, set] = useState(sample);
  const rows = mapCSV(text),
    ready = rows.filter((r) => r.status === 'Ready').length;
  return (
    <>
      <div className="hero-title between">
        <div>
          <div className="eyebrow">Contacts / Import</div>
          <h1>CSV lead mapper</h1>
          <p>Paste your CSV to preview contact fields and catch duplicate or missing emails.</p>
        </div>
        <div className="tag">
          <ShieldCheck size={17} />
          Local processing
        </div>
      </div>
      <div className="grid import">
        <section className="panel">
          <div className="between">
            <h2 className="flex">
              <Braces size={20} />
              Source CSV
            </h2>
            <button className="restore" onClick={() => set(sample)}>
              Use sample
            </button>
          </div>
          <div className="editor">
            <div className="between">
              <span className="flex">
                <FileSpreadsheet size={15} />
                Input
              </span>
              <span>{text ? text.trim().split(/\r?\n/).length - 1 : 0} data rows</span>
            </div>
            <textarea
              spellCheck="false"
              id="csv"
              aria-label="CSV input"
              maxLength={20000}
              value={text}
              placeholder="Name,Email,Company"
              onChange={(e) => set(e.target.value)}
            />
          </div>
          <small>Include a header row. Up to 100 contacts are shown.</small>
        </section>
        <section className="panel">
          <div className="between">
            <h2 className="flex">
              <Table2 size={20} />
              Contact preview
            </h2>
            <span className="tag">Read only</span>
          </div>
          <div className="summary" aria-live="polite">
            {[
              [CheckCircle2, ready, 'Ready'],
              [CopyX, rows.filter((r) => r.status === 'Duplicate').length, 'Duplicates'],
              [MailWarning, rows.filter((r) => !r.email).length, 'Missing email'],
            ].map(([Icon, n, s]) => (
              <div key={s}>
                <Icon size={17} />
                <b>{n}</b>
                <small>{s}</small>
              </div>
            ))}
          </div>
          <div className="table">
            <div className="record heading">
              <span>Contact</span>
              <span>Company</span>
              <span>Status</span>
            </div>
            {rows.map(({ name, company, email, status }, i) => (
              <div className="record" key={i}>
                <div>
                  <b>{name}</b>
                  <small>{email || 'No email'}</small>
                </div>
                <div>{company}</div>
                <span className={'tag ' + (status === 'Ready' ? '' : 'warn')}>{status}</span>
              </div>
            ))}
            {!rows.length && <p>Enter a CSV header and at least one contact.</p>}
          </div>
        </section>
      </div>
      <p className="footnote flex">
        <ShieldCheck size={17} />
        This preview uses local rules. No data is sent to a CRM or AI service.
      </p>
    </>
  );
}
