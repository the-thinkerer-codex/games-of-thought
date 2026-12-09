import { useState } from 'react';
import { ask, getKey, getModel, saveSettings, TEXT_MODEL } from '../../core/ai';
import { useAsk } from '../../ui/assist';
import { Head } from '../../ui/kit';

export default function Settings() {
  const [key, setKey] = useState(getKey); const [model, setModel] = useState(getModel); const [msg, setMsg] = useState('');
  const { busy, error, run } = useAsk();
  const save = () => { try { saveSettings(key, model); setMsg('Saved.'); return true; } catch { setMsg('This browser would not store the key.'); return false; } };
  return <><Head title="Settings" line="An optional companion." />
    <ol><li>Create a free account at <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">console.groq.com/keys</a>.</li><li>Create an API key and paste it below.</li></ol>
    <label className="field"><span>Groq API key</span><input type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} /></label>
    <label className="field"><span>Text model</span><small>Default: {TEXT_MODEL}</small><input value={model} onChange={e => setModel(e.target.value)} /></label>
    <div className="bar"><button className="primary" onClick={save}>Save</button>
      <button disabled={busy || !key} onClick={() => { if (save()) void run(async signal => { await ask('Reply with the single word: ready', { signal }); setMsg('Connection works.'); }); }}>Test connection</button>
      <button onClick={() => { setKey(''); saveSettings('', model); setMsg('Key removed.'); }}>Remove key</button></div>
    <p role="status">{busy ? 'Testing…' : msg}</p><p role="alert">{error}</p>
    <p className="muted">The key is stored unencrypted in this browser and sent only to Groq. It is not part of backups or exports. Anyone who can use this browser profile could read it, so do not save it on a shared computer, and revoke it in the Groq console if in doubt. Free-tier use is rate limited.</p></>;
}
