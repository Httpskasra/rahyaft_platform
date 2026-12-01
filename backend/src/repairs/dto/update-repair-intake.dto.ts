import { ArrayMaxSize, IsArray, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { RepairAccessoryDto } from './create-repair.dto';
export class UpdateRepairIntakeDto {
  @IsString() @MaxLength(150) serialNumber!: string;
  @IsString() @MaxLength(150) companySerialNumber!: string;
  @IsArray() @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(() => RepairAccessoryDto)
  accessories!: RepairAccessoryDto[];
}
