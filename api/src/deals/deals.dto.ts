import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../common/pagination';
import { NormalizeText } from '../common/text';
import { IsAmount } from '../common/validators';
import { DEAL_STAGES } from '../database/schema';

/** Stages a request may name; "won" is accepted here only so the API can explain why it is refused. */
const EDITABLE_STAGES = ['new', 'qualified', 'proposal', 'won'] as const;

export class CreateDealDto {
  @ApiProperty({ example: '01938f2e-0000-7000-8000-000000000011' })
  @IsUUID()
  customer_id!: string;

  @ApiProperty({ example: 'Sofa set for new flat', maxLength: 160 })
  @NormalizeText()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: '80000.00', description: 'Taka, as a decimal string' })
  @IsAmount()
  expected_amount!: string;
}

export class UpdateDealDto {
  @ApiPropertyOptional({ example: 'Sofa set and cushions', maxLength: 160 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ example: '90000.00' })
  @IsOptional()
  @IsAmount()
  expected_amount?: string;

  @ApiPropertyOptional({
    enum: EDITABLE_STAGES,
    example: 'qualified',
    description: 'Won is set only by accepting a quotation',
  })
  @IsOptional()
  @IsIn(EDITABLE_STAGES)
  stage?: (typeof EDITABLE_STAGES)[number];
}

export class LoseDealDto {
  @ApiProperty({ example: 'Bought from another shop', minLength: 3, maxLength: 500 })
  @NormalizeText()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class DealQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: DEAL_STAGES, example: 'proposal' })
  @IsOptional()
  @IsIn(DEAL_STAGES)
  stage?: (typeof DEAL_STAGES)[number];

  @ApiPropertyOptional({ example: '01938f2e-0000-7000-8000-000000000011' })
  @IsOptional()
  @IsUUID()
  customer_id?: string;

  @ApiPropertyOptional({
    description: 'Director only: deals of one salesperson',
    example: '01938f2e-0000-7000-8000-000000000002',
  })
  @IsOptional()
  @IsUUID()
  salesperson_id?: string;

  @ApiPropertyOptional({ description: 'Search the title and the customer name (English or Bangla)', example: 'হাসান' })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
