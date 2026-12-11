// 이 파일이 하는 일: 화면 문구를 언어 파일(ko.json)에서 꺼내 주는 t() 함수.
// 전달서 3장 원칙: 화면 문구는 다국어 문자열로 분리하고, 코드에 한국어 문구를 직접 쓰지 않는다.
// 지금은 한국어만 있고, 나중에 en.json 등을 추가하면 된다.
import ko from './ko.json'

const dictionaries = { ko }
let currentLanguage = 'ko'

export function setLanguage(language) {
  if (dictionaries[language]) currentLanguage = language
}

function lookup(key) {
  return key
    .split('.')
    .reduce((node, part) => (node == null ? undefined : node[part]), dictionaries[currentLanguage])
}

// 사용 예: t('tabs.feed') → '홈'. 키가 없으면 키 자체를 보여줘 빠진 문구를 쉽게 찾는다.
export function t(key) {
  const value = lookup(key)
  return typeof value === 'string' ? value : key
}

// 목록 문구(예: 시·도 목록)를 꺼낸다.
export function tList(key) {
  const value = lookup(key)
  return Array.isArray(value) ? value : []
}
