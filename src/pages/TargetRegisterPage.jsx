// 이 파일이 하는 일: 장소 검색으로 후기 대상(가게)을 등록하는 화면.
// 전달서 10장 3단계: 장소 검색으로 대상 등록. 같은 장소는 한 번만 등록되고 기존 페이지로 보낸다.
// 위치 동의를 한 사람만 내 위치 기준으로 가까운 순 정렬(전달서 9장).
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import CategorySelect from '../components/CategorySelect.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { fetchOpenCategories } from '../services/categories.js'
import { searchPlaces, suggestCategoryId } from '../services/maps.js'
import { registerPlace } from '../services/targets.js'
import { getCurrentPosition } from '../services/location.js'
import { t } from '../i18n/index.js'

export default function TargetRegisterPage() {
  const navigate = useNavigate()
  const { user, agreedConsents } = useAuth()
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState(1) // 1차는 음식점 중심(전달서 5장)
  const [query, setQuery] = useState('')
  const [places, setPlaces] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchOpenCategories().then(setCategories).catch(console.error)
  }, [])

  if (!user) {
    return (
      <>
        <PageHeader title={t('targetRegister.title')} />
        <p className="form-hint">{t('targetRegister.needLogin')}</p>
        <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
      </>
    )
  }

  async function handleSearch(event) {
    event.preventDefault()
    if (!query.trim()) return
    setBusy(true)
    setMessage(t('targetRegister.searching'))
    try {
      const position = agreedConsents.has('location') ? await getCurrentPosition() : null
      const results = await searchPlaces(query.trim(), position)
      setPlaces(results)
      setMessage(results.length ? '' : t('targetRegister.noResults'))
    } catch (error) {
      console.error(error)
      // 개발 중에는 원인을 함께 보여준다(캡처로 확인하기 쉽게).
      setMessage(`${t('targetRegister.searchFailed')} (${error.message})`)
    }
    setBusy(false)
  }

  async function handlePick(place) {
    setBusy(true)
    setMessage(t('targetRegister.saving'))
    try {
      const chosen = suggestCategoryId(place) && categoryId === 1 ? suggestCategoryId(place) : categoryId
      const { id, isNew } = await registerPlace(place, chosen)
      navigate(`/targets/${id}`, { state: { justRegistered: isNew ? 'new' : 'existing' } })
    } catch (error) {
      console.error(error)
      setMessage(t('targetRegister.saveFailed'))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('targetRegister.title')} />
      <form className="form" onSubmit={handleSearch}>
        <CategorySelect categories={categories} value={categoryId} onChange={setCategoryId} />
        <label className="field">
          <span>{t('targetRegister.searchLabel')}</span>
          <input
            type="search"
            placeholder={t('targetRegister.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button className="button-primary" disabled={busy || !query.trim()}>{t('targetRegister.search')}</button>
      </form>
      <p className="form-hint">{t('targetRegister.firstFinder')}</p>
      {message && <p className="form-message">{message}</p>}
      {places?.length > 0 && (
        <ul className="place-list">
          {places.map((place) => (
            <li key={place.externalPlaceId} className="place-item">
              <div>
                <strong>{place.name}</strong>
                <p>{place.roadAddress || place.address}</p>
                <small>
                  {place.categoryText}
                  {place.distanceMeters != null && ` · ${place.distanceMeters}${t('targetRegister.distance')}`}
                </small>
              </div>
              <button className="button-small" disabled={busy} onClick={() => handlePick(place)}>
                {t('targetRegister.pick')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
