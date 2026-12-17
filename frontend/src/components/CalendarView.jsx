import { ChevronLeft, ChevronRight, CirclePlus, CalendarDays } from 'lucide-react';
import { ETHIOPIAN_MONTHS, gregorianMonthLabel, gregorianWeekday } from '../utils/calendar.js';
import { t } from '../utils/i18n.js';

function gregorianRange(days, locale) {
  if (!days.length) return '';
  const start = gregorianMonthLabel(days[0].gregorianDate, locale);
  const end = gregorianMonthLabel(days[days.length - 1].gregorianDate, locale);
  return start === end ? start : `${start} — ${end}`;
}

export default function CalendarView({
  monthData,
  year,
  events,
  selectedDay,
  today,
  loading,
  error,
  onSelectDay,
  onPrevious,
  onNext,
  onToday,
  onChangeMonth,
  onChangeYear,
  language,
}) {
  const month = monthData ? ETHIOPIAN_MONTHS[monthData.ethMonth - 1] : null;
  const weekdays = t(language, 'weekdays');
  const leadingDays = monthData?.days.length ? gregorianWeekday(monthData.days[0].gregorianDate) : 0;
  const eventsByDay = events.reduce((groupedEvents, event) => {
    const day = Number(event.eth_day);
    const dayEvents = groupedEvents.get(day) || [];
    dayEvents.push(event);
    groupedEvents.set(day, dayEvents);
    return groupedEvents;
  }, new Map());

  return (
    <section className="calendar-card">
      <div className="calendar-toolbar">
        <div className="calendar-heading">
          <div className="calendar-icon"><CalendarDays size={19} /></div>
          <div>
            <p className="eyebrow">{t(language, 'calendarTitle')}</p>
            <h2 className="month-title" lang={language === 'am' ? 'am' : 'en'}>
              {monthData ? (language === 'am' ? `${month?.am} ${monthData.ethYear} ዓ.ም` : `${month?.en} ${monthData.ethYear} E.C.`) : t(language, 'calendar')}
            </h2>
            <p className="gregorian-range">{monthData ? gregorianRange(monthData.days, language === 'am' ? 'am-ET' : 'en-US') : t(language, 'loadingDates')}</p>
          </div>
        </div>
        <div className="calendar-actions">
          <label className="year-select-wrap">
            <span className="sr-only">{t(language, 'chooseYear')}</span>
            <select
              aria-label={t(language, 'chooseYear')}
              value={year || monthData?.ethYear || ''}
              onChange={(event) => onChangeYear(Number(event.target.value))}
            >
              {Array.from({ length: 11 }, (_, index) => (year || monthData?.ethYear || 1) - 5 + index).filter((optionYear) => optionYear > 0).map((optionYear) => (
                <option key={optionYear} value={optionYear}>{optionYear} {language === 'am' ? 'ዓ.ም' : 'E.C.'}</option>
              ))}
            </select>
          </label>
          <label className="month-select-wrap">
            <span className="sr-only">{t(language, 'chooseMonth')}</span>
            <select
              aria-label={t(language, 'chooseMonth')}
              value={monthData?.ethMonth || 1}
              onChange={(event) => onChangeMonth(Number(event.target.value))}
            >
              {ETHIOPIAN_MONTHS.map((item, index) => (
                <option key={item.en} value={index + 1}>{language === 'am' ? item.am : item.en}</option>
              ))}
            </select>
          </label>
          <button type="button" className="today-button" onClick={onToday}>{t(language, 'today')}</button>
          <div className="month-arrows">
            <button type="button" aria-label={t(language, 'previousMonth')} onClick={onPrevious}><ChevronLeft size={18} /></button>
            <button type="button" aria-label={t(language, 'nextMonth')} onClick={onNext}><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      <div className="calendar-legend">
        <span><i className="legend-dot holiday-dot" /> {t(language, 'holidayLegend')}</span>
        <span><i className="legend-dot event-dot" /> {t(language, 'eventsLegend')}</span>
        <span className="legend-note">{t(language, 'calendarLegend')}</span>
      </div>

      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading && <div className="calendar-loading"><span className="spinner" /> {t(language, 'updatingCalendar')}</div>}

      <div className={`calendar-grid${loading ? ' is-loading' : ''}`} role="grid" aria-label={t(language, 'monthCalendar')}>
        {weekdays.map((day) => <div className="weekday-cell" role="columnheader" key={day}>{day}</div>)}
        {Array.from({ length: leadingDays }, (_, index) => (
          <div className="calendar-empty" aria-hidden="true" key={`empty-${index}`} />
        ))}
        {!monthData && loading && Array.from({ length: 35 }, (_, index) => (
          <div className="calendar-skeleton-cell" aria-hidden="true" key={`skeleton-${index}`}>
            <span />
            <span />
          </div>
        ))}
        {monthData?.days.map((day) => {
          const holiday = day.holidays?.[0];
          const dayEvents = eventsByDay.get(day.day) || [];
          const eventCount = dayEvents.length;
          const hasEvent = eventCount > 0;
          const eventTitles = dayEvents.map((event) => event.title).filter(Boolean);
          const isSelected = selectedDay?.day === day.day && selectedDay?.month === monthData.ethMonth &&
            selectedDay?.year === monthData.ethYear;
          const isToday = today?.year === monthData.ethYear && today?.month === monthData.ethMonth &&
            today?.day === day.day;
          return (
            <button
              type="button"
              className={`day-cell${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
              key={day.day}
              role="gridcell"
              aria-label={`${day.day}, ${language === 'am' ? month?.am : month?.en} ${monthData.ethYear}; ${t(language, 'gregorianLabel')} ${day.gregorianDate}${holiday ? `; ${language === 'am' ? holiday.nameAm : holiday.nameEn}` : ''}${hasEvent ? `; ${t(language, 'hasEvents')}: ${eventTitles.join(', ')}` : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectDay(day)}
            >
              <span className="day-geez" lang="am">{day.geezDay}</span>
              <span className="day-pair">
                <span className="eth-day-number">{day.day}</span>
                <span className="greg-day-number">{day.gregorianDay}</span>
              </span>
              <span className={`day-indicators${holiday ? ' has-holiday' : ''}${hasEvent ? ' has-event' : ''}`}>
                {holiday && <span className="holiday-chip" title={`${holiday.nameAm} · ${holiday.nameEn}`}>{language === 'am' ? holiday.nameAm : holiday.nameEn}</span>}
                {hasEvent && <span className="event-day-chip" title={eventTitles.join(', ')}>
                  <span className="event-title-chip">{eventTitles[0]}</span>
                  <span className="event-markers" aria-hidden="true">
                    {Array.from({ length: Math.min(eventCount, 3) }, (_, index) => <i key={index} />)}
                  </span>
                </span>}
              </span>
            </button>
          );
        })}
      </div>

      <button type="button" className="add-event-hint" onClick={() => {
        if (selectedDay) onSelectDay({ day: selectedDay.day, gregorianDate: selectedDay.gregorianDate });
        else if (monthData?.days[0]) onSelectDay(monthData.days[0]);
      }}>
        <span className="add-event-icon"><CirclePlus size={17} /></span>
        {t(language, 'selectDay')}
      </button>
    </section>
  );
}
