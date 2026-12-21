import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Caller, Roles } from '../auth/auth.decorators';
import { CallerContext } from '../common/caller-context';
import { ParseIdPipe } from '../common/validators';
import { ApiDoc } from '../openapi/api-doc.decorator';
import { CUSTOMER_EXAMPLE, EXAMPLE_IDS, pageExample } from '../openapi/examples';
import { CreateCustomerDto, CustomerQueryDto, UpdateCustomerDto } from './customers.dto';
import { CustomersService } from './customers.service';

const CREATE_BODY = { name: 'Mr Hasan', name_bn: 'মোঃ হাসান', phone: '+8801711000000', email: 'hasan@example.com' };

@ApiTags('Customers')
@Controller('api/v1/customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @ApiDoc({
    summary: 'List and search customers (English or Bangla name)',
    success: { status: 200, example: pageExample(CUSTOMER_EXAMPLE) },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'per_page', code: 'OUT_OF_RANGE' }] }],
  })
  list(@Query() query: CustomerQueryDto) {
    return this.customers.list(query);
  }

  @Post()
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Add a customer',
    request: { type: CreateCustomerDto, example: CREATE_BODY },
    success: { status: 201, example: CUSTOMER_EXAMPLE },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'name', code: 'REQUIRED' }] }],
  })
  create(@Caller() caller: CallerContext, @Body() body: CreateCustomerDto) {
    return this.customers.create(caller, body);
  }

  @Get(':id')
  @ApiDoc({
    summary: 'Get one customer',
    success: { status: 200, example: CUSTOMER_EXAMPLE },
    errors: [{ status: 404, code: 'NOT_FOUND' }],
  })
  get(@Param('id', ParseIdPipe) id: string) {
    return this.customers.get(id);
  }

  @Patch(':id')
  @Roles('salesperson')
  @ApiDoc({
    summary: 'Change a customer',
    request: { type: UpdateCustomerDto, example: { phone: '+8801811000000' } },
    success: { status: 200, example: { ...CUSTOMER_EXAMPLE, id: EXAMPLE_IDS.customer, phone: '+8801811000000' } },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'phone', code: 'INVALID' }] },
    ],
  })
  update(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateCustomerDto) {
    return this.customers.update(caller, id, body);
  }
}
