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
  const eventFormRef = useRef(null);
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setEditing(initialEditingEvent || null);
      setForm(initialEditingEvent ? formFromEvent(initialEditingEvent) : EMPTY_FORM);
      setFormError('');
    }
  }, [open, date?.year, date?.month, date?.day, initialEditingEvent?.id]);

  if (!open || !date) return null;
  const month = ETHIOPIAN_MONTHS[date.month - 1];
  const datePayload = { eth_year: date.year, eth_month: date.month, eth_day: date.day };

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    requestAnimationFrame(() => {
      eventFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  };

  const startEdit = (event) => {
    setEditing(event);
    setForm(formFromEvent(event));
    setFormError('');
    requestAnimationFrame(() => {
      eventFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setFormError(t(language, 'titleRequired'));
      return;
    }
    if (new TextEncoder().encode(form.description).length > 65535) {
      setFormError(t(language, 'descriptionTooLong'));
      return;
    }
    setSaving(true);
    setFormError('');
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
      setFormError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (eventId) => {
    setFormError('');
    setDeletingId(eventId);
    try {
      await onDelete(eventId);
      if (editing?.id === eventId) startCreate();
    } catch (deleteError) {
      setFormError(deleteError.message);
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
              <input ref={titleInputRef} required maxLength="200" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder={t(language, 'titlePlaceholder')} />
            </label>
            <label className="form-label">{t(language, 'description')} <span className="optional-label">{t(language, 'optional')}</span>
              <textarea rows="2" maxLength="65535" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder={t(language, 'descriptionPlaceholder')} />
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
                <input type="time" value={form.event_time} onChange={(event) => setForm({ ...form, event_time: event.target.value })} />
              </label>
            </div>
            <label className="form-label">{t(language, 'reminder')} <span className="optional-label">{t(language, 'optional')}</span>
              <select value={form.reminder_offset_minutes} onChange={(event) => setForm({ ...form, reminder_offset_minutes: event.target.value })}>
                <option value="">{t(language, 'noReminder')}</option>
                <option value="0">{t(language, 'reminderAtEventTime')}</option>
                <option value="15">{t(language, 'reminder15MinutesBefore')}</option>
                <option value="60">{t(language, 'reminder1HourBefore')}</option>
                <option value="1440">{t(language, 'reminder1DayBefore')}</option>
              </select>
            </label>
            {formError && <p className="form-error" role="alert">{formError}</p>}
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
