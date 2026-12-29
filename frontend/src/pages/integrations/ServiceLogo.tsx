import { Clock3, Columns2, Send } from 'lucide-react'
const symbols: Record<string, React.ReactNode> = {
  'Google Календарь': <span className="calendar-logo">31</span>,
  'Яндекс Календарь': <span className="calendar-logo">Я</span>,
  Jira: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1 1 12l11 11 11-11Zm0 6 5 5-5 5-5-5Z" fillRule="evenodd" />
    </svg>
  ),
  Trello: <Columns2 strokeWidth={3} />,
  Asana: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="6" r="5" />
      <circle cx="5.6" cy="17" r="5" />
      <circle cx="18.4" cy="17" r="5" />
    </svg>
  ),
  Битрикс24: <Clock3 />,
  Telegram: <Send fill="currentColor" stroke="#262931" />,
}
export function ServiceLogo({ title }: { title: string }) {
  return (
    <div className="logo" aria-hidden>
      {symbols[title]}
    </div>
  )
}
