import { Module } from '@nestjs/common'
import { AiTunnelModule } from '../ai-tunnel/ai-tunnel.module'
import { MeetingsController } from './meetings.controller'
import { MeetingsService } from './meetings.service'

@Module({
  imports: [AiTunnelModule],
  controllers: [MeetingsController],
  providers: [MeetingsService],
  exports: [MeetingsService],
})
export class MeetingsModule {}
