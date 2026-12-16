import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, CalendarDays, CheckCircle2, ChevronDown, CircleAlert, Download, Globe2, Leaf, ListFilter, LogOut, Palette, Plus, RefreshCw, Sparkles, Wifi, WifiOff } from 'lucide-react';
import CalendarView from './components/CalendarView.jsx';
import AuthDialog from './components/AuthDialog.jsx';
import EventDrawer from './components/EventDrawer.jsx';
import { api } from './services/api.js';
import { formatGregorianDate } from './utils/calendar.js';
import { t } from './utils/i18n.js';

const UpcomingView = lazy(() => import('./components/UpcomingView.jsx'));
const DateConverter = lazy(() => import('./components/DateConverter.jsx'));
const HolidayPanel = lazy(() => import('./components/HolidayPanel.jsx'));

export default function App() {
  const [activeSection, setActiveSection] = useState('calendar');
  const [view, setView] = useState(null);
  const [monthData, setMonthData] = useState(null);
  const [events, setEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [bahire, setBahire] = useState(null);
  const [customHolidays, setCustomHolidays] = useState([]);
  const [today, setToday] = useState(null);
  const [todayGregorian, setTodayGregorian] = useState('');
  const [selectedDay, setSelectedDay] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingEditEvent, setPendingEditEvent] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState('');
  const [upcomingLoading, setUpcomingLoading] = useState(false);
  const [upcomingError, setUpcomingError] = useState('');
  const [holidaysLoading, setHolidaysLoading] = useState(false);
  const [holidaysError, setHolidaysError] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState('');
  const [language, setLanguage] = useState(() => localStorage.getItem('melkam-language') || 'en');
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('melkam-theme') || 'normal');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('melkam-auth-token') || '');
  const [authUser, setAuthUser] = useState(null);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [appInstalled, setAppInstalled] = useState(false);
  const [connection, setConnection] = useState(() => api.getSyncStatus());
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupError, setBackupError] = useState('');
  const [converterMode, setConverterMode] = useState('toEth');
  const [gregorianDate, setGregorianDate] = useState('');
  const [ethiopianDate, setEthiopianDate] = useState({ year: '', month: 1, day: 1 });
  const [conversion, setConversion] = useState(null);
  const [conversionLoading, setConversionLoading] = useState(false);
  const [conversionError, setConversionError] = useState('');

  const initialize = useCallback(async () => {
    setInitialLoading(true);
    setInitialError('');
    try {
      const response = await api.getToday();
      const eth = response.ethiopian;
      const day = {
        year: eth.year,
        month: eth.month,
        day: eth.day,
        gregorianDate: response.gregorian.date,
      };
      setToday(eth);
      setTodayGregorian(response.gregorian.date);
      setView({ year: eth.year, month: eth.month });
      setSelectedDay(day);
      setGregorianDate(response.gregorian.date);
      setEthiopianDate({ year: eth.year, month: eth.month, day: eth.day });
    } catch (error) {
      setInitialError(error.message);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => { initialize(); }, [initialize]);

  useEffect(() => api.subscribeStatus(setConnection), []);

  useEffect(() => {
    localStorage.setItem('melkam-language', language);
    document.documentElement.lang = language === 'am' ? 'am' : 'en';
  }, [language]);

  useEffect(() => {
    const theme = ['normal', 'bright', 'dark'].includes(themeMode) ? themeMode : 'normal';
    localStorage.setItem('melkam-theme', theme);
    document.documentElement.dataset.theme = theme;
  }, [themeMode]);

  useEffect(() => {
    setAppInstalled(window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true);
    const captureInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setAppInstalled(true);
      setToast({ key: 'installed', id: Date.now() });
    };
    window.addEventListener('beforeinstallprompt', captureInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    api.setAuthToken(authToken);
    if (authToken) localStorage.setItem('melkam-auth-token', authToken);
    else localStorage.removeItem('melkam-auth-token');
    setEvents([]);
    setUpcomingEvents([]);
    setCustomHolidays([]);
    setMonthData(null);
    setHolidays([]);
    if (!authToken) {
      setAuthUser(null);
      return;
    }
    let active = true;
    api.getMe().then((data) => {
      if (active) setAuthUser(data.user);
    }).catch(() => {
      if (active) {
        setAuthUser(null);
        setAuthToken('');
      }
    });
    return () => { active = false; };
  }, [authToken]);

  useEffect(() => {
    let active = true;
    if (!authToken || activeSection !== 'holidays') {
      if (!authToken) {
        setCustomHolidays([]);
        setCustomLoading(false);
        setCustomError('');
      }
      return () => { active = false; };
    }
    setCustomLoading(true);
    setCustomError('');
    api.getCustomHolidays().then((data) => {
      if (active) setCustomHolidays(data.custom_holidays);
    }).catch((error) => {
      if (active) setCustomError(error.message);
    }).finally(() => {
      if (active) setCustomLoading(false);
    });
    return () => { active = false; };
  }, [authToken, activeSection]);

  useEffect(() => {
    let active = true;
    if (!authToken || !todayGregorian) {
      setUpcomingEvents([]);
      setUpcomingLoading(false);
      setUpcomingError('');
      return () => { active = false; };
    }
    setUpcomingLoading(true);
    setUpcomingError('');
    api.getUpcomingEvents(todayGregorian).then((data) => {
      if (active) setUpcomingEvents(data.events);
    }).catch((error) => {
      if (active) setUpcomingError(error.message);
    }).finally(() => {
      if (active) setUpcomingLoading(false);
    });
    return () => { active = false; };
  }, [authToken, todayGregorian]);

  useEffect(() => {
    if (!view || activeSection !== 'holidays') return undefined;
    let active = true;
    setHolidaysLoading(true);
    setHolidaysError('');
    setBahire(null);
    Promise.all([api.getHolidays(view.year), api.getBahireHasab(view.year)]).then(([holidayData, bahireData]) => {
      if (active) {
        setHolidays(holidayData.holidays);
        setBahire(bahireData.bahire);
      }
    }).catch((error) => {
      if (active) setHolidaysError(error.message);
    }).finally(() => {
      if (active) setHolidaysLoading(false);
    });
    return () => { active = false; };
  }, [view?.year, authToken, activeSection]);

  useEffect(() => {
    if (!view) return undefined;
    let active = true;
    setCalendarLoading(true);
    setCalendarError('');

    api.getMonth(view.year, view.month).then((data) => {
      if (active) setMonthData(data);
    }).catch((error) => {
      if (active) setCalendarError(error.message);
    }).finally(() => {
      if (active) setCalendarLoading(false);
    });

    if (!authToken) {
      setEvents([]);
      setEventsLoading(false);
      setEventsError('');
      return () => { active = false; };
    }
    setEventsLoading(true);
    setEventsError('');

    api.getEvents(view.year, view.month).then((data) => {
      if (active) setEvents(data.events);
    }).catch((error) => {
      if (active) setEventsError(error.message);
    }).finally(() => {
      if (active) setEventsLoading(false);
    });
    return () => { active = false; };
  }, [view, authToken]);

  const openDay = (dayData) => {
    if (!monthData || !dayData) return;
    const day = {
      year: monthData.ethYear,
      month: monthData.ethMonth,
      day: dayData.day,
      gregorianDate: dayData.gregorianDate,
    };
    setPendingEditEvent(null);
    setSelectedDay(day);
    setDrawerOpen(true);
  };

  const navigateSection = (section) => {
    setActiveSection(section);
    if (section !== 'calendar') {
      setDrawerOpen(false);
      setPendingEditEvent(null);
    }
  };

  const addEvent = () => {
    if (selectedDay) {
      setDrawerOpen(true);
      return;
    }
    if (monthData?.days[0]) openDay(monthData.days[0]);
  };

  const editUpcomingEvent = (event) => {
    const date = String(event.gregorian_date || '').slice(0, 10);
    setActiveSection('calendar');
    setView({ year: Number(event.eth_year), month: Number(event.eth_month) });
    setSelectedDay({
      year: Number(event.eth_year),
      month: Number(event.eth_month),
      day: Number(event.eth_day),
      gregorianDate: date,
    });
    setPendingEditEvent(event);
    setDrawerOpen(true);
  };

  const closeEventDrawer = () => {
    setDrawerOpen(false);
    setPendingEditEvent(null);
  };

  const navigateMonth = (step) => {
    if (!view) return;
    let year = view.year;
    let month = view.month + step;
    if (month < 1) { year -= 1; month = 13; }
    if (month > 13) { year += 1; month = 1; }
    if (year < 1) return;
    setView({ year, month });
    setSelectedDay(null);
  };

  const changeMonth = (month) => {
    if (!view) return;
    setView({ ...view, month });
    setSelectedDay(null);
  };

  const changeYear = (year) => {
    if (!view || year < 1) return;
    setView({ ...view, year });
    setSelectedDay(null);
  };

  const goToToday = async () => {
    try {
      const response = await api.getToday();
      const eth = response.ethiopian;
      setToday(eth);
      setTodayGregorian(response.gregorian.date);
      setView({ year: eth.year, month: eth.month });
      setSelectedDay({ year: eth.year, month: eth.month, day: eth.day, gregorianDate: response.gregorian.date });
      closeEventDrawer();
    } catch (error) {
      setCalendarError(error.message);
    }
  };

  const convertDate = async () => {
    setConversionLoading(true);
    setConversionError('');
    setConversion(null);
    try {
      const result = converterMode === 'toEth'
        ? await api.convertToEthiopian(gregorianDate)
        : await api.convertToGregorian(ethiopianDate);
      setConversion(result);
      if (converterMode === 'toEth') {
        setEthiopianDate({
          year: result.ethiopian.year,
          month: result.ethiopian.month,
          day: result.ethiopian.day,
        });
      } else {
        setGregorianDate(result.gregorian);
      }
    } catch (error) {
      setConversionError(error.message);
    } finally {
      setConversionLoading(false);
    }
  };

  const showConvertedDate = async (result) => {
    try {
      let eth;
      let date;
      if (converterMode === 'toEth') {
        eth = result.ethiopian;
        date = result.gregorian;
      } else {
        const [year, month, day] = result.gregorian.split('-').map(Number);
        const converted = await api.convertToEthiopian(result.gregorian);
        eth = converted.ethiopian;
        date = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
      setView({ year: eth.year, month: eth.month });
      setSelectedDay({ year: eth.year, month: eth.month, day: eth.day, gregorianDate: date });
      closeEventDrawer();
    } catch (error) {
      setConversionError(error.message);
    }
  };

  const saveEvent = async (id, payload) => {
    if (id) await api.updateEvent(id, payload);
    else await api.createEvent(payload);
    const [refreshed, upcoming] = await Promise.all([
      api.getEvents(view.year, view.month),
      todayGregorian ? api.getUpcomingEvents(todayGregorian) : Promise.resolve({ events: [] }),
    ]);
    setEvents(refreshed.events);
    setUpcomingEvents(upcoming.events);
    setPendingEditEvent(null);
    setToast({ key: id ? 'eventUpdated' : 'eventCreated', id: Date.now() });
  };

  const deleteEvent = async (id) => {
    await api.deleteEvent(id);
    const [refreshed, upcoming] = await Promise.all([
      api.getEvents(view.year, view.month),
      todayGregorian ? api.getUpcomingEvents(todayGregorian) : Promise.resolve({ events: [] }),
    ]);
    setEvents(refreshed.events);
    setUpcomingEvents(upcoming.events);
    if (pendingEditEvent?.id === id) setPendingEditEvent(null);
    setToast({ key: 'eventDeleted', id: Date.now() });
  };

  const authenticate = async (mode, fullName, email, password) => {
    const data = mode === 'signup'
      ? await api.register(fullName, email, password)
      : await api.login(email, password);
    api.setAuthToken(data.token);
    setAuthToken(data.token);
    setAuthUser(data.user);
    setToast({ key: mode === 'signup' ? 'registrationSuccess' : 'loginSuccess', id: Date.now() });
  };

  const logout = () => {
    api.setAuthToken('');
    setAuthToken('');
    setAuthUser(null);
    setEvents([]);
    setUpcomingEvents([]);
    setCustomHolidays([]);
    setMonthData(null);
    setHolidays([]);
    closeEventDrawer();
    setToast({ key: 'logoutSuccess', id: Date.now() });
  };

  const saveCustomHoliday = async (id, payload) => {
    if (id) await api.updateCustomHoliday(id, payload);
    else await api.createCustomHoliday(payload);
    const [customData, holidayData, monthDataResponse] = await Promise.all([
      api.getCustomHolidays(),
      api.getHolidays(view.year),
      api.getMonth(view.year, view.month),
    ]);
    setCustomHolidays(customData.custom_holidays);
    setHolidays(holidayData.holidays);
    setMonthData(monthDataResponse);
    setToast({ key: 'customHolidaySaved', id: Date.now() });
  };

  const deleteCustomHoliday = async (id) => {
    await api.deleteCustomHoliday(id);
    const [customData, holidayData, monthDataResponse] = await Promise.all([
      api.getCustomHolidays(),
      api.getHolidays(view.year),
      api.getMonth(view.year, view.month),
    ]);
    setCustomHolidays(customData.custom_holidays);
    setHolidays(holidayData.holidays);
    setMonthData(monthDataResponse);
    setToast({ key: 'customHolidayDeleted', id: Date.now() });
  };

  const exportBackup = async () => {
    if (!authToken) {
      setAuthDialogOpen(true);
      return;
    }
    setBackupLoading(true);
    setBackupError('');
    try {
      const [eventData, holidayData] = await Promise.all([
        api.getEvents(),
        api.getCustomHolidays(),
      ]);
      const backup = {
        format: 'melkam-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        events: eventData.events,
        customHolidays: holidayData.custom_holidays,
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `melkam-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setToast({ key: 'backupExported', id: Date.now() });
    } catch (error) {
      setBackupError(error.message);
    } finally {
      setBackupLoading(false);
    }
  };

  const installApp = async () => {
    if (!installPrompt) {
      setToast({ key: appInstalled ? 'installed' : 'installHelp', id: Date.now() });
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === 'accepted') setAppInstalled(true);
  };

  const todayEvents = upcomingEvents.filter((event) => String(event.gregorian_date).slice(0, 10) === todayGregorian);
  const futureEvents = upcomingEvents.filter((event) => String(event.gregorian_date).slice(0, 10) > todayGregorian);
  const agendaPreview = [...todayEvents, ...futureEvents].slice(0, 2);
  const syncState = !connection.online
    ? 'offline'
    : connection.syncing
      ? 'syncing'
      : connection.error
        ? 'error'
        : 'synced';
  const drawerEvents = selectedDay
    ? events.filter((event) => Number(event.eth_year) === selectedDay.year &&
      Number(event.eth_month) === selectedDay.month && Number(event.eth_day) === selectedDay.day)
    : [];
  if (pendingEditEvent && !drawerEvents.some((event) => event.id === pendingEditEvent.id)) {
    drawerEvents.push(pendingEditEvent);
  }

  if (initialLoading) {
    return <main className="startup-state"><span className="brand-mark"><Leaf size={22} /></span><span className="spinner" /> {t(language, 'opening')}</main>;
  }
  if (initialError) {
    return (
      <main className="startup-state startup-error">
        <span className="brand-mark"><Leaf size={22} /></span>
        <h1>{t(language, 'startupError')}</h1>
        <p>{initialError}</p>
        <button type="button" className="convert-button" onClick={initialize}><RefreshCw size={15} /> {t(language, 'tryAgain')}</button>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label={t(language, 'melkamHome')}>
          <span className="brand-mark"><Leaf size={21} strokeWidth={2.2} /></span>
          <span className="brand-name">melkam<span>.</span><small>ETHIOPIAN CALENDAR</small></span>
        </a>
        <div className="topbar-right">
          <div className={`connection-pill connection-${syncState}`} role="status" aria-live="polite" title={t(language, `connection${syncState[0].toUpperCase()}${syncState.slice(1)}`)}>
            {syncState === 'offline' ? <WifiOff size={14} /> : null}
            {syncState === 'syncing' ? <RefreshCw className="sync-spinner" size={14} /> : null}
            {syncState === 'error' ? <CircleAlert size={14} /> : null}
            {syncState === 'synced' ? <Wifi size={14} /> : null}
            <span>{t(language, `connection${syncState[0].toUpperCase()}${syncState.slice(1)}`)}</span>
          </div>
          <button type="button" className="language-chip" aria-label={t(language, 'languageToggle')} onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}>
            <Globe2 size={15} /> {language === 'en' ? 'EN' : 'አ'} <ChevronDown size={13} />
          </button>
          <button type="button" className="install-button" aria-label={t(language, 'installApp')} onClick={installApp}>
            <Download size={15} /> <span>{t(language, 'installApp')}</span>
          </button>
          <label className="theme-select-wrap">
            <Palette size={15} />
            <span className="sr-only">{t(language, 'themeSelect')}</span>
            <select aria-label={t(language, 'themeSelect')} value={themeMode} onChange={(event) => setThemeMode(event.target.value)}>
              <option value="normal">{t(language, 'normalTheme')}</option>
              <option value="bright">{t(language, 'brightTheme')}</option>
              <option value="dark">{t(language, 'darkTheme')}</option>
            </select>
          </label>
          {authUser ? (
            <button type="button" className="account-button" title={t(language, 'signOut')} aria-label={t(language, 'signOut')} onClick={logout}>
              <span className="avatar">{authUser.full_name.charAt(0)}</span>
              <span className="account-name">{authUser.full_name}</span>
              <span className="account-action-label">{t(language, 'signOut')}</span>
              <LogOut size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="avatar" aria-label={t(language, 'signIn')} onClick={() => setAuthDialogOpen(true)}>አ</button>
          )}
        </div>
      </header>

      <main className="page-content">
        <nav className="view-toolbar" aria-label={t(language, 'mainNavigation')}>
          <button type="button" className={activeSection === 'calendar' ? 'is-active' : ''} aria-current={activeSection === 'calendar' ? 'page' : undefined} onClick={() => navigateSection('calendar')}>
            <CalendarDays size={16} /> {t(language, 'calendar')}
          </button>
          <button type="button" className={activeSection === 'upcoming' ? 'is-active' : ''} aria-current={activeSection === 'upcoming' ? 'page' : undefined} onClick={() => navigateSection('upcoming')}>
            <ListFilter size={16} /> {t(language, 'upcomingSearch')}
          </button>
          <button type="button" className={activeSection === 'converter' ? 'is-active' : ''} aria-current={activeSection === 'converter' ? 'page' : undefined} onClick={() => navigateSection('converter')}>
            <ArrowLeftRight size={16} /> {t(language, 'dateConverter')}
          </button>
          <button type="button" className={activeSection === 'holidays' ? 'is-active' : ''} aria-current={activeSection === 'holidays' ? 'page' : undefined} onClick={() => navigateSection('holidays')}>
            <Sparkles size={16} /> {t(language, 'holidaysBahire')}
          </button>
        </nav>

        {activeSection === 'calendar' && (
          <>
            <p className="calendar-tagline">
              {t(language, 'welcome')}<span lang={language === 'am' ? 'am' : 'en'}>{t(language, 'welcomeHighlight')}</span>
            </p>
            <section className="date-summary" aria-label={t(language, 'todayBoth')}>
              <div className="summary-icon"><CalendarDays size={19} /></div>
              <div className="summary-date">
                <span className="eyebrow">{t(language, 'todayBoth')}</span>
                <strong lang={language === 'am' ? 'am' : 'en'}>
                  {language === 'am'
                    ? `${today.monthNameAm} ${today.day} ${today.year} ዓ.ም`
                    : `${today.monthNameEn} ${today.day}, ${today.year} E.C.`}
                </strong>
                <span>{formatGregorianDate(
                  todayGregorian,
                  { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
                  language === 'am' ? 'am-ET' : 'en-US',
                )}</span>
              </div>
              <div className="summary-divider" />
              <div className="summary-detail"><span>{t(language, 'ethiopianYear')}</span><strong>{today.year} <small>ዓ.ም</small></strong></div>
              <div className="summary-detail summary-month"><span>{t(language, 'month')}</span><strong lang={language === 'am' ? 'am' : 'en'}>{language === 'am' ? today.monthNameAm : today.monthNameEn}</strong></div>
              <div className="summary-agenda">
                <div className="summary-event-counts">
                  <span><strong>{todayEvents.length}</strong> {t(language, todayEvents.length === 1 ? 'eventCount' : 'eventsCount')} {t(language, 'todayLabel')}</span>
                  <span><strong>{futureEvents.length}</strong> {t(language, 'upcomingLabel')}</span>
                </div>
                {!authToken ? (
                  <button type="button" className="summary-sign-in" onClick={() => setAuthDialogOpen(true)}>{t(language, 'signInToViewUpcoming')}</button>
                ) : upcomingLoading ? (
                  <span className="summary-loading"><span className="spinner" /> {t(language, 'loadingEvents')}</span>
                ) : agendaPreview.length ? (
                  <ul className="summary-event-preview">
                    {agendaPreview.map((event) => (
                      <li key={event.id}>
                        <span>{String(event.gregorian_date).slice(0, 10) === todayGregorian
                          ? t(language, 'today')
                          : formatGregorianDate(String(event.gregorian_date).slice(0, 10), { month: 'short', day: 'numeric' }, language === 'am' ? 'am-ET' : 'en-US')}</span>
                        <strong>{event.title}</strong>
                        {event.event_time && <time>{event.event_time.slice(0, 5)}</time>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="summary-empty">{t(language, 'noUpcomingEvents')}</p>
                )}
                <button type="button" className="summary-add-button" onClick={addEvent}>
                  <Plus size={14} /> {t(language, 'addEvent')}
                </button>
              </div>
            </section>
            <div className="calendar-section" id="calendar">
              <CalendarView
                monthData={monthData}
                year={view.year}
                events={events}
                selectedDay={selectedDay}
                today={today}
                loading={calendarLoading}
                error={calendarError}
                onSelectDay={openDay}
                onPrevious={() => navigateMonth(-1)}
                onNext={() => navigateMonth(1)}
                onToday={goToToday}
                onChangeMonth={changeMonth}
                onChangeYear={changeYear}
                language={language}
              />
              {eventsError && <p className="small-warning" role="alert">{t(language, 'eventFetchWarning')} {eventsError}</p>}
            </div>
          </>
        )}

        {activeSection === 'upcoming' && (
          <Suspense fallback={<div className="section-loading"><span className="spinner" /> {t(language, 'loadingView')}</div>}>
            <UpcomingView
              events={upcomingEvents}
              loading={upcomingLoading}
              error={upcomingError}
              today={todayGregorian}
              language={language}
              authenticated={Boolean(authToken)}
              onLogin={() => setAuthDialogOpen(true)}
              onEdit={editUpcomingEvent}
              onDelete={deleteEvent}
              onExport={exportBackup}
              exportLoading={backupLoading}
              exportError={backupError}
            />
          </Suspense>
        )}

        {activeSection === 'converter' && (
          <Suspense fallback={<div className="section-loading"><span className="spinner" /> {t(language, 'loadingView')}</div>}>
            <div className="secondary-tool-view">
              <DateConverter
                mode={converterMode}
                onChangeMode={(mode) => { setConverterMode(mode); setConversion(null); setConversionError(''); }}
                gregorianDate={gregorianDate}
                onChangeGregorianDate={(value) => { setGregorianDate(value); setConversion(null); setConversionError(''); }}
                ethiopianDate={ethiopianDate}
                onChangeEthiopianDate={(value) => { setEthiopianDate(value); setConversion(null); setConversionError(''); }}
                result={conversion}
                loading={conversionLoading}
                error={conversionError}
                onConvert={convertDate}
                onGoToDate={showConvertedDate}
                language={language}
              />
            </div>
          </Suspense>
        )}

        {activeSection === 'holidays' && (
          <Suspense fallback={<div className="section-loading"><span className="spinner" /> {t(language, 'loadingView')}</div>}>
            <div className="secondary-tool-view">
              <HolidayPanel
                year={view.year}
                holidays={holidays}
                bahire={bahire}
                loading={holidaysLoading}
                error={holidaysError}
                language={language}
                customHolidays={customHolidays}
                customLoading={customLoading}
                customError={customError}
                authenticated={Boolean(authToken)}
                onLogin={() => setAuthDialogOpen(true)}
                onSaveCustomHoliday={saveCustomHoliday}
                onDeleteCustomHoliday={deleteCustomHoliday}
              />
            </div>
          </Suspense>
        )}

        <footer className="page-footer">
          <span><Leaf size={14} /> {t(language, 'footer')}</span>
          <span>{t(language, 'gregorianAndEthiopian')} <i /> {view.year} ዓ.ም</span>
        </footer>
      </main>
      <EventDrawer
        open={drawerOpen}
        date={selectedDay}
        events={drawerEvents}
        loading={eventsLoading}
        error={eventsError}
        onClose={closeEventDrawer}
        onSave={saveEvent}
        onDelete={deleteEvent}
        authenticated={Boolean(authToken)}
        onLogin={() => setAuthDialogOpen(true)}
        language={language}
        initialEditingEvent={pendingEditEvent}
      />
      {toast && <div className="toast-notice" key={toast.id} role="status" aria-live="polite">
        <CheckCircle2 size={17} /> {t(language, toast.key)}
      </div>}
      <AuthDialog open={authDialogOpen} onClose={() => setAuthDialogOpen(false)} onAuthenticate={authenticate} language={language} />
    </div>
  );
}
