
import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Check, Clock, List, MapPin, Phone, ShieldCheck, X } from '@phosphor-icons/react'
import { format, startOfToday } from 'date-fns'
import { siteConfig, initialServices } from './lib/config'
import { isBackendConfigured, supabase } from './lib/supabase'

type Service = { id: string; name: string; description: string; duration_minutes: number; price: number | null }
type Slot = { starts_at: string; ends_at: string }

const money = (v: number | null) =>
  v == null ? 'Стоимость уточняется' : `${new Intl.NumberFormat('ru-RU').format(v)} ₽`

const base = import.meta.env.BASE_URL

function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="header">
      <a className="brand" href={base}>
        <span className="brand-mark">M</span>
        <span><b>{siteConfig.brand}</b><small>{siteConfig.descriptor}</small></span>
      </a>

      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Открыть меню">
        {open ? <X size={22} /> : <List size={22} />}
      </button>

      <nav className={open ? 'nav nav-open' : 'nav'} onClick={() => setOpen(false)}>
        <a href={`${base}#services`}>Услуги</a>
        <a href={`${base}#approach`}>Подход</a>
        <a href={`${base}#works`}>Работы</a>
        <a href={`${base}#contacts`}>Контакты</a>
      </nav>

      <a className="button button-small" href={`${base}#booking`}>
        Записаться <ArrowUpRight size={16} />
      </a>
    </header>
  )
}

function MetalButton({ children, href = '#booking' }: { children: ReactNode; href?: string }) {
  return (
    <a className="metal-button" href={href}>
      <span>{children}</span><ArrowUpRight size={18} />
    </a>
  )
}

function Home() {
  const [services, setServices] = useState<Service[]>(initialServices)

  useEffect(() => {
    if (!supabase) return
    supabase.from('services').select('id,name,description,duration_minutes,price')
      .eq('active', true).order('sort_order')
      .then(({ data }) => {
        if (data?.length) setServices(data as Service[])
      })
  }, [])

  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> КРАСОТА И ЗДОРОВЬЕ ВАШИХ ВОЛОС</div>
            <h1>ТВОИ ВОЛОСЫ,<br /><em>ТВОЯ</em><br />КРАСОТА.</h1>
            <p className="hero-lead">Окрашивание, стрижки, ламинирование и бережный уход. Подчеркнём красоту и индивидуальность ваших волос.</p>
            <div className="hero-actions">
              <MetalButton>Выбрать услугу</MetalButton>
              <a className="text-link" href="#approach">Наш подход <ArrowDown size={16} /></a>
            </div>
            <div className="hero-foot"><span>MARILOVE STUDIO</span><span>COLOR · CUT · CARE</span></div>
          </div>
          <div className="hero-visual">
            <img src={siteConfig.heroImage} alt="Пример окрашивания длинных волос в студии MariLove" />
            <div className="hero-image-shade" />
            <div className="vertical-note">BEAUTY BEGINS WITH CARE</div>
            <div className="hero-index"><b>FORM</b><span>MARILOVE</span></div>
          </div>
          <div className="hero-bottom-line"><span>СТУДИЯ КРАСОТЫ ВОЛОС</span><span>{siteConfig.city.toUpperCase()}</span></div>
        </section>

        <section className="intro dark-section" id="approach">
          <div className="section-kicker">01 — О СТУДИИ</div>
          <div className="intro-grid">
            <h2>ЗАБОТА<br /><span>О ВОЛОСАХ.</span><br />С ЛЮБОВЬЮ.</h2>
            <div className="intro-text">
              <p>В MariLove мы верим, что красивые волосы начинаются с бережного отношения. Подбираем процедуры с учётом ваших пожеланий и особенностей волос.</p>
              <a className="under-link" href="#services">Посмотреть услуги <ArrowUpRight size={16} /></a>
            </div>
          </div>
          <div className="principles">
            <div><span>01</span><b>ИНДИВИДУАЛЬНЫЙ ПОДХОД</b><p>Учитываем ваши пожелания и особенности волос.</p></div>
            <div><span>02</span><b>БЕРЕЖНЫЕ ПРОЦЕДУРЫ</b><p>Подбираем уход и технику под вашу задачу.</p></div>
            <div><span>03</span><b>АТМОСФЕРА УЮТА</b><p>Красота, спокойствие и внимание к каждой детали.</p></div>
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="section-kicker">02 — УСЛУГИ И ПРОЦЕДУРЫ</div>
          <div className="section-heading">
            <h2>ВСЁ ДЛЯ<br /><span>ВАШИХ ВОЛОС</span></h2>
            <p>Выберите процедуру и оставьте заявку на удобное время. Стоимость каждой услуги — 500 ₽.</p>
          </div>
          <div className="service-list">
            {services.map((s, i) => (
              <a className="service-row" href={`${base}?service=${s.id}#booking`} key={s.id}>
                <span className="service-no">0{i + 1}</span>
                <span className="service-name"><b>{s.name}</b><small>{s.description}</small></span>
                <span className="service-meta">
                  <span><Clock size={15} />{s.duration_minutes ? `${s.duration_minutes / 60} ч` : 'По согласованию'}</span>
                  <b>{money(s.price)}</b>
                </span>
                <ArrowUpRight className="service-arrow" size={22} />
              </a>
            ))}
          </div>
          {!isBackendConfigured && <p className="setup-note">Демонстрационное наполнение: названия и длительность — стартовые примеры. Укажите реальные услуги и параметры в кабинете после подключения базы.</p>}
        </section>

        <section className="work-section dark-section" id="works">
          <div className="section-kicker">03 — ПРИМЕРЫ НАШИХ РАБОТ</div>
          <div className="work-title">
            <h2>ЦВЕТ,<br /><span>БЛЕСК И ФОРМА.</span></h2>
            <p>Несколько примеров работ MariLove. Каждая история волос — особенная.</p>
          </div>
          <div className="work-gallery">
            <figure>
              <img src={`${base}works/hair-coloring.webp`} alt="Пример окрашивания волос" />
              <figcaption>Окрашивание и цветовые акценты</figcaption>
            </figure>
            <figure>
              <img src={`${base}works/hair-treatment.webp`} alt="Пример ухода за волосами" />
              <figcaption>Гладкость и уход за волосами</figcaption>
            </figure>
            <figure>
              <img src={`${base}works/haircut.webp`} alt="Пример стрижки и укладки" />
              <figcaption>Стрижка и объёмная укладка</figcaption>
            </figure>
          </div>
        </section>

        <section className="booking-section" id="booking"><Booking services={services} /></section>

        <section className="contact-section dark-section" id="contacts">
          <div className="section-kicker">04 — КОНТАКТЫ</div>
          <div className="contact-grid">
            <h2>ВАША КРАСОТА<br /><span>НАЧИНАЕТСЯ</span><br />С ЗАБОТЫ.</h2>
            <div className="contact-details">
              <p><MapPin size={18} />{siteConfig.address}, {siteConfig.city}</p>
              <a href={`tel:${siteConfig.phoneHref}`}><Phone size={18} />{siteConfig.phone}</a>
              <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
              <p className="small-muted">Точные контакты и график работы задаются в конфигурации сайта.</p>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <a className="brand" href={base}>
          <span className="brand-mark">M</span>
          <span><b>{siteConfig.brand}</b><small>{siteConfig.descriptor}</small></span>
        </a>
        <span>© {new Date().getFullYear()} {siteConfig.brand}. BEAUTY IN EVERY DETAIL.</span>
        <a href={`${base}owner`}>КАБИНЕТ ВЛАДЕЛЬЦА <ArrowUpRight size={14} /></a>
      </footer>
    </>
  )
}

function Booking({ services }: { services: Service[] }) {
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState(format(startOfToday(), 'yyyy-MM-dd'))
  const [slots, setSlots] = useState<Slot[]>([])
  const [slot, setSlot] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [car, setCar] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [confirmed, setConfirmed] = useState<{ code: string; start: string } | null>(null)

  useEffect(() => {
    const queryService = new URLSearchParams(window.location.search).get('service')
    if (queryService && services.some(s => s.id === queryService)) setServiceId(queryService)
  }, [services])

  useEffect(() => {
    setSlot('')
    setSlots([])
    setMessage('')
    if (!serviceId || !date || !supabase) return
    supabase.rpc('get_available_slots', { p_service_id: serviceId, p_date: date })
      .then(({ data, error }) => {
        if (error) setMessage('Не удалось загрузить интервалы. Попробуйте позже.')
        else setSlots((data || []) as Slot[])
      })
  }, [serviceId, date])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMessage('')
    if (!serviceId || !name.trim() || !phone.trim() || !slot) {
      setMessage('Заполните обязательные поля и выберите время.')
      return
    }
    if (!supabase) {
      setMessage('Запись пока работает в демонстрационном режиме. Подключите Supabase по инструкции, чтобы принимать реальные бронирования.')
      return
    }
    setLoading(true)
    const key = crypto.randomUUID()
    const { data, error } = await supabase.rpc('create_booking', {
      p_service_id: serviceId,
      p_starts_at: slot,
      p_customer_name: name.trim(),
      p_phone: phone.trim(),
      p_vehicle: car.trim() || null,
      p_idempotency_key: key
    })
    setLoading(false)
    if (error) {
      setMessage(error.message.includes('slot_unavailable') ? 'Это время уже заняли. Выберите другой интервал.' : 'Не удалось создать запись. Проверьте данные и попробуйте ещё раз.')
      return
    }
    if (!data?.[0]) {
      setMessage('Сервер не вернул подтверждение записи. Обновите страницу и проверьте статус.')
      return
    }
    setConfirmed({ code: data[0].booking_code, start: data[0].starts_at })
  }

  return (
    <div className="booking-wrap">
      <div className="section-kicker">05 — ОНЛАЙН-ЗАПИСЬ</div>
      <div className="booking-grid">
        <div>
          <h2>ЗАПИШИТЕСЬ<br /><span>В MARILOVE.</span></h2>
          <p>Выберите услугу, дату и удобное время. Мы будем рады позаботиться о ваших волосах.</p>
          <div className="booking-assurance"><ShieldCheck size={20} /><span>Данные используются только для обработки записи.</span></div>
        </div>
        <div className="booking-panel">
          {confirmed ? (
            <div className="success-state">
              <div className="success-icon"><Check size={26} /></div>
              <div className="eyebrow">ЗАПИСЬ СОЗДАНА</div>
              <h3>ДО ВСТРЕЧИ.</h3>
              <p>Номер записи: <b>{confirmed.code}</b></p>
              <p>{new Date(confirmed.start).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}</p>
              <button className="button" onClick={() => { setConfirmed(null); setName(''); setPhone(''); setCar('') }}>Новая запись</button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label>01 / УСЛУГА
                <select required value={serviceId} onChange={e => setServiceId(e.target.value)}>
                  <option value="">Выберите услугу</option>
                  {services.map(s => <option value={s.id} key={s.id}>{s.name} — {money(s.price)}</option>)}
                </select>
              </label>
              <div className="form-two">
                <label>02 / ДАТА
                  <input type="date" min={format(startOfToday(), 'yyyy-MM-dd')} value={date} onChange={e => setDate(e.target.value)} required />
                </label>
                <label>03 / ВРЕМЯ
                  <select required value={slot} onChange={e => setSlot(e.target.value)} disabled={!serviceId || !isBackendConfigured}>
                    <option value="">{!isBackendConfigured ? 'Подключите базу' : 'Выберите время'}</option>
                    {slots.map(s => <option key={s.starts_at} value={s.starts_at}>{new Date(s.starts_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</option>)}
                  </select>
                </label>
              </div>
              {isBackendConfigured && serviceId && slots.length === 0 && <p className="inline-hint">Нет свободных интервалов на выбранную дату или график ещё не настроен.</p>}
              <label>04 / ИМЯ
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Как к вам обращаться" required />
              </label>
              <div className="form-two">
                <label>05 / ТЕЛЕФОН
                  <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+7 (___) ___-__-__" required />
                </label>
                <label>06 / ПОЖЕЛАНИЯ
                  <input value={car} onChange={e => setCar(e.target.value)} placeholder="Комментарий к записи" />
                </label>
              </div>
              {message && <p className="form-message" role="alert">{message}</p>}
              <button className="metal-button submit-button" type="submit" disabled={loading}>
                {loading ? 'ОТПРАВЛЯЕМ…' : 'ПОДТВЕРДИТЬ ЗАПИСЬ'} <ArrowUpRight size={18} />
              </button>
              <p className="form-legal">Нажимая кнопку, вы соглашаетесь на обработку данных для организации визита.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

function Owner() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [session, setSession] = useState<any>(null)
  const [bookings, setBookings] = useState<any[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => listener.subscription.unsubscribe()
  }, [])

  async function load() {
    if (!supabase) return
    setBusy(true)
    const [b, s] = await Promise.all([
      supabase.from('bookings').select('id,booking_code,customer_name,phone,vehicle,starts_at,status,services(name)').order('starts_at', { ascending: true }).limit(100),
      supabase.from('services').select('id,name,description,duration_minutes,price,active').order('sort_order')
    ])
    if (b.error || s.error) setError('Не удалось загрузить данные. Проверьте права владельца и политики доступа.')
    else {
      setBookings(b.data || [])
      setServices((s.data || []) as Service[])
    }
    setBusy(false)
  }

  useEffect(() => {
    if (session) load()
  }, [session])

  async function login(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!supabase) {
      setError('Сначала подключите Supabase.')
      return
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Не удалось войти. Проверьте данные учётной записи.')
  }

  async function updateStatus(id: string, status: string) {
    if (!supabase) return
    const { error } = await supabase.rpc('owner_update_booking_status', { p_booking_id: id, p_status: status })
    if (error) setError('Не удалось изменить статус записи.')
    else load()
  }

  async function saveService(s: Service) {
    if (!supabase) return
    const { error } = await supabase.from('services').update({
      name: s.name,
      description: s.description,
      duration_minutes: s.duration_minutes,
      price: s.price
    }).eq('id', s.id)
    if (error) setError('Не удалось сохранить услугу.')
    else load()
  }

  if (!isBackendConfigured) {
    return (
      <div className="owner-page">
        <a className="brand" href={base}><span className="brand-mark">M</span><b>{siteConfig.brand}</b></a>
        <div className="owner-card">
          <div className="eyebrow">OWNER ACCESS</div>
          <h1>КАБИНЕТ<br />ВЛАДЕЛЬЦА</h1>
          <p>Для входа подключите проект Supabase и выполните миграцию из папки <code>supabase/migrations</code>.</p>
          <Link className="button" to="/">Вернуться на сайт</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="owner-page">
      <a className="brand" href={base}><span className="brand-mark">M</span><b>{siteConfig.brand}</b></a>
      {!session ? (
        <form className="owner-card" onSubmit={login}>
          <div className="eyebrow">ЗАЩИЩЁННЫЙ ДОСТУП</div>
          <h1>ВХОД<br />ВЛАДЕЛЬЦА</h1>
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          {error && <p className="form-message">{error}</p>}
          <button className="metal-button">ВОЙТИ <ArrowUpRight size={18} /></button>
          <p className="small-muted">Учётная запись создаётся администратором проекта Supabase.</p>
        </form>
      ) : (
        <div className="owner-dashboard">
          <div className="dashboard-head">
            <div><div className="eyebrow">CONTROL ROOM</div><h1>УПРАВЛЕНИЕ</h1></div>
            <button className="button" onClick={() => supabase?.auth.signOut()}>Выйти</button>
          </div>
          {error && <p className="form-message">{error}</p>}
          <section className="dashboard-block">
            <div className="dashboard-title"><h2>ЗАПИСИ</h2><button className="button" onClick={load}>Обновить</button></div>
            {busy ? <p>Загрузка…</p> : bookings.length === 0 ? <p>Пока нет записей.</p> : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Дата</th><th>Клиент</th><th>Услуга</th><th>Статус</th><th>Действие</th></tr></thead>
                  <tbody>
                    {bookings.map(b => (
                      <tr key={b.id}>
                        <td>{new Date(b.starts_at).toLocaleString('ru-RU')}</td>
                        <td>{b.customer_name}<small>{b.phone} · {b.vehicle || 'Без комментария'}</small></td>
                        <td>{b.services?.name}</td>
                        <td>{b.status}</td>
                        <td>
                          <select value={b.status} onChange={e => updateStatus(b.id, e.target.value)}>
                            <option value="confirmed">Подтверждена</option>
                            <option value="completed">Завершена</option>
                            <option value="cancelled">Отменена</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="dashboard-block">
            <div className="dashboard-title"><h2>УСЛУГИ</h2></div>
            <p className="small-muted">Изменения сохраняются в базе данных. Новые услуги добавляются через таблицу services или SQL-консоль.</p>
            {services.map(s => <ServiceEditor key={s.id} service={s} onSave={saveService} />)}
          </section>
        </div>
      )}
    </div>
  )
}

function ServiceEditor({ service, onSave }: { service: Service; onSave: (s: Service) => void }) {
  const [value, setValue] = useState(service)

  return (
    <div className="service-editor">
      <input value={value.name} onChange={e => setValue({ ...value, name: e.target.value })} />
      <input value={value.description} onChange={e => setValue({ ...value, description: e.target.value })} />
      <input type="number" value={value.duration_minutes} onChange={e => setValue({ ...value, duration_minutes: Number(e.target.value) })} />
      <input type="number" placeholder="Цена" value={value.price ?? ''} onChange={e => setValue({ ...value, price: e.target.value === '' ? null : Number(e.target.value) })} />
      <button className="button" onClick={() => onSave(value)}>Сохранить</button>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/owner" element={<Owner />} />
      <Route path="*" element={<Home />} />
    </Routes>
  )
}
