// 이 파일이 하는 일: 대상(가게) 페이지 뼈대. 이름·분야·주소와 후기에서 따질 항목을 보여준다.
// 별점·장단점 %·방문자 집계·후기 목록은 9단계(점수 계산) 뒤에 채운다(전달서 8장 대상 페이지).
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { fetchTarget } from '../services/targets.js'
import { fetchCategory } from '../services/categories.js'
import { localized } from '../i18n/localized.js'
import { t } from '../i18n/index.js'

export default function TargetPage() {
  const { targetId } = useParams()
  const { state } = useLocation()
  const [target, setTarget] = useState(undefined)
  const [category, setCategory] = useState(null)

  useEffect(() => {
    fetchTarget(targetId)
      .then(async (found) => {
        setTarget(found)
        if (found) setCategory(await fetchCategory(found.category_id))
      })
      .catch(() => setTarget(null))
  }, [targetId])

  if (target === undefined) return <EmptyState text={t('target.loading')} />
  if (target === null) return <EmptyState text={t('target.notFound')} />

  return (
    <>
      {state?.justRegistered === 'new' && <p className="notice-inline">{t('target.registered')}</p>}
      {state?.justRegistered === 'existing' && <p className="notice-inline">{t('target.alreadyRegistered')}</p>}
      <PageHeader title={target.name} />
      <section className="card">
        <p className="card-line">{localized(category?.parent_name)} · {localized(category?.name)}</p>
        <p className="card-line">{target.road_address || target.address}</p>
        <p className="card-line">{t('target.rating')}: {t('target.noRating')}</p>
        <Link className="button-primary" to={`/targets/${target.id}/verify`}>{t('target.verify')}</Link>
      </section>

      <section className="card">
        <strong className="card-title">{t('target.features')}</strong>
        <div className="chip-row">
          {(category?.features ?? []).map((feature) => (
            <span key={feature.key} className="chip">{localized(feature.label)}</span>
          ))}
        </div>
      </section>

      <section className="card">
        <strong className="card-title">{t('target.aggregates')}</strong>
        <p className="card-line">{t('target.aggregatesEmpty')}</p>
      </section>

      <section className="card">
        <strong className="card-title">{t('target.reviews')}</strong>
        <p className="card-line">{t('target.reviewsEmpty')}</p>
      </section>
    </>
  )
}
