import { IsNumber, IsNotEmpty, IsOptional, IsString, Min, Max } from 'class-validator';

export class CreateRatingDto {
  @IsNumber()
  @IsOptional()
  dishId?: number;

  @IsNumber()
  @IsNotEmpty()
  orderId: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  score: number;

  @IsString()
  @IsOptional()
  comment?: string;
}
