import { Module } from '@nestjs/common'
import { MeetingsModule } from '../meetings/meetings.module'
import { MaxController } from './binding/max.controller'
import { TokenVault } from './binding/token-vault'
import { BindingService } from './binding/binding.service'
import { MaxApi } from './transport/max-api'
import { PollingService } from './transport/polling.service'
import { DialogService } from './handlers/dialog.service'
import { ContextService } from './mcp/context.service'
import { QuestionsService } from './mcp/questions.service'
import { MiniController } from './mini/mini.controller'
@Module({
  imports: [MeetingsModule],
  controllers: [MaxController, MiniController],
  providers: [
    TokenVault,
    BindingService,
    MaxApi,
    DialogService,
    PollingService,
    ContextService,
    QuestionsService,
  ],
})
export class MaxModule {}
