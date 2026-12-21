import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Caller, Roles } from '../auth/auth.decorators';
import { CallerContext } from '../common/caller-context';
import { ParseIdPipe } from '../common/validators';
import { ApiDoc } from '../openapi/api-doc.decorator';
import { pageExample, PRODUCT_EXAMPLE } from '../openapi/examples';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './products.dto';
import { ProductsService } from './products.service';

@ApiTags('Price list')
@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiDoc({
    summary: 'List and search the price list',
    success: { status: 200, example: pageExample(PRODUCT_EXAMPLE) },
    errors: [{ status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'sort', code: 'NOT_ALLOWED' }] }],
  })
  list(@Query() query: ProductQueryDto) {
    return this.products.list(query);
  }

  @Post()
  @Roles('sales_director')
  @ApiDoc({
    summary: 'Add a product to the price list (director)',
    request: {
      type: CreateProductDto,
      example: { sku: 'SOF-001', name: 'Three-seat sofa', name_bn: 'তিন আসনের সোফা', unit_price: '60000.00' },
    },
    success: { status: 201, example: PRODUCT_EXAMPLE },
    errors: [
      { status: 409, code: 'DUPLICATE' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'unit_price', code: 'INVALID' }] },
    ],
  })
  create(@Caller() caller: CallerContext, @Body() body: CreateProductDto) {
    return this.products.create(caller, body);
  }

  @Patch(':id')
  @Roles('sales_director')
  @ApiDoc({
    summary: 'Change a price, rename or deactivate a product (director). Existing quotations keep their prices.',
    request: { type: UpdateProductDto, example: { unit_price: '65000.00' } },
    success: { status: 200, example: { ...PRODUCT_EXAMPLE, unit_price: '65000.00' } },
    errors: [
      { status: 404, code: 'NOT_FOUND' },
      { status: 422, code: 'VALIDATION_FAILED', fields: [{ field: 'unit_price', code: 'INVALID' }] },
    ],
  })
  update(@Caller() caller: CallerContext, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateProductDto) {
    return this.products.update(caller, id, body);
  }
}
