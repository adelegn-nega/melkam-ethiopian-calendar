import { useEffect, useState } from 'react';
import { UserRoundPlus, LogIn, X } from 'lucide-react';
import { t } from '../utils/i18n.js';

export default function AuthDialog({ open, onClose, onAuthenticate, language }) {
  const [mode, setMode] = useState('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setMode('signin');
      setFullName('');
      setEmail('');
      setPassword('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (mode === 'signup' && !fullName.trim()) {
      setError(t(language, 'nameRequired'));
      return;
    }
    if (mode === 'signup' && new TextEncoder().encode(password).length > 72) {
      setError(t(language, 'passwordTooLong'));
      return;
    }
    setLoading(true);
    try {
      await onAuthenticate(mode, fullName, email, password);
      onClose();
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title">
        <button type="button" className="dialog-close" aria-label={t(language, 'authDialogClose')} onClick={onClose}><X size={19} /></button>
        <div className="auth-icon">{mode === 'signin' ? <LogIn size={20} /> : <UserRoundPlus size={20} />}</div>
        <h2 id="auth-dialog-title">{t(language, mode === 'signin' ? 'authTitle' : 'registerTitle')}</h2>
        <p>{t(language, mode === 'signin' ? 'authDescription' : 'registerDescription')}</p>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <label className="form-label">{t(language, 'fullName')}
              <input autoComplete="name" required maxLength="150" value={fullName} onChange={(event) => setFullName(event.target.value)} />
            </label>
          )}
          <label className="form-label">{t(language, 'email')}
            <input type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="abebe@example.com" />
          </label>
          <label className="form-label">{t(language, 'password')}
            <input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={mode === 'signup' ? 8 : undefined} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signin' ? 'password' : t(language, 'passwordHint')} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="save-event-button" disabled={loading}>
            {loading ? t(language, mode === 'signin' ? 'signingIn' : 'creatingAccount') : t(language, mode === 'signin' ? 'signIn' : 'createAccount')}
          </button>
        </form>
        <p className="auth-mode-toggle">
          {t(language, mode === 'signin' ? 'noAccount' : 'hasAccount')}
          <button type="button" onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError('');
          }}>{t(language, mode === 'signin' ? 'createAccount' : 'signIn')}</button>
        </p>
      </section>
    </div>
  );
}
