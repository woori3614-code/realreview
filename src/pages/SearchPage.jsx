// 이 파일이 하는 일: 검색 화면. 지금은 검색창 모양만 있다.
// 10단계에서 위치 기반 검색과 대상 카드를 붙인다(전달서 8장).
import PageHeader from '../components/PageHeader.jsx'
import { t } from '../i18n/index.js'

export default function SearchPage() {
  return (
    <>
      <PageHeader title={t('search.title')} />
      <input className="search-input" type="search" placeholder={t('search.placeholder')} />
    </>
  )
}
