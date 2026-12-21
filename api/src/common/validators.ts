import { PipeTransform } from '@nestjs/common';
import { ValidateBy, ValidationOptions } from 'class-validator';
import { toPoisha } from './money';
import { notFound } from './errors';
import { isUuid } from './ids';

/** A positive amount in taka written as a decimal string with at most two decimals, such as "63000.00". */
export const IsAmount = (options?: ValidationOptions): PropertyDecorator =>
  ValidateBy(
    {
      name: 'isAmount',
      validator: { validate: (value) => typeof value === 'string' && (toPoisha(value) ?? 0) > 0 },
    },
    options,
  );

/** Path ids that are not UUIDs cannot exist, so they answer 404 like any unknown id. */
export class ParseIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isUuid(value)) throw notFound();
    return value.toLowerCase();
  }
}
