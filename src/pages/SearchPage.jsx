// 이 파일이 하는 일: 검색 화면. 지금은 검색창 모양과 '대상 등록' 버튼만 있다.
// 10단계에서 위치 기반 검색과 대상 카드를 붙인다(전달서 8장).
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { t } from '../i18n/index.js'

export default function SearchPage() {
  return (
    <>
      <PageHeader title={t('search.title')} />
      <input className="search-input" type="search" placeholder={t('search.placeholder')} />
      <Link className="button-text" to="/targets/new">{t('search.registerCta')}</Link>
    </>
  )
}
