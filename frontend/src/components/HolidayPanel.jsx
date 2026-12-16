import { Sparkles } from 'lucide-react';
import CustomHolidayManager from './CustomHolidayManager.jsx';
import { ETHIOPIAN_MONTHS, formatGregorianDate, toGeezNumber } from '../utils/calendar.js';
import { t } from '../utils/i18n.js';

export default function HolidayPanel({
  year,
  holidays,
  bahire,
  loading,
  error,
  language,
  customHolidays,
  customLoading,
  customError,
  authenticated,
  onLogin,
  onSaveCustomHoliday,
  onDeleteCustomHoliday,
}) {

  return (
    <section className="side-card holiday-panel">
      <div className="side-card-heading">
        <div className="section-icon holiday-icon"><Sparkles size={17} /></div>
        <div><p className="eyebrow">{t(language, 'yearAtGlance')}</p><h3>{t(language, 'holidaysBahire')}</h3></div>
      </div>

      <div className="bahire-summary">
        <div className="bahire-heading">
          <span lang={language === 'am' ? 'am' : 'en'}>{t(language, 'bahireTitle')}</span>
          <span className="bahire-year">{year} ዓ.ም</span>
        </div>
        <div className="bahire-stats">
          <div><span>ወንበር · Wenber</span><strong>{bahire ? toGeezNumber(bahire.wenber) : '—'}</strong></div>
          <div><span>አበቅቴ · Abektie</span><strong>{bahire ? toGeezNumber(bahire.abektie) : '—'}</strong></div>
          <div><span>መጥቅ · Metqi</span><strong>{bahire ? toGeezNumber(bahire.metqi) : '—'}</strong></div>
        </div>
      </div>

      <div className="holiday-list-heading">
        <h4>{t(language, 'importantDates')}</h4>
        <span>{holidays.length} {t(language, 'dates')}</span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <div className="holiday-loading"><span className="spinner" /> {t(language, 'loadingHolidayDates')}</div> : (
        <div className="holiday-list">
          {holidays.map((holiday, index) => (
            <article className="holiday-row" key={`${holiday.nameEn}-${holiday.gregorianDate}-${index}`}>
              <div className={`holiday-date ${holiday.type === 'movable' ? 'movable' : ''}`}>
                <span lang="am">{toGeezNumber(holiday.ethDay)}</span>
                <span>{language === 'am'
                  ? ETHIOPIAN_MONTHS[holiday.ethMonth - 1]?.am.slice(0, 3)
                  : ETHIOPIAN_MONTHS[holiday.ethMonth - 1]?.en.slice(0, 3)}</span>
              </div>
              <div className="holiday-info">
                <strong lang={language === 'am' ? 'am' : 'en'}>{language === 'am' ? holiday.nameAm : holiday.nameEn}</strong>
                <span>{language === 'am' ? holiday.nameEn : holiday.nameAm}</span>
              </div>
              <time dateTime={holiday.gregorianDate}>{formatGregorianDate(
                holiday.gregorianDate,
                { month: 'short', day: 'numeric' },
                language === 'am' ? 'am-ET' : 'en-US',
              )}</time>
            </article>
          ))}
          {!holidays.length && <p className="empty-note">{t(language, 'noHolidays')}</p>}
        </div>
      )}
      <p className="bahire-footnote">{t(language, 'bahireFootnote')}</p>
      <CustomHolidayManager
        language={language}
        holidays={customHolidays}
        loading={customLoading}
        error={customError}
        authenticated={authenticated}
        onLogin={onLogin}
        onSave={onSaveCustomHoliday}
        onDelete={onDeleteCustomHoliday}
      />
    </section>
  );
}
