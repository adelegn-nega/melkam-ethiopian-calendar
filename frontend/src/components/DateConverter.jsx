import { ArrowDownUp, ArrowRight, CalendarCheck2 } from 'lucide-react';
import { ETHIOPIAN_MONTHS, getEthMonthLength } from '../utils/calendar.js';
import { t } from '../utils/i18n.js';

export default function DateConverter({
  mode,
  onChangeMode,
  gregorianDate,
  onChangeGregorianDate,
  ethiopianDate,
  onChangeEthiopianDate,
  result,
  loading,
  error,
  errorField,
  onConvert,
  onGoToDate,
  language,
}) {
  const setEthiopianPart = (key, value) => onChangeEthiopianDate({ ...ethiopianDate, [key]: value });
  const maximumEthiopianDay = getEthMonthLength(Number(ethiopianDate.year), Number(ethiopianDate.month)) || 30;

  return (
    <section className="side-card converter-card">
      <div className="side-card-heading">
        <div className="section-icon converter-icon"><ArrowDownUp size={17} /></div>
        <div><p className="eyebrow">{t(language, 'quickTool')}</p><h3>{t(language, 'dateConverter')}</h3></div>
      </div>
      <div className="converter-tabs" role="tablist" aria-label={t(language, 'conversionDirection')}>
        <button type="button" role="tab" aria-selected={mode === 'toEth'} className={mode === 'toEth' ? 'active' : ''} onClick={() => onChangeMode('toEth')}>
          {t(language, 'gregorianToEthiopian')}
        </button>
        <button type="button" role="tab" aria-selected={mode === 'toGreg'} className={mode === 'toGreg' ? 'active' : ''} onClick={() => onChangeMode('toGreg')}>
          {t(language, 'ethiopianToGregorian')}
        </button>
      </div>

      <div className="converter-form">
        {mode === 'toEth' ? (
          <label className="form-label">{t(language, 'gregorianDate')}
            <input type="date" required value={gregorianDate} onChange={(event) => onChangeGregorianDate(event.target.value)} aria-invalid={errorField === 'gregorianDate'} aria-describedby={errorField === 'gregorianDate' ? 'conversion-error' : undefined} />
          </label>
        ) : (
          <div className="eth-date-fields">
            <label className="form-label">{t(language, 'year')}
              <input type="number" min="1" value={ethiopianDate.year} onChange={(event) => setEthiopianPart('year', event.target.value)} aria-invalid={errorField === 'year'} aria-describedby={errorField === 'year' ? 'conversion-error' : undefined} />
            </label>
            <label className="form-label">{t(language, 'month')}
              <select value={ethiopianDate.month} onChange={(event) => setEthiopianPart('month', Number(event.target.value))} aria-invalid={errorField === 'month'} aria-describedby={errorField === 'month' ? 'conversion-error' : undefined}>
                {ETHIOPIAN_MONTHS.map((month, index) => <option value={index + 1} key={month.en}>{language === 'am' ? month.am : month.en}</option>)}
              </select>
            </label>
            <label className="form-label">{t(language, 'day')}
              <input type="number" min="1" max={maximumEthiopianDay} value={ethiopianDate.day} onChange={(event) => setEthiopianPart('day', event.target.value)} aria-invalid={errorField === 'day'} aria-describedby={errorField === 'day' ? 'conversion-error' : undefined} />
            </label>
          </div>
        )}
        <button type="button" className="convert-button" onClick={onConvert} disabled={loading}>
          {loading ? <span className="button-spinner" /> : <ArrowDownUp size={15} />}
          {loading ? t(language, 'converting') : t(language, 'convertDate')}
        </button>
      </div>

      {error && <p id="conversion-error" className="form-error" role="alert" aria-live="assertive">{error}</p>}
      {result && (
        <div className="conversion-result">
          <CalendarCheck2 size={17} />
          <div className="result-content">
            {mode === 'toEth' ? (
              <>
                <strong lang={language === 'am' ? 'am' : 'en'}>
                  {language === 'am'
                    ? `${result.ethiopian.monthNameAm} ${result.ethiopian.day} ${result.ethiopian.year} ዓ.ም`
                    : `${result.ethiopian.monthNameEn} ${result.ethiopian.day}, ${result.ethiopian.year} E.C.`}
                </strong>
                <span>{result.ethiopian.monthNameEn} {result.ethiopian.day}, {result.ethiopian.year} E.C.</span>
              </>
            ) : (
              <>
                <strong>{result.gregorian}</strong>
                <span>{t(language, 'gregorianCalendar')}</span>
              </>
            )}
          </div>
          <button type="button" className="result-open" onClick={() => onGoToDate(result)} aria-label={t(language, 'showConvertedDate')}>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
