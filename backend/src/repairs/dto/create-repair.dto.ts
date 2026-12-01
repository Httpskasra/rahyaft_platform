import {
  IsEnum, IsArray, ArrayMaxSize, ValidateNested, IsInt, Min, Max, MaxLength, Matches,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import { Type } from 'class-transformer';

export class RepairAccessoryDto {
  @IsString() @MaxLength(150) @Matches(/\S/) name!: string;
  @IsInt() @Min(1) @Max(9999) quantity!: number;
}

import { RepairType } from '../enums/repair-type.enum';

export class CreateRepairDto {
  @IsUUID()
  customerId!: string;

  @IsString()
  deviceTitle!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  serialNumber?: string;

  @IsOptional() @IsString() @MaxLength(150)
  companySerialNumber?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({each: true}) @Type(() => RepairAccessoryDto)
  accessories?: RepairAccessoryDto[];

  @IsString()
  problemDescription!: string;

  @IsEnum(RepairType)
  type!: RepairType;
}