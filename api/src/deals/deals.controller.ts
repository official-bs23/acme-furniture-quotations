import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Caller, Roles } from '../auth/auth.decorators';
import { CallerContext } from '../common/caller-context';
import { PageQueryDto } from '../common/pagination';
import { ParseIdPipe } from '../common/validators';
import { ApiDoc } from '../openapi/api-doc.decorator';
import { DEAL_EXAMPLE, EXAMPLE_IDS, HISTORY_EXAMPLE, pageExample } from '../openapi/examples';
import { CreateDealDto, DealQueryDto, LoseDealDto, UpdateDealDto } from './deals.dto';
import { DealsService } from './deals.service';

@ApiTags('Deals')
@Controller('api/v1/deals')
export class DealsController {
  constructor(private readonly deals: DealsService) {}

  @Get()
  @ApiDoc({
    summary: 'List deals by stage and customer (salespeople see only their own)',
    success: { status: 200, example: pageExample(DEAL_EXAMPLE) },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'stage', code: 'NOT_ALLOWED' }] }],
  })
  list(@Caller() caller: CallerContext, @Query() query: DealQueryDto) {
    return this.deals.list(caller, query);
  }

  @Post()
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Open a deal for a customer',
    request: {
      type: CreateDealDto,
      example: { customer_id: EXAMPLE_IDS.customer, title: 'Sofa set for new flat', expected_amount: '80000.00' },
    },
    success: { status: 201, example: { ...DEAL_EXAMPLE, stage: 'new' } },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'customer_id', code: 'REQUIRED' }] }],
  })
  create(@Caller() caller: CallerContext, @Body() body: CreateDealDto) {
    return this.deals.create(caller, body);
  }

  @Get(':id')
  @ApiDoc({
    summary: 'Get one deal',
    success: { status: 200, example: DEAL_EXAMPLE },
    errors: [{ status: 404, code: 'NOT_FOUND' }],
  })
  get(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.deals.get(caller, id);
  }

  @Patch(':id')
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Change the title, expected amount or open stage of a deal (never Won)',
    request: { type: UpdateDealDto, example: { stage: 'qualified' } },
    success: { status: 200, example: { ...DEAL_EXAMPLE, stage: 'qualified' } },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 409, code: 'DEAL_CLOSED' },
      { status: 422, code: 'WON_ONLY_BY_ACCEPTANCE' },
    ],
  })
  update(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateDealDto) {
    return this.deals.update(caller, id, body);
  }

  @Post(':id/lose')
  @Roles('salesperson')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Mark a deal Lost with a reason; its open quotations are cancelled',
    request: { type: LoseDealDto, example: { reason: 'Bought from another shop' } },
    success: {
      status: 200,
      example: {
        ...DEAL_EXAMPLE,
        stage: 'lost',
        lost_reason: 'Bought from another shop',
        lost_at: DEAL_EXAMPLE.updated_at,
      },
    },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 409, code: 'DEAL_CLOSED' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'reason', code: 'TOO_SHORT' }] },
    ],
  })
  lose(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: LoseDealDto) {
    return this.deals.lose(caller, id, body);
  }

  @Get(':id/history')
  @ApiDoc({
    summary: 'Every change to the deal and its quotations, newest first, with who and when',
    success: { status: 200, example: pageExample(HISTORY_EXAMPLE) },
    errors: [{ status: 404, code: 'NOT_FOUND' }],
  })
  history(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Query() query: PageQueryDto) {
    return this.deals.history(caller, id, query);
  }
}
