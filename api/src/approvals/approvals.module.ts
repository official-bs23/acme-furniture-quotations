import { Module } from '@nestjs/common';
import { QuotationsModule } from '../quotations/quotations.module';
import { ApprovalsController } from './approvals.controller';
import { ApprovalsService } from './approvals.service';

@Module({ imports: [QuotationsModule], controllers: [ApprovalsController], providers: [ApprovalsService] })
export class ApprovalsModule {}
