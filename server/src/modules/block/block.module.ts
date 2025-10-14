import { Module } from '@nestjs/common';
import { BlockService } from './block.service';
import { BlockController } from './block.controller';
import { Block } from 'entities/block.entity';
import { User } from 'entities/user.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([User, Block])],
  controllers: [BlockController],
  providers: [BlockService],
})
export class BlockModule {}
