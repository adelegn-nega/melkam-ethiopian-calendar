import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ETHIOPIAN_MONTHS } from '../utils/calendar.js';

const EMPTY_FORM = {
  name_am: '',
  name_en: '',
  eth_month: 1,
  eth_day: 1,
  is_public_holiday: false,
};

const TEXT = {
  en: {
    title: 'Custom holidays',
    add: 'Add custom holiday',
    edit: 'Edit custom holiday',
    nameAm: 'Amharic name',
    nameEn: 'English name',
    month: 'Ethiopian month',
    day: 'Day',
    public: 'Mark as a holiday in my calendar',
    signInRequired: 'Sign in to manage your private custom holidays.',
    signIn: 'Sign in or create an account',
    nameAmRequired: 'Enter an Amharic holiday name.',
    nameEnRequired: 'Enter an English holiday name.',
    nameTooLong: 'Holiday names must be no more than 150 characters.',
    pagume6Help: 'Pagume 6 occurs only in Ethiopian leap years.',
    pagumeDayLimit: 'Pagume has 5 days in common years and 6 days in leap years.',
    save: 'Save holiday',
    cancel: 'Cancel',
    none: 'No custom holidays yet.',
    loading: 'Loading custom holidays…',
    saving: 'Saving…',
    editLabel: 'Edit',
    deleteLabel: 'Delete',
  },
  am: {
    title: 'ብጁ በዓላት',
    add: 'ብጁ በዓል ጨምር',
    edit: 'ብጁ በዓል አርም',
    nameAm: 'የአማርኛ ስም',
    nameEn: 'የእንግሊዝኛ ስም',
    month: 'የኢትዮጵያ ወር',
    day: 'ቀን',
    public: 'በግል የቀን መቁጠሪያዬ ላይ በዓል አድርግ',
    signInRequired: 'የግል ብጁ በዓላትዎን ለማስተዳደር ይግቡ።',
    signIn: 'ይግቡ ወይም መለያ ይፍጠሩ',
    nameAmRequired: 'የአማርኛ የበዓል ስም ያስገቡ።',
    nameEnRequired: 'የእንግሊዝኛ የበዓል ስም ያስገቡ።',
    nameTooLong: 'የበዓል ስሞች ከ150 ቁምፊዎች መብለጥ የለባቸውም።',
    pagume6Help: 'ጳጉሜ 6 በመዝለያ ዓመታት ብቻ ይኖራል።',
    pagumeDayLimit: 'ጳጉሜ በመደበኛ ዓመት 5 ቀን፣ በመዝለያ ዓመት 6 ቀን አለው።',
    save: 'በዓል አስቀምጥ',
    cancel: 'ሰርዝ',
    none: 'ብጁ በዓል የለም።',
    loading: 'ብጁ በዓላትን በመጫን ላይ…',
    saving: 'በማስቀመጥ ላይ…',
    editLabel: 'አርም',
    deleteLabel: 'ሰርዝ',
  },
};

export default function CustomHolidayManager({
  language,
  holidays,
  loading,
  error,
  onSave,
  onDelete,
  authenticated,
  onLogin,
}) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formErrorField, setFormErrorField] = useState('');
  const text = TEXT[language];

  useEffect(() => {
    if (!showForm) {
      setFormError('');
      setFormErrorField('');
    }
  }, [showForm]);

  const reset = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(false);
    setFormError('');
    setFormErrorField('');
  };

  const edit = (holiday) => {
    setEditing(holiday);
    setForm({
      name_am: holiday.name_am,
      name_en: holiday.name_en,
      eth_month: holiday.eth_month,
      eth_day: holiday.eth_day,
      is_public_holiday: holiday.is_public_holiday,
    });
    setShowForm(true);
    setFormError('');
    setFormErrorField('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name_am.trim()) {
      setFormError(text.nameAmRequired);
      setFormErrorField('name_am');
      return;
    }
    if (!form.name_en.trim()) {
      setFormError(text.nameEnRequired);
      setFormErrorField('name_en');
      return;
    }
    if (form.name_am.trim().length > 150 || form.name_en.trim().length > 150) {
      const field = form.name_am.trim().length > 150 ? 'name_am' : 'name_en';
      setFormError(text.nameTooLong);
      setFormErrorField(field);
      return;
    }
    if (Number(form.eth_month) === 13 && Number(form.eth_day) > 6) {
      setFormError(text.pagumeDayLimit);
      setFormErrorField('eth_day');
      return;
    }
    setSaving(true);
    setFormError('');
    setFormErrorField('');
    try {
      await onSave(editing?.id, { ...form, name_am: form.name_am.trim(), name_en: form.name_en.trim() });
      reset();
    } catch (saveError) {
      if (saveError.message.includes('eth_day must be between 1 and 6')) {
        setFormError(text.pagumeDayLimit);
        setFormErrorField('eth_day');
      } else if (saveError.message.includes('name_am')) {
        setFormError(text.nameAmRequired);
        setFormErrorField('name_am');
      } else if (saveError.message.includes('name_en')) {
        setFormError(text.nameEnRequired);
        setFormErrorField('name_en');
      } else {
        setFormError(saveError.message);
        setFormErrorField('');
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setFormError('');
    try {
      await onDelete(id);
      if (editing?.id === id) reset();
    } catch (deleteError) {
      setFormError(deleteError.message);
    }
  };

  return (
    <section className="custom-holiday-manager">
      <div className="custom-holiday-heading">
        <h4>{text.title}</h4>
        {authenticated && <button type="button" onClick={() => {
          setEditing(null);
          setForm(EMPTY_FORM);
          setShowForm(true);
          setFormError('');
          setFormErrorField('');
        }}><Plus size={14} /> {text.add}</button>}
      </div>
      {!authenticated && <div className="auth-required">
        <span>{text.signInRequired}</span>
        <button type="button" onClick={onLogin}>{text.signIn}</button>
      </div>}
      {authenticated && <>
      {loading && <p className="custom-holiday-loading">{text.loading}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !holidays.length && <p className="empty-note">{text.none}</p>}
      <div className="custom-holiday-list">
        {holidays.map((holiday) => (
          <article key={holiday.id}>
            <div>
              <strong lang={language === 'am' ? 'am' : 'en'}>
                {language === 'am' ? holiday.name_am : holiday.name_en}
              </strong>
              <span>{language === 'am'
                ? ETHIOPIAN_MONTHS[holiday.eth_month - 1]?.am
                : ETHIOPIAN_MONTHS[holiday.eth_month - 1]?.en} {holiday.eth_day}</span>
            </div>
            <div className="custom-holiday-actions">
              <button type="button" aria-label={`${text.editLabel} ${holiday.name_en}`} onClick={() => edit(holiday)}><Pencil size={13} /><span>{text.editLabel}</span></button>
              <button type="button" aria-label={`${text.deleteLabel} ${holiday.name_en}`} onClick={() => remove(holiday.id)}><Trash2 size={13} /><span>{text.deleteLabel}</span></button>
            </div>
          </article>
        ))}
      </div>
      {showForm && (
        <form className="custom-holiday-form" onSubmit={submit}>
          <h5>{editing ? text.edit : text.add}</h5>
          <label className="form-label">{text.nameAm}
            <input id="custom-holiday-name-am" required maxLength="150" lang="am" value={form.name_am} onChange={(event) => { setForm({ ...form, name_am: event.target.value }); setFormError(''); setFormErrorField(''); }} aria-invalid={formErrorField === 'name_am'} aria-describedby={formErrorField === 'name_am' ? 'custom-holiday-error' : undefined} />
          </label>
          <label className="form-label">{text.nameEn}
            <input id="custom-holiday-name-en" required maxLength="150" value={form.name_en} onChange={(event) => { setForm({ ...form, name_en: event.target.value }); setFormError(''); setFormErrorField(''); }} aria-invalid={formErrorField === 'name_en'} aria-describedby={formErrorField === 'name_en' ? 'custom-holiday-error' : undefined} />
          </label>
          <div className="custom-holiday-form-row">
            <label className="form-label">{text.month}
              <select value={form.eth_month} onChange={(event) => { setForm({ ...form, eth_month: Number(event.target.value) }); setFormError(''); setFormErrorField(''); }}>
                {ETHIOPIAN_MONTHS.map((month, index) => <option key={month.en} value={index + 1}>{language === 'am' ? month.am : month.en}</option>)}
              </select>
            </label>
            <label className="form-label">{text.day}
              <input id="custom-holiday-day" type="number" required min="1" max="30" value={form.eth_day} onChange={(event) => { setForm({ ...form, eth_day: Number(event.target.value) }); setFormError(''); setFormErrorField(''); }} aria-invalid={formErrorField === 'eth_day'} aria-describedby={formErrorField === 'eth_day' ? 'custom-holiday-error pagume6-help' : 'pagume6-help'} />
              <small id="pagume6-help" className="field-help">{text.pagume6Help}</small>
            </label>
          </div>
          <label className="custom-holiday-checkbox">
            <input type="checkbox" checked={form.is_public_holiday} onChange={(event) => setForm({ ...form, is_public_holiday: event.target.checked })} />
            {text.public}
          </label>
          {formError && <p id="custom-holiday-error" className="form-error" role="alert" aria-live="assertive">{formError}</p>}
          <div className="custom-holiday-form-actions">
            <button type="button" onClick={reset}>{text.cancel}</button>
            <button type="submit" disabled={saving}>{saving ? text.saving : text.save}</button>
          </div>
        </form>
      )}
      </>}
    </section>
  );
}
