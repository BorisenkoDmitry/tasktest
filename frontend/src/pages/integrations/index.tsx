import { ServiceLogo } from './ServiceLogo'
import { MaxCard } from '../../features/integrations/ui/MaxCard'
import { PageHeading } from '../../shared/ui/PageHeading'
const catalog = [
  ['Google Календарь', 'Добавлять задачи с датой в календарь.'],
  ['Яндекс Календарь', 'Получать напоминания о сроках задач.'],
  ['Jira', 'Создавать задачи в проектах команды.'],
  ['Trello', 'Переносить поручения на доски Trello.'],
  ['Asana', 'Назначать задачи участникам проекта.'],
  ['Битрикс24', 'Передавать задачи и сроки в Битрикс24.'],
  ['Telegram', 'Получать уведомления о новых задачах.'],
] as const
export function IntegrationsPage() {
  return (
    <>
      <PageHeading
        title="Интеграции"
        subtitle="Подключайте сервисы для работы со встречами и задачами."
      />
      <div className="catalog">
        <MaxCard />
        {catalog.map(([title, detail]) => (
          <article key={title} aria-disabled="true" className="panel">
            <div className="service">
              <ServiceLogo title={title} />
              <h2>{title}</h2>
            </div>
            <p>{detail}</p>
            <span className="muted">В разработке</span>
          </article>
        ))}
      </div>
    </>
  )
}
