import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { NormalizeText } from '../common/text';
import { MAX_QUANTITY } from './quotation.rules';

export class LineDto {
  @ApiProperty({ example: '01938f2e-0000-7000-8000-000000000021' })
  @IsUUID()
  product_id!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: MAX_QUANTITY })
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY)
  quantity!: number;
}

export class LinesDto {
  @ApiProperty({
    type: [LineDto],
    description: 'Products from the price list with quantities; prices come from the price list',
  })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => LineDto)
  lines!: LineDto[];
}

export class CreateQuotationDto {
  @ApiPropertyOptional({
    type: [LineDto],
    description: 'May be empty; lines can be added while the quotation is a draft',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => LineDto)
  lines?: LineDto[];
}

export class RejectDto {
  @ApiPropertyOptional({ example: 'Too costly', maxLength: 500 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class ReturnDto {
  @ApiProperty({ example: 'Check the dining table price', minLength: 3, maxLength: 500 })
  @NormalizeText()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  note!: string;
}
