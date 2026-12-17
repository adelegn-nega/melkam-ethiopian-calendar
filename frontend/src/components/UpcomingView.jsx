import { useMemo, useState } from 'react';
import { Bell, Clock3, Download, Pencil, Search, Trash2 } from 'lucide-react';
import { ETHIOPIAN_MONTHS, formatGregorianDate, toGeezNumber } from '../utils/calendar.js';
import { t } from '../utils/i18n.js';

function reminderKey(offset) {
  return ({
    0: 'reminderAtEventTime',
    15: 'reminder15MinutesBefore',
    60: 'reminder1HourBefore',
    1440: 'reminder1DayBefore',
  })[offset];
}

function eventDateLabel(event, language) {
  const month = ETHIOPIAN_MONTHS[Number(event.eth_month) - 1];
  if (!month) return '';
  return language === 'am'
    ? `${month.am} ${toGeezNumber(event.eth_day)}, ${event.eth_year} ዓ.ም`
    : `${month.en} ${event.eth_day}, ${event.eth_year} E.C.`;
}

export default function UpcomingView({
  events,
  loading,
  error,
  today,
  language,
  authenticated,
  onLogin,
  onEdit,
  onDelete,
  onExport,
  exportLoading,
  exportError,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const locale = language === 'am' ? 'am-ET' : 'en-US';
  const visibleEvents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(locale);
    return events.filter((event) => {
      if (category !== 'all' && event.category !== category) return false;
      if (!term) return true;
      return [
        event.title,
        event.description,
        event.category,
        t(language, event.category),
        eventDateLabel(event, language),
        event.gregorian_date,
        event.event_time,
      ].some((value) => String(value || '').toLocaleLowerCase(locale).includes(term));
    });
  }, [category, events, language, locale, search]);

  const remove = async (event) => {
    setDeletingId(event.id);
    setActionError('');
    try {
      await onDelete(event.id);
    } catch (deleteError) {
      setActionError(deleteError.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="upcoming-view" aria-labelledby="upcoming-title">
      <header className="secondary-view-heading">
        <div>
          <p className="eyebrow">{t(language, 'upcomingKicker')}</p>
          <h1 id="upcoming-title">{t(language, 'upcomingSearch')}</h1>
          <p>{t(language, 'upcomingDescription')}</p>
        </div>
        <button type="button" className="backup-button" onClick={onExport} disabled={exportLoading} aria-busy={exportLoading}>
          {exportLoading ? <span className="button-spinner" /> : <Download size={15} />}
          {exportLoading ? t(language, 'exportingBackup') : t(language, 'exportBackup')}
        </button>
      </header>
      {exportError && <p className="form-error" role="alert">{exportError}</p>}

      <div className="upcoming-filters">
        <label className="upcoming-search">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">{t(language, 'searchEvents')}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t(language, 'searchEvents')}
            disabled={!authenticated}
          />
        </label>
        <label className="upcoming-category-filter">
          <span>{t(language, 'filterCategory')}</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)} disabled={!authenticated}>
            <option value="all">{t(language, 'filterAllCategories')}</option>
            <option value="personal">{t(language, 'personal')}</option>
            <option value="work">{t(language, 'work')}</option>
            <option value="holiday">{t(language, 'holiday')}</option>
            <option value="birthday">{t(language, 'birthday')}</option>
          </select>
        </label>
      </div>

      {!authenticated && (
        <div className="auth-required upcoming-auth-required">
          <strong>{t(language, 'signInToViewUpcoming')}</strong>
          <span>{t(language, 'privateEvents')}</span>
          <button type="button" onClick={onLogin}>{t(language, 'signIn')}</button>
        </div>
      )}
      {authenticated && error && <p className="form-error" role="alert">{error}</p>}
      {authenticated && actionError && <p className="form-error" role="alert">{actionError}</p>}
      {authenticated && loading && (
        <div className="upcoming-skeleton" aria-label={t(language, 'loadingEvents')} aria-busy="true">
          <span /><span /><span />
        </div>
      )}
      {authenticated && !loading && !error && !visibleEvents.length && (
        <p className="upcoming-empty">{search || category !== 'all' ? t(language, 'noMatchingEvents') : t(language, 'noUpcomingEvents')}</p>
      )}
      {authenticated && !loading && !error && visibleEvents.length > 0 && (
        <div className="upcoming-list" aria-live="polite">
          {visibleEvents.map((event) => {
            const gregorianDate = String(event.gregorian_date || '').slice(0, 10);
            return (
              <article className={`upcoming-event category-${event.category}`} key={event.id}>
                <div className="upcoming-event-date">
                  <strong>{eventDateLabel(event, language)}</strong>
                  <span>{formatGregorianDate(gregorianDate, { month: 'short', day: 'numeric' }, locale)}</span>
                </div>
                <div className="upcoming-event-copy">
                  <h2>{event.title}</h2>
                  {event.description && <p>{event.description}</p>}
                  <div className="upcoming-event-meta">
                    <span>{t(language, event.category)}</span>
                    {event.event_time && <span><Clock3 size={13} /> {event.event_time.slice(0, 5)}</span>}
                    {event.reminder_offset_minutes != null && (
                      <span><Bell size={13} /> {t(language, reminderKey(event.reminder_offset_minutes))}</span>
                    )}
                    {gregorianDate === today && <span className="today-event-badge">{t(language, 'today')}</span>}
                  </div>
                </div>
                <div className="upcoming-event-actions">
                  <button type="button" onClick={() => onEdit(event)} aria-label={`${t(language, 'edit')} ${event.title}`}>
                    <Pencil size={14} /><span>{t(language, 'edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(event)}
                    disabled={deletingId !== null}
                    aria-label={`${t(language, deletingId === event.id ? 'deleting' : 'delete')} ${event.title}`}
                    aria-busy={deletingId === event.id}
                  >
                    {deletingId === event.id ? <span className="spinner event-action-spinner" /> : <Trash2 size={14} />}
                    <span>{t(language, deletingId === event.id ? 'deleting' : 'delete')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
