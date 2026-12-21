import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Caller, Roles } from '../auth/auth.decorators';
import { CallerContext } from '../common/caller-context';
import { PageQueryDto } from '../common/pagination';
import { ParseIdPipe } from '../common/validators';
import { ApiDoc } from '../openapi/api-doc.decorator';
import { EXAMPLE_IDS, pageExample, QUOTATION_EXAMPLE } from '../openapi/examples';
import { ReturnDto } from '../quotations/quotations.dto';
import { QuotationsService } from '../quotations/quotations.service';
import { ApprovalsService } from './approvals.service';

const LARGE = { ...QUOTATION_EXAMPLE, total: '120000.00', needs_approval: true, sent_at: null, valid_until: null };

@ApiTags('Approvals')
@Controller('api/v1')
@Roles('sales_director')
export class ApprovalsController {
  constructor(
    private readonly approvals: ApprovalsService,
    private readonly quotations: QuotationsService,
  ) {}

  @Get('approvals')
  @ApiDoc({
    summary: 'Quotations waiting for the director, oldest first',
    success: {
      status: 200,
      example: pageExample({
        quotation_id: EXAMPLE_IDS.quotation,
        version: 1,
        total: '120000.00',
        currency: 'BDT',
        deal: { id: EXAMPLE_IDS.deal, title: 'Sofa set for new flat' },
        customer_name: 'Mr Hasan',
        salesperson_name: 'Tanvir Ahmed',
        submitted_at: QUOTATION_EXAMPLE.created_at,
      }),
    },
  })
  queue(@Query() query: PageQueryDto) {
    return this.approvals.queue(query);
  }

  @Post('quotations/:id/approve')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Approve a quotation above ৳ 1,00,000 so it can be sent',
    success: {
      status: 200,
      example: { ...LARGE, status: 'approved', approved_by: EXAMPLE_IDS.director, approved_at: LARGE.created_at },
    },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 409, code: 'INVALID_TRANSITION' },
    ],
  })
  approve(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string) {
    return this.quotations.approve(caller, id);
  }

  @Post('quotations/:id/return')
  @HttpCode(200)
  @ApiDoc({
    summary: 'Send a quotation back to the salesperson as a draft, with a note',
    request: { type: ReturnDto, example: { note: 'Check the dining table price' } },
    success: { status: 200, example: { ...LARGE, status: 'draft', return_note: 'Check the dining table price' } },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 409, code: 'INVALID_TRANSITION' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'note', code: 'TOO_SHORT' }] },
    ],
  })
  returnToDraft(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: ReturnDto) {
    return this.quotations.returnToDraft(caller, id, body.note);
  }
}
