// 이 파일이 하는 일: 글에 특징 이름이 들어 있는지 바로 확인한다(AI 힌트가 오기 전 즉시 체크용).
// 예: 특징 '주차(대기·대수·무료 시간)' → '주차'가 글에 있으면 다룬 것으로 본다.
export function locallyMentioned(features, text) {
  const found = new Set()
  for (const feature of features) {
    const main = (feature.label.ko ?? '').split('(')[0].trim()
    const words = main.split(/[·,\s]+/).filter((w) => w.length >= 2)
    if (words.some((w) => text.includes(w))) found.add(feature.key)
  }
  return found
}
