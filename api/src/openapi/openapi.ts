import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export const DOCS_PATH = 'api/docs';

/** Operations that need no token; they carry `security: []` so the global bearer requirement does not apply. */
export const PUBLIC_OPERATIONS = new Set(['AuthController_login', 'AuthController_refresh']);

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Acme Furniture quotations API')
    .setDescription(
      'REST API for salespeople and the sales director: customers, price list, deals, versioned quotations, ' +
        'director approval above ৳ 1,00,000, 15-day validity, monthly numbers and change history. ' +
        'Errors are application/problem+json with a stable code. Amounts are decimal strings in BDT. ' +
        'Dates are Asia/Dhaka calendar dates; timestamps are UTC (ISO 8601 with Z).',
    )
    .setVersion('1.0.0')
    .setContact('Acme Furniture sales tools', 'https://acme-furniture.example', 'sales-tools@acme-furniture.example')
    .setLicense('Proprietary', 'https://acme-furniture.example/licence')
    .addServer('/', 'The API this document is served from')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer')
    .addSecurityRequirements('bearer')
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controller, method) => `${controller}_${method}`,
  });
  for (const item of Object.values(document.paths)) {
    for (const operation of [item.get, item.post, item.put, item.patch, item.delete]) {
      if (operation?.operationId && PUBLIC_OPERATIONS.has(operation.operationId)) operation.security = [];
    }
  }
  return document;
}
