import { Controller, Get, Query } from '@nestjs/common';
import { ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { Roles } from '../auth/auth.decorators';
import { ApiDoc } from '../openapi/api-doc.decorator';
import { MONTHLY_EXAMPLE } from '../openapi/examples';
import { ReportsService } from './reports.service';

export class MonthQueryDto {
  @ApiPropertyOptional({ description: 'Dhaka calendar month; defaults to the current one', example: '2026-12' })
  @IsOptional()
  @IsString()
  month?: string;
}

@ApiTags('Reports')
@Controller('api/v1/reports')
@Roles('sales_director')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('monthly')
  @ApiDoc({
    summary: 'Deals won, their total, and accepted of sent quotations in a Dhaka month',
    success: { status: 200, example: MONTHLY_EXAMPLE },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'month', code: 'INVALID' }] }],
  })
  monthly(@Query() query: MonthQueryDto) {
    return this.reports.monthly(query.month);
  }
}
