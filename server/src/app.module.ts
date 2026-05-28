import { Module } from '@nestjs/common';
import { join } from 'path';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { DishesModule } from './modules/dishes/dishes.module';
import { DailyMenuModule } from './modules/daily-menu/daily-menu.module';
import { OrdersModule } from './modules/orders/orders.module';
import { SubsidyModule } from './modules/subsidy/subsidy.module';
import { MealConfigModule } from './modules/meal-config/meal-config.module';
import { RatingsModule } from './modules/ratings/ratings.module';
import { CanteenModule } from './modules/canteen/canteen.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { LogsModule } from './modules/logs/logs.module';
import { ExportModule } from './modules/export/export.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '.env'),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'sqljs',
        autoSave: true,
        location: join(__dirname, '..', configService.get<string>('DATABASE_NAME', 'cafeteria.db')),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true,
      }),
    }),
    AuthModule,
    UsersModule,
    DishesModule,
    DailyMenuModule,
    OrdersModule,
    SubsidyModule,
    MealConfigModule,
    RatingsModule,
    CanteenModule,
    SettlementModule,
    LogsModule,
    ExportModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
