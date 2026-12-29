import { AppDataSource } from '../database/data-source'
import { RoleEnum } from '../roles/roles.enum'
import { StatusEnum } from '../statuses/statuses.enum'
import { UserEntity } from './infrastructure/persistence/relational/entities/user.entity'

async function promote() {
  const email = process.argv[2]?.trim().toLowerCase()
  if (!email) throw new Error('Укажите почту подтверждённого аккаунта')
  const db = await AppDataSource.initialize()
  try {
    const users = db.getRepository(UserEntity)
    const account = await users.findOneBy({ email })
    if (account?.status?.id !== StatusEnum.active) throw new Error('Нужен активный аккаунт')
    await users.update(account.id, { role: { id: RoleEnum.admin } })
    console.log('Роль администратора присвоена.')
  } finally {
    await db.destroy()
  }
}
void promote()
