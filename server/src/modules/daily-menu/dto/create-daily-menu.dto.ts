import { IsString, IsNotEmpty, IsNumber, IsOptional, IsBoolean } from 'class-validator';

export class CreateDailyMenuDto {
  @IsString()
  @IsNotEmpty()
  date: string;

  @IsString()
  @IsNotEmpty()
  mealType: string;

  @IsNumber()
  @IsNotEmpty()
  dishId: number;

  @IsNumber()
  @IsOptional()
  maxOrders?: number;

  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
