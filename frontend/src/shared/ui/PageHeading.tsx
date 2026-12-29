import { Link } from 'react-router'
import { Plus } from 'lucide-react'
export function PageHeading({
  title,
  subtitle,
  create = false,
}: {
  title: string
  subtitle: string
  create?: boolean
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {create && (
        <Link className="primary" to={location.pathname.startsWith('/max/') ? '/new' : '/'}>
          <Plus size={19} />
          Новая встреча
        </Link>
      )}
    </header>
  )
}
