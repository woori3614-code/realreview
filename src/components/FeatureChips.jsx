// 이 파일이 하는 일: 분야 특징 힌트 칩. 이름만 보여주고(좋다/나쁘다 문구 없음), 글에서 다룬 항목은 체크(✓).
// 칩을 누르면 장점 → 단점 → 언급만 → 선택 안 함 순서로 바뀐다(전달서 7장 특징 힌트).
import { localized } from '../i18n/localized.js'
import { t } from '../i18n/index.js'

const order = [undefined, 'pro', 'con', 'mention']

export default function FeatureChips({ features, mentioned, stances, onChange }) {
  function cycle(key) {
    const next = order[(order.indexOf(stances[key]) + 1) % order.length]
    const copy = { ...stances }
    if (next) copy[key] = next
    else delete copy[key]
    onChange(copy)
  }
  return (
    <div className="chip-row">
      {features.map((f) => {
        const stance = stances[f.key]
        return (
          <button type="button" key={f.key} onClick={() => cycle(f.key)}
            className={`chip chip--button ${stance ? `chip--${stance}` : ''}`}>
            {mentioned.has(f.key) && '✓ '}
            {localized(f.label)}
            {stance && ` · ${t(`review.stance.${stance}`)}`}
          </button>
        )
      })}
    </div>
  )
}
