import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, Clock3, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ETHIOPIAN_MONTHS, formatGregorianDate, toGeezNumber } from '../utils/calendar.js';
import { t } from '../utils/i18n.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'personal',
  event_time: '',
  reminder_offset_minutes: '',
};

function formFromEvent(event) {
  return {
    title: event.title || '',
    description: event.description || '',
    category: event.category || 'personal',
    event_time: event.event_time ? event.event_time.slice(0, 5) : '',
    reminder_offset_minutes: event.reminder_offset_minutes == null
      ? ''
      : String(event.reminder_offset_minutes),
  };
}

function reminderLabelKey(offset) {
  return ({
    0: 'reminderAtEventTime',
    15: 'reminder15MinutesBefore',
    60: 'reminder1HourBefore',
    1440: 'reminder1DayBefore',
  })[offset];
}

export default function EventDrawer({
  open,
  date,
  events,
  loading,
  error,
  onClose,
  onSave,
  onDelete,
  authenticated,
  onLogin,
  language,
  initialEditingEvent,
}) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [formErrorField, setFormErrorField] = useState('');
  const eventFormRef = useRef(null);
  const titleInputRef = useRef(null);
  const eventTimeInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setEditing(initialEditingEvent || null);
      setForm(initialEditingEvent ? formFromEvent(initialEditingEvent) : EMPTY_FORM);
      setFormError('');
      setFormErrorField('');
    }
  }, [open, date?.year, date?.month, date?.day, initialEditingEvent?.id]);

  if (!open || !date) return null;
  const month = ETHIOPIAN_MONTHS[date.month - 1];
  const datePayload = { eth_year: date.year, eth_month: date.month, eth_day: date.day };
  const updateFormField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError('');
    setFormErrorField('');
  };

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormErrorField('');
    requestAnimationFrame(() => {
      eventFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  };

  const startEdit = (event) => {
    setEditing(event);
    setForm(formFromEvent(event));
    setFormError('');
    setFormErrorField('');
    requestAnimationFrame(() => {
      eventFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setFormError(t(language, 'titleRequired'));
      setFormErrorField('title');
      titleInputRef.current?.focus();
      return;
    }
    if (form.reminder_offset_minutes !== '' && !form.event_time) {
      setFormError(t(language, 'reminderRequiresTime'));
      setFormErrorField('event_time');
      eventTimeInputRef.current?.focus();
      return;
    }
    if (new TextEncoder().encode(form.description).length > 65535) {
      setFormError(t(language, 'descriptionTooLong'));
      setFormErrorField('description');
      return;
    }
    setSaving(true);
    setFormError('');
    setFormErrorField('');
    try {
      await onSave(editing?.id, {
        ...datePayload,
        ...form,
        title: form.title.trim(),
        event_time: form.event_time || null,
        reminder_offset_minutes: form.reminder_offset_minutes === ''
          ? null
          : Number(form.reminder_offset_minutes),
        description: form.description || null,
      });
      startCreate();
    } catch (saveError) {
      if (saveError.message === 'event_time is required when a reminder is set') {
        setFormError(t(language, 'reminderRequiresTime'));
        setFormErrorField('event_time');
      } else if (saveError.message.includes('event_time')) {
        setFormError(t(language, 'invalidEventTime'));
        setFormErrorField('event_time');
      } else if (saveError.message.includes('title')) {
        setFormError(t(language, 'titleRequired'));
        setFormErrorField('title');
      } else if (saveError.message.includes('description')) {
        setFormError(t(language, 'descriptionTooLong'));
        setFormErrorField('description');
      } else {
        setFormError(saveError.message);
        setFormErrorField('');
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async (eventId) => {
    setFormError('');
    setFormErrorField('');
    setDeletingId(eventId);
    try {
      await onDelete(eventId);
      if (editing?.id === eventId) startCreate();
    } catch (deleteError) {
      setFormError(deleteError.message);
      setFormErrorField('');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <aside className="event-drawer" role="dialog" aria-labelledby="event-drawer-title">
        <div className="drawer-header">
          <div className="drawer-date-icon"><CalendarDays size={19} /></div>
          <div>
            <p className="eyebrow">{t(language, 'yourDay')}</p>
            <h2 id="event-drawer-title" lang={language === 'am' ? 'am' : 'en'}>
              {language === 'am'
                ? `${month?.am} ${toGeezNumber(date.day)}, ${date.year} ዓ.ም`
                : `${month?.en} ${date.day}, ${date.year} E.C.`}
            </h2>
            <p>{formatGregorianDate(date.gregorianDate, undefined, language === 'am' ? 'am-ET' : 'en-US')}</p>
          </div>
          <button type="button" className="drawer-close" aria-label={t(language, 'eventDrawerClose')} onClick={onClose}><X size={20} /></button>
        </div>

        <div className="drawer-content">
          <div className="drawer-section-title">
            <div><h3>{t(language, 'eventsAndReminders')}</h3><span>{events.length} {events.length === 1 ? t(language, 'eventCount') : t(language, 'eventsCount')}</span></div>
            <button type="button" className="new-event-button" onClick={startCreate} disabled={saving || deletingId !== null}><Plus size={15} /> {t(language, 'newEvent')}</button>
          </div>

          {loading && <div className="drawer-loading"><span className="spinner" /> {t(language, 'loadingEvents')}</div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!loading && !events.length && <div className="empty-events"><span className="empty-calendar"><CalendarDays size={22} /></span><strong>{t(language, 'emptyEventTitle')}</strong><span>{t(language, 'emptyEventDescription')}</span></div>}
          <div className="event-list">
            {events.map((event) => (
              <article className={`event-item category-${event.category}`} key={event.id}>
                <div className="event-item-marker" />
                <div className="event-item-copy">
                  <strong>{event.title}</strong>
                  {event.description && <p>{event.description}</p>}
                  <span className="event-meta">
                    {t(language, event.category)}
                    {event.event_time && <><span>·</span><Clock3 size={12} /> {event.event_time.slice(0, 5)}</>}
                    {event.reminder_offset_minutes != null && <><span>·</span><Bell size={12} /> {t(language, reminderLabelKey(event.reminder_offset_minutes))}</>}
                  </span>
                </div>
                <div className="event-item-actions">
                  <button type="button" aria-label={`${t(language, 'edit')} ${event.title}`} onClick={() => startEdit(event)} disabled={saving || deletingId !== null}><Pencil size={14} /><span>{t(language, 'edit')}</span></button>
                  <button type="button" aria-label={`${t(language, deletingId === event.id ? 'deleting' : 'delete')} ${event.title}`} onClick={() => remove(event.id)} disabled={saving || deletingId !== null} aria-busy={deletingId === event.id}>
                    {deletingId === event.id ? <span className="spinner event-action-spinner" aria-hidden="true" /> : <Trash2 size={14} />}
                    <span>{t(language, deletingId === event.id ? 'deleting' : 'delete')}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {!authenticated && (
            <div className="auth-required">
              <strong>{t(language, 'signInToManage')}</strong>
              <span>{t(language, 'privateEvents')}</span>
              <button type="button" onClick={onLogin}>{t(language, 'signIn')}</button>
            </div>
          )}
          {authenticated && <form ref={eventFormRef} className="event-form" onSubmit={submit} aria-busy={saving}>
            <div className="event-form-heading">
              <h3>{editing ? t(language, 'editEvent') : t(language, 'addEventTitle')}</h3>
              {editing && <button type="button" className="text-button" onClick={startCreate} disabled={saving || deletingId !== null}>{t(language, 'cancelEdit')}</button>}
            </div>
            <label className="form-label">{t(language, 'title')}
              <input ref={titleInputRef} id="event-title" required maxLength="200" value={form.title} onChange={(event) => updateFormField('title', event.target.value)} placeholder={t(language, 'titlePlaceholder')} aria-invalid={formErrorField === 'title'} aria-describedby={formErrorField === 'title' ? 'event-form-error' : undefined} />
            </label>
            <label className="form-label">{t(language, 'description')} <span className="optional-label">{t(language, 'optional')}</span>
              <textarea id="event-description" rows="2" maxLength="65535" value={form.description} onChange={(event) => updateFormField('description', event.target.value)} placeholder={t(language, 'descriptionPlaceholder')} aria-invalid={formErrorField === 'description'} aria-describedby={formErrorField === 'description' ? 'event-form-error' : 'event-description-help'} />
              <span id="event-description-help" className="optional-label">{form.description.length.toLocaleString()} / 65,535</span>
            </label>
            <div className="event-form-row">
              <label className="form-label">{t(language, 'category')}
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  <option value="personal">{t(language, 'personal')}</option>
                  <option value="work">{t(language, 'work')}</option>
                  <option value="holiday">{t(language, 'holiday')}</option>
                  <option value="birthday">{t(language, 'birthday')}</option>
                </select>
              </label>
              <label className="form-label">{t(language, 'eventTime')} <span className="optional-label">{t(language, 'optional')}</span>
                <input ref={eventTimeInputRef} id="event-time" type="time" value={form.event_time} onChange={(event) => updateFormField('event_time', event.target.value)} aria-invalid={formErrorField === 'event_time'} aria-describedby={formErrorField === 'event_time' ? 'event-form-error' : undefined} />
              </label>
            </div>
            <label className="form-label">{t(language, 'reminder')} <span className="optional-label">{t(language, 'optional')}</span>
              <select value={form.reminder_offset_minutes} onChange={(event) => updateFormField('reminder_offset_minutes', event.target.value)} aria-invalid={formErrorField === 'event_time'} aria-describedby={formErrorField === 'event_time' ? 'event-form-error' : undefined}>
                <option value="">{t(language, 'noReminder')}</option>
                <option value="0">{t(language, 'reminderAtEventTime')}</option>
                <option value="15">{t(language, 'reminder15MinutesBefore')}</option>
                <option value="60">{t(language, 'reminder1HourBefore')}</option>
                <option value="1440">{t(language, 'reminder1DayBefore')}</option>
              </select>
            </label>
            {formError && <p id="event-form-error" className="form-error" role="alert" aria-live="assertive">{formError}</p>}
            <button type="submit" className="save-event-button" disabled={saving || deletingId !== null}>
              {saving ? <span className="button-spinner" /> : null}
              {saving ? t(language, 'saving') : editing ? t(language, 'saveChanges') : t(language, 'addToCalendar')}
            </button>
          </form>}
        </div>
      </aside>
    </div>
  );
}
