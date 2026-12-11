// 이 파일이 하는 일: 화면 맨 위 제목 줄. 여러 화면이 같이 쓴다.
export default function PageHeader({ title }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
    </header>
  )
}
