// 이 파일이 하는 일: 브라우저에서 현재 위치를 한 번 읽는다(전달서 4장: 브라우저 Geolocation).
// 위치 동의를 받은 뒤에만 부른다(전달서 9장). 실패하면 null을 돌려준다.
export function getCurrentPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    )
  })
}
