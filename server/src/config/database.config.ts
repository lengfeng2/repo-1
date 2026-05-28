import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const getDatabaseConfig = (database: string = 'cafeteria.db'): TypeOrmModuleOptions => ({
  type: 'sqljs',
  autoSave: true,
  location: database,
  entities: [__dirname + '/../entities/*.entity{.ts,.js}'],
  synchronize: true,
} as any);
