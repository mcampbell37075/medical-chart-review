import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Check, ChevronRight, CircleAlert, ClipboardList, FileText, FlaskConical, Moon, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Theme = 'light' | 'dark';
const themeStorageKey = 'chart-review-theme';

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeStorageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

type Status = 'pending' | 'in_review' | 'approved';
type Action = 'confirm' | 'replace' | 'remove';
type Lookup = { code: string; label: string };
type Item = Lookup & { suspect: boolean; decision: Action | null; replacement: string | null };
type Chart = {
  id: string; patient: string; age: number; date: string; service: string; clinician: string;
  status: Status; reason: string; note: string; reviewer: string; codes: Item[];
};
const statusNames = { pending: 'Pending', in_review: 'In Review', approved: 'Approved' };
const filters: Array<'all' | Status> = ['all', 'pending', 'in_review', 'approved'];
const initials = (name: string) => name.split(' ').map(part => part[0]).join('');
const unresolved = (chart: Chart) => chart.codes.filter(item => item.suspect && !item.decision).length;

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/' + path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(typeof error.detail === 'string' ? error.detail : 'The request failed. Try again.');
  }
  return response.json();
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={'status ' + status}><i />{statusNames[status]}</span>;
}

function ReplacementPicker({ item, lookup, close, save, busy }: {
  item: Item; lookup: Lookup[]; close: () => void; save: (code: string) => void; busy: boolean;
}) {
  const [query, setQuery] = useState('');
  const matches = lookup.filter(code => code.code !== item.code &&
    (code.code + ' ' + code.label).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="picker">
    <div className="picker-heading"><strong>Select a replacement</strong><button className="icon-button" aria-label="Close lookup" onClick={close}><X size={16} /></button></div>
    <label className="search"><Search size={16} /><input aria-label="Search ICD-10-CM lookup" autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by code or description" /></label>
    <div className="lookup-results">
      {matches.map(code => <button key={code.code} disabled={busy} onClick={() => save(code.code)}><b>{code.code}</b><span>{code.label}</span><ChevronRight size={14} /></button>)}
      {!matches.length && <p>No matching codes.</p>}
    </div>
  </div>;
}

function App() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [charts, setCharts] = useState<Chart[]>([]);
  const [lookup, setLookup] = useState<Lookup[]>([]);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [picker, setPicker] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  function load() {
    setLoading(true);
    setError('');
    Promise.all([api<Chart[]>('charts'), api<Lookup[]>('codes')])
      .then(([queue, catalog]) => {
        setCharts(queue);
        setLookup(catalog);
        setSelected(queue[0]?.id ?? '');
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#132320' : '#193832');
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // The toggle still works when browser storage is unavailable.
    }
  }, [theme]);
  const visible = charts.filter(chart => filter === 'all' || chart.status === filter);
  const chart = visible.find(chart => chart.id === selected) ?? visible[0];
  const suspects = chart?.codes.filter(item => item.suspect) ?? [];
  const remaining = chart ? unresolved(chart) : 0;
  const approved = chart?.status === 'approved';

  async function update(path: string, options: RequestInit, message: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updated = await api<Chart>(path, options);
      setCharts(current => current.map(item => item.id === updated.id ? updated : item));
      setSelected(updated.id);
      setFilter(current => current !== 'all' && current !== updated.status ? updated.status : current);
      setPicker(null);
      setNotice(message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function decide(item: Item, action: Action, replacement?: string) {
    if (chart) void update('charts/' + chart.id + '/codes/' + item.code, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, replacement }),
    }, 'Decision saved');
  }

  return <>
    <header className="topbar">
      <div className="brand"><span className="brand-icon"><Activity size={22} /></span><span>Chart Review</span></div>
      <div className="account">
        <button type="button" className="theme-toggle" aria-label="Dark mode" aria-pressed={theme === 'dark'} onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}>
          <Moon size={16} aria-hidden="true" />
          <span>Dark mode</span>
        </button>
        <span className="demo"><FlaskConical size={14} /> Synthetic data</span><span className="account-divider" /><span className="avatar reviewer">AM</span><div><strong>Alex Morgan</strong><small>Chart reviewer</small></div></div>
    </header>
    <main className="workspace">
      <aside className="queue" aria-label="Chart queue">
        <div className="queue-head">
          <div className="queue-title"><ClipboardList size={21} /><h1>My queue</h1></div>
          <p>{charts.filter(item => item.status !== 'approved').length} charts awaiting approval</p>
          <div className="filters" aria-label="Filter by status">
            {filters.map(value => <button key={value} disabled={busy} aria-pressed={filter === value} onClick={() => { setFilter(value); setPicker(null); setNotice(''); setError(''); }}>{value === 'all' ? 'All' : statusNames[value]}{value === 'all' && <span>{charts.length}</span>}</button>)}
          </div>
        </div>
        <div className="queue-list">
          {visible.map(item => <button key={item.id} className={'queue-row ' + (item.id === chart?.id ? 'selected' : '')} aria-current={item.id === chart?.id ? 'true' : undefined} disabled={busy} onClick={() => { setSelected(item.id); setPicker(null); setNotice(''); setError(''); }}>
            <div className="row-top"><strong>{item.patient}</strong><ChevronRight size={17} /></div>
            <div className="row-meta">{item.id} <span>·</span> {item.date}</div>
            <div className="row-bottom"><StatusBadge status={item.status} />{unresolved(item) > 0 && <span className="flags"><CircleAlert size={13} />{unresolved(item)} suspect</span>}</div>
          </button>)}
          {!visible.length && !loading && <p className="empty">No charts in this view.</p>}
        </div>
        <div className="queue-footer">Showing {visible.length} of {charts.length} charts</div>
      </aside>
      <section className="chart" aria-label="Selected chart">
        {error && <div className="error" role="alert">{error} {!charts.length && <button onClick={load}>Retry</button>}</div>}
        {loading && <p role="status">Loading charts…</p>}
        {!chart && !loading && !error && <p>Select a chart to review.</p>}
        {chart && <>
          <div className="breadcrumb"><ClipboardList size={15} /> My queue <ChevronRight size={14} /> <b>{chart.id}</b></div>
          <div className="chart-heading">
            <span className="avatar patient">{initials(chart.patient)}</span>
            <div className="identity"><h2>{chart.patient}</h2><p>{chart.id} <span>·</span> Age {chart.age} <span>·</span> {chart.service}</p></div>
            <StatusBadge status={chart.status} />
          </div>
          <div className="review-grid">
            <section className="card encounter">
              <div className="section-title"><span className="section-icon"><FileText size={19} /></span><h3>Encounter summary</h3></div>
              <dl className="metadata"><div><dt>Encounter date</dt><dd>{chart.date}</dd></div><div><dt>Clinician</dt><dd>{chart.clinician}</dd></div><div><dt>Visit reason</dt><dd>{chart.reason}</dd></div></dl>
              <div className="note"><div><UserRound size={16} /> Clinical note</div><p>{chart.note}</p></div>
            </section>
            <section className="card code-panel">
              <div className="code-title"><div className="section-title"><span className="section-icon"><ShieldCheck size={19} /></span><h3>ICD-10-CM codes</h3></div><span className="remaining">{remaining ? remaining + ' to review' : 'Review complete'}</span></div>
              <div className="progress-info"><span>Review progress</span><strong>{suspects.length - remaining} of {suspects.length} resolved</strong></div>
              <progress aria-label="Suspect code review progress" max={suspects.length || 1} value={suspects.length - remaining} />
              <div className="code-list">
                {chart.codes.map(item => <article key={item.code} className={'code-item ' + (item.suspect && !item.decision ? 'suspect' : '')}>
                  <div className="code-label"><strong>{item.code}</strong>{item.suspect && <span className={'tag ' + (item.decision ? 'resolved' : '')}>{item.decision ? <Check size={13} /> : <CircleAlert size={13} />}{item.decision ? {confirm: 'Confirmed', replace: 'Replaced', remove: 'Removed'}[item.decision] : 'Suspect'}</span>}</div>
                  <p>{item.label}</p>
                  {item.replacement && <div className="replacement"><ArrowRight size={15} /><span><b>{item.replacement}</b> {lookup.find(code => code.code === item.replacement)?.label}</span></div>}
                  {item.suspect && !approved && <div className="actions">
                    <button disabled={busy} onClick={() => decide(item, 'confirm')}><Check size={14} /> Confirm</button>
                    <button disabled={busy} aria-expanded={picker === item.code} onClick={() => setPicker(picker === item.code ? null : item.code)}>Replace</button>
                    <button disabled={busy} onClick={() => decide(item, 'remove')}>Remove</button>
                  </div>}
                  {picker === item.code && <ReplacementPicker item={item} lookup={lookup} close={() => setPicker(null)} save={code => decide(item, 'replace', code)} busy={busy} />}
                </article>)}
              </div>
            </section>
          </div>
          <div className="approval">
            <span className="section-icon"><ShieldCheck size={21} /></span>
            <div className="approval-copy"><strong>{approved ? 'Chart approved' : 'Chart approval'}</strong><p>{approved ? 'The completed review is available to view.' : remaining ? 'Resolve every suspect code to approve this chart.' : 'All suspect codes are resolved. This chart is ready to approve.'}</p></div>
            {!approved && <button className="primary" disabled={busy || remaining > 0} onClick={() => void update('charts/' + chart.id + '/approve', {method: 'POST'}, 'Chart approved')}><Check size={17} /> Approve chart</button>}
          </div>
          <div className="notice" role="status">{notice}</div>
        </>}
      </section>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
