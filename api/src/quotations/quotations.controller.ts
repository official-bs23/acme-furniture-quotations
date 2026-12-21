import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Caller, Roles } from '../auth/auth.decorators';
import { CallerContext } from '../common/caller-context';
import { ParseIdPipe } from '../common/validators';
import { ApiDoc, ErrorExample } from '../openapi/api-doc.decorator';
import { EXAMPLE_IDS, QUOTATION_EXAMPLE } from '../openapi/examples';
import { CreateQuotationDto, LinesDto, RejectDto } from './quotations.dto';
import { QuotationsService } from './quotations.service';

const DRAFT_EXAMPLE = { ...QUOTATION_EXAMPLE, status: 'draft', sent_at: null, valid_until: null };
const NOT_FOUND: ErrorExample = { status: 404, code: 'NOT_FOUND' };
const BAD_MOVE: ErrorExample = { status: 409, code: 'INVALID_TRANSITION' };

@ApiTags('Quotations')
@Controller('api/v1')
export class QuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @Post('deals/:id/quotations')
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Start a quotation (the next version) for a deal; prices come from the price list',
    request: { type: CreateQuotationDto, example: { lines: [{ product_id: EXAMPLE_IDS.sofa, quantity: 1 }] } },
    success: { status: 201, example: DRAFT_EXAMPLE },
    errors: [
      NOT_FOUND,
      { status: 409, code: 'DEAL_CLOSED' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'lines[0].product_id', code: 'PRODUCT_INACTIVE' }] },
    ],
  })
  create(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) dealId: string, @Body() body: CreateQuotationDto) {
    return this.quotations.create(caller, dealId, body.lines ?? []);
  }

  @Get('deals/:id/quotations')
  @ApiDoc({
    summary: 'Every quotation version of a deal, newest first',
    success: { status: 200, example: [QUOTATION_EXAMPLE] },
    errors: [NOT_FOUND],
  })
  listForDeal(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) dealId: string) {
    return this.quotations.listForDeal(caller, dealId);
  }

  @Get('quotations/:id')
  @ApiDoc({
    summary: 'Get one quotation with its lines',
    success: { status: 200, example: QUOTATION_EXAMPLE },
    errors: [NOT_FOUND],
  })
  get(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.get(caller, id);
  }

  @Put('quotations/:id/lines')
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Replace the lines of a draft quotation',
    request: { type: LinesDto, example: { lines: [{ product_id: EXAMPLE_IDS.sofa, quantity: 2 }] } },
    success: { status: 200, example: DRAFT_EXAMPLE },
    errors: [
      NOT_FOUND,
      { status: 409, code: 'QUOTATION_LOCKED' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'lines[0].quantity', code: 'OUT_OF_RANGE' }] },
    ],
  })
  replaceLines(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: LinesDto) {
    return this.quotations.replaceLines(caller, id, body.lines);
  }

  @Post('quotations/:id/revise')
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Make a new draft version copied from this one, at the same prices',
    success: {
      status: 201,
      example: { ...DRAFT_EXAMPLE, id: EXAMPLE_IDS.quotationV2, version: 2, revised_from_id: EXAMPLE_IDS.quotation },
    },
    errors: [NOT_FOUND, { status: 409, code: 'DEAL_CLOSED' }],
  })
  revise(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.revise(caller, id);
  }

  @Post('quotations/:id/submit')
  @Roles('salesperson')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Ask the sales director to approve a draft above ৳ 1,00,000',
    success: { status: 200, example: { ...DRAFT_EXAMPLE, status: 'pending_approval', needs_approval: true } },
    errors: [NOT_FOUND, BAD_MOVE, { status: 409, code: 'EMPTY_QUOTATION' }],
  })
  submit(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.submit(caller, id);
  }

  @Post('quotations/:id/send')
  @Roles('salesperson')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Send the quotation to the customer; it is valid for 15 days',
    success: { status: 200, example: QUOTATION_EXAMPLE },
    errors: [NOT_FOUND, BAD_MOVE, { status: 409, code: 'APPROVAL_REQUIRED' }, { status: 409, code: 'EMPTY_QUOTATION' }],
  })
  send(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.send(caller, id);
  }

  @Post('quotations/:id/accept')
  @Roles('salesperson')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Record that the customer accepted: the deal becomes Won and other open versions are cancelled',
    success: {
      status: 200,
      example: { ...QUOTATION_EXAMPLE, status: 'accepted', accepted_at: QUOTATION_EXAMPLE.sent_at },
    },
    errors: [NOT_FOUND, BAD_MOVE, { status: 409, code: 'QUOTATION_EXPIRED' }, { status: 409, code: 'DEAL_CLOSED' }],
  })
  accept(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.accept(caller, id);
  }

  @Post('quotations/:id/reject')
  @Roles('salesperson')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Record that the customer rejected the quotation',
    request: { type: RejectDto, example: { reason: 'Too costly' } },
    success: { status: 200, example: { ...QUOTATION_EXAMPLE, status: 'rejected', rejection_reason: 'Too costly' } },
    errors: [NOT_FOUND, BAD_MOVE],
  })
  reject(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: RejectDto) {
    return this.quotations.reject(caller, id, body.reason);
  }
}
