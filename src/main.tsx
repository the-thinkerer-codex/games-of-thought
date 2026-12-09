import { Component, StrictMode, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './ui/theme.css';
import { games } from './core/registry';
import { useRoute } from './core/router';
import { db, type Encounter } from './core/db';

const Settings = lazy(() => import('./games/settings'));
const questions = ['What did you walk past today without seeing?', 'Which word do you use most without examining it?', 'What would have to be true for you to change your mind?', 'Where in your morning is there a feedback loop?', 'Which fictional character do you judge too quickly?'];

function Arcade() {
  const [recent, set] = useState<Encounter | undefined>();
  useEffect(() => { db.encounters.orderBy('updatedAt').last().then(set).catch(() => {}); }, []);
  return <>
    <header className="hero"><h1>Games of Thought</h1><p className="line">A playground for the curious mind.</p>
      <p className="question">{questions[new Date().getDate() % questions.length]}</p></header>
    {recent && <p className="resume"><a href={`#/${recent.game}/${recent.id}`}>Resume: <b>{recent.title}</b> →</a></p>}
    <ul className="arcade">{games.map(g => <li key={g.slug} data-game={g.slug}><a href={`#/${g.slug}`}>
      <span className="glyph" aria-hidden>{g.glyph}</span><span><h2>{g.name}</h2><em>{g.epigraph}</em><p>{g.blurb}</p></span></a></li>)}</ul>
  </>;
}
class Guard extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() { return this.state.err ? <p>Something in this room failed to load. Your saved work is untouched. <a href="#/" onClick={() => location.reload()}>Reload</a></p> : this.props.children; }
}
function App() {
  const route = useRoute();
  const game = games.find(g => g.slug === route.game);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [light, setLight] = useState(() => { try { return localStorage.getItem('got-theme') === 'light'; } catch { return false; } });
  useEffect(() => { document.documentElement.dataset.theme = light ? 'light' : 'dark'; try { localStorage.setItem('got-theme', light ? 'light' : 'dark'); } catch { /* preference only */ } }, [light]);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine); addEventListener('online', on); addEventListener('offline', on);
    navigator.storage?.persist?.().catch(() => {});
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      const had = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('./sw.js').then(reg => {
        const check = () => { if (reg.waiting && had) setWaiting(reg.waiting); };
        check(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check));
      }).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); });
    }
  }, []);
  useEffect(() => { document.title = game ? `${game.name} · Games of Thought` : 'Games of Thought'; }, [game]);
  return <div data-game={game?.slug ?? 'home'} className="shell">
    <nav><a href="#/" className="brand">Arcade</a>
      <div>{games.map(g => <a key={g.slug} href={`#/${g.slug}`} aria-current={g === game ? 'page' : undefined} title={g.name}><span aria-hidden>{g.glyph}</span><span className="navname">{g.name}</span></a>)}</div>
      <a href="#/settings" aria-label="Settings">⚙</a>
      <button onClick={() => setLight(!light)} aria-label="Toggle light theme">{light ? '☾' : '☀'}</button></nav>
    {waiting && <p className="notice">A new version is ready. <button onClick={() => waiting.postMessage('update')}>Update now</button></p>}
    {!online && <p className="notice">Offline. Everything here still works; external links will not.</p>}
    <main><Guard key={route.game + route.id}><Suspense fallback={<p className="muted">Entering…</p>}>
      {game ? <game.View route={route} /> : route.game === 'settings' ? <Settings /> : <Arcade />}</Suspense></Guard></main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
