import { Module } from '@nestjs/common';
import { DealsModule } from '../deals/deals.module';
import { ProductsModule } from '../products/products.module';
import { ExpiryService } from './expiry.service';
import { QuotationsController } from './quotations.controller';
import { QuotationsService } from './quotations.service';

@Module({
  imports: [DealsModule, ProductsModule],
  controllers: [QuotationsController],
  providers: [QuotationsService, ExpiryService],
  exports: [QuotationsService, ExpiryService],
})
export class QuotationsModule {}
