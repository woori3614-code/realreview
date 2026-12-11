// 이 파일이 하는 일: 열린 분야를 대분류별로 묶어 고르는 선택 상자.
import { localized } from '../i18n/localized.js'
import { t } from '../i18n/index.js'

export default function CategorySelect({ categories, value, onChange }) {
  const groups = new Map()
  for (const category of categories) {
    const parent = localized(category.parent_name)
    if (!groups.has(parent)) groups.set(parent, [])
    groups.get(parent).push(category)
  }
  return (
    <label className="field">
      <span>{t('targetRegister.category')}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {[...groups.entries()].map(([parent, items]) => (
          <optgroup key={parent} label={parent}>
            {items.map((category) => (
              <option key={category.id} value={category.id}>{localized(category.name)}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}
