import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }
export function Field({ label, error, type, name, ...input }: Props) {
  const [visible, toggle] = useState(false)
  const password = type === 'password'
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="control">
        <input
          {...input}
          name={name}
          id={name}
          type={password && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? name + '-error' : undefined}
        />
        {password && (
          <button
            type="button"
            className="eye"
            aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
            onClick={() => toggle(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {error && (
        <small role="alert" id={name + '-error'}>
          {error}
        </small>
      )}
    </div>
  )
}
