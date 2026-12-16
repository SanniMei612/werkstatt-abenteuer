import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from './edition';

/** Fängt unerwartete Fehler ab: statt einer leeren Seite gibt es einen Ausweg. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif', fontSize: 20, maxWidth: 560, margin: '40px auto', textAlign: 'center' }}>
        <div style={{ fontSize: 64 }} aria-hidden>🦫🔧</div>
        <h1 style={{ fontSize: 28 }}>Hoppla, da hat etwas geklemmt.</h1>
        <p>Bitte einmal neu laden. Dein Fortschritt ist gespeichert.</p>
        <button style={{ fontSize: 22, padding: '14px 28px', borderRadius: 14, border: 0, background: '#2f6f4f', color: '#fff', cursor: 'pointer' }} onClick={() => location.reload()}>↻ Neu laden</button>
        <p style={{ fontSize: 14, color: '#555', marginTop: 32 }}>
          Klappt es immer noch nicht, kann die Lehrkraft den Spielstand auf diesem Gerät löschen:{' '}
          <button style={{ fontSize: 14 }} onClick={() => { if (window.confirm('Spielstand auf diesem Gerät wirklich löschen?')) { try { localStorage.removeItem(STORAGE_KEY); } catch { /* */ } location.reload(); } }}>Spielstand löschen</button>
        </p>
      </div>
    );
  }
}
