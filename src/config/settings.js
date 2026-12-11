// 이 파일이 하는 일: 전달서 11장 '아직 정하지 않은 값'의 임시값을 한곳에 모은다.
// 값을 바꿀 때는 이 파일만 고친다. 나중에 운영 중 바꿀 값은 DB 설정 테이블로 옮길 수 있다.
// 주의: 점수 계산은 서버에서만 한다(전달서 7장). 화면은 이 값을 '안내 문구'에만 쓴다.

export const settings = {
  appName: '리얼후기', // 앱 이름: 임시
  firstRegion: { country: 'KR', city: '부산' }, // 전달서 5장: 첫 지역은 부산 맛집 가정
  visitRadiusMeters: 200, // 방문 인증 반경
  paymentCaptureMaxHours: 12, // 결제–촬영 시각 차이
  trustWeights: { afterPurchase: 0.6, missingCons: 0.25, diversity: 0.15 }, // 신뢰 점수 가중치
  qualityDefectMultiplier: 2, // 품질 결함 누락 단점 가중
  verificationWeights: { payment: 1.0, visit: 0.5 }, // 인증 등급 가중치
  newAuthorRatingWeight: 0.3, // 점수 없는 작성자의 별점 가중치
  ratingHalfLifeDays: 180, // 별점 최근성 반감기
  mapListing: { minRating: 4.0, minVerifiedReviews: 5, recentVisitDays: 90 }, // 지도 노출 기준
  headlineReviewDays: 90, // 검색 카드 대표 한 줄 기간
  newAuthorEvery: 5, // 후기 목록에서 5개마다 1개는 새 작성자
  evaluationRequestDays: 30, // 후기를 본 뒤 평가 요청 대상 기간
  reviewEditDays: 10, // 후기 수정 가능 기간(전달서 7장)
  videoMaxSeconds: 60, // 2차
  sponsoredMaxRatio: 0.3, // 협찬 비율 상한
  selfPaidMinAmount: { product: 10000, restaurant: 8000 }, // 내돈내산 인정 최소 금액(검토 중)
  accuracyTarget: 0.9, // 앱 정확도 목표(전달서 3장)
}
