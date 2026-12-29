import { Link } from 'react-router'
import mark from './mark.svg'
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src={mark} width="39" height="39" alt="" />
      Next Step
    </Link>
  )
}
