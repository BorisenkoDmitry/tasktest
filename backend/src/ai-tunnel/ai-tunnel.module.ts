import { Module } from '@nestjs/common'
import { AiTunnelService } from './ai-tunnel.service'

@Module({ providers: [AiTunnelService], exports: [AiTunnelService] })
export class AiTunnelModule {}
