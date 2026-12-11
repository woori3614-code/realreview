// 이 파일이 하는 일: 별점 1~5 고르기(readOnly면 보여주기만).
export default function StarRating({ value, onChange, readOnly = false }) {
  return (
    <div className="stars" role={readOnly ? 'img' : 'radiogroup'} aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? 'star star--on' : 'star'}
          disabled={readOnly} onClick={() => onChange?.(n)} aria-label={`${n}`}>★</button>
      ))}
    </div>
  )
}
