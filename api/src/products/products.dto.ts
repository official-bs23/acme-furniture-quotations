import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../common/pagination';
import { NormalizeText } from '../common/text';
import { IsAmount } from '../common/validators';

export class CreateProductDto {
  @ApiProperty({ example: 'SOF-001', description: 'Letters, digits and dashes' })
  @NormalizeText()
  @IsString()
  @Matches(/^[A-Z0-9-]{2,30}$/)
  sku!: string;

  @ApiProperty({ example: 'Three-seat sofa', maxLength: 120 })
  @NormalizeText()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'তিন আসনের সোফা', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name_bn?: string;

  @ApiProperty({ example: '60000.00', description: 'Taka, as a decimal string with at most two decimals' })
  @IsAmount()
  unit_price!: string;
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Three-seat sofa', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ example: 'তিন আসনের সোফা', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name_bn?: string;

  @ApiPropertyOptional({ example: '65000.00' })
  @IsOptional()
  @IsAmount()
  unit_price?: string;

  @ApiPropertyOptional({ example: true, description: 'false stops the product being added to new quotations' })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class ProductQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Search in the SKU and the English and Bangla name', example: 'sofa' })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ description: 'Only active (true) or inactive (false) products', example: true })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  active?: boolean;
}
