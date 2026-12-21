import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../common/pagination';
import { NormalizeText } from '../common/text';

const PHONE = /^\+?[0-9 -]{6,20}$/;

export class CreateCustomerDto {
  @ApiProperty({ example: 'Mr Hasan', maxLength: 120 })
  @NormalizeText()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'মোঃ হাসান', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name_bn?: string;

  @ApiProperty({ example: '+8801711000000' })
  @NormalizeText()
  @IsString()
  @IsNotEmpty()
  @Matches(PHONE)
  phone!: string;

  @ApiPropertyOptional({ example: 'hasan@example.com' })
  @NormalizeText()
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;
}

export class UpdateCustomerDto {
  @ApiPropertyOptional({ example: 'Mr Hasan', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ example: 'মোঃ হাসান', maxLength: 120 })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name_bn?: string;

  @ApiPropertyOptional({ example: '+8801711000000' })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @Matches(PHONE)
  phone?: string;

  @ApiPropertyOptional({ example: 'hasan@example.com' })
  @NormalizeText()
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;
}

export class CustomerQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Search in the English and Bangla name', example: 'হাসান' })
  @NormalizeText()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
