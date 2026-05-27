import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { Dish } from './entities/dish.entity';
import { DailyMenu } from './entities/daily-menu.entity';
import { MealConfig } from './entities/meal-config.entity';
import { SubsidyAccount } from './entities/subsidy-account.entity';

const dataSource = new DataSource({
  type: 'sqljs',
  autoSave: true,
  location: join(__dirname, '..', 'cafeteria.db'),
  entities: [__dirname + '/entities/*.entity{.ts,.js}'],
  synchronize: true,
});

async function seed() {
  await dataSource.initialize();
  console.log('Database connected for seeding...');

  const userRepo = dataSource.getRepository(User);
  const dishRepo = dataSource.getRepository(Dish);
  const menuRepo = dataSource.getRepository(DailyMenu);
  const configRepo = dataSource.getRepository(MealConfig);
  const accountRepo = dataSource.getRepository(SubsidyAccount);

  // 1. Create default meal configs
  const mealConfigs = [
    { mealType: 'breakfast', orderDeadline: '09:30', cancelDeadline: '09:30', subsidyAmount: 10, isActive: true },
    { mealType: 'lunch', orderDeadline: '11:30', cancelDeadline: '11:30', subsidyAmount: 15, isActive: true },
    { mealType: 'dinner', orderDeadline: '18:30', cancelDeadline: '18:30', subsidyAmount: 12, isActive: true },
  ];

  for (const config of mealConfigs) {
    const existing = await configRepo.findOne({ where: { mealType: config.mealType } });
    if (!existing) {
      await configRepo.save(configRepo.create(config));
      console.log(`Created meal config: ${config.mealType}`);
    } else {
      // Update existing configs with new deadlines
      existing.orderDeadline = config.orderDeadline;
      existing.cancelDeadline = config.cancelDeadline;
      await configRepo.save(existing);
      console.log(`Updated meal config: ${config.mealType} (deadline: ${config.orderDeadline})`);
    }
  }

  // 2. Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  let admin = await userRepo.findOne({ where: { username: 'admin' } });
  if (!admin) {
    admin = await userRepo.save(userRepo.create({
      username: 'admin',
      password: adminPassword,
      name: '系统管理员',
      employeeNo: 'EMP001',
      role: 'admin',
      department: '管理部',
      phone: '13800000001',
      isActive: true,
    }));
    console.log('Created admin user');
  }

  // 3. Create canteen admin
  const canteenPassword = await bcrypt.hash('canteen123', 10);
  let canteenAdmin = await userRepo.findOne({ where: { username: 'canteen' } });
  if (!canteenAdmin) {
    canteenAdmin = await userRepo.save(userRepo.create({
      username: 'canteen',
      password: canteenPassword,
      name: '食堂管理员',
      employeeNo: 'EMP002',
      role: 'canteen_admin',
      department: '后勤部',
      phone: '13800000002',
      isActive: true,
    }));
    console.log('Created canteen admin user');
  }

  // 4. Create 5 sample employees
  const departments = ['技术部', '市场部', '财务部', '人事部', '行政部'];
  const employeePassword = await bcrypt.hash('123456', 10);
  const employees: User[] = [];

  for (let i = 0; i < 5; i++) {
    const empNo = `EMP${String(i + 3).padStart(3, '0')}`;
    let emp = await userRepo.findOne({ where: { employeeNo: empNo } });
    if (!emp) {
      emp = await userRepo.save(userRepo.create({
        username: `employee${i + 1}`,
        password: employeePassword,
        name: `员工${i + 1}`,
        employeeNo: empNo,
        role: 'employee',
        department: departments[i],
        phone: `1380000000${i + 3}`,
        isActive: true,
      }));
      console.log(`Created employee: ${emp.name} (${departments[i]})`);
    }
    employees.push(emp);
  }

  // 5. Create 10 sample dishes
  const dishes = [
    { name: '红烧肉', category: '荤菜', price: 18, description: '经典红烧肉，肥而不腻', isAvailable: true },
    { name: '宫保鸡丁', category: '荤菜', price: 16, description: '微辣宫保鸡丁', isAvailable: true },
    { name: '清蒸鲈鱼', category: '荤菜', price: 22, description: '新鲜鲈鱼清蒸', isAvailable: true },
    { name: '糖醋排骨', category: '荤菜', price: 20, description: '酸甜可口糖醋排骨', isAvailable: true },
    { name: '麻婆豆腐', category: '素菜', price: 10, description: '麻辣鲜香麻婆豆腐', isAvailable: true },
    { name: '清炒时蔬', category: '素菜', price: 8, description: '当季新鲜蔬菜', isAvailable: true },
    { name: '醋溜白菜', category: '素菜', price: 8, description: '酸辣爽脆', isAvailable: true },
    { name: '番茄蛋汤', category: '汤类', price: 6, description: '番茄鸡蛋汤', isAvailable: true },
    { name: '紫菜蛋花汤', category: '汤类', price: 5, description: '紫菜蛋花汤', isAvailable: true },
    { name: '米饭', category: '主食', price: 2, description: '优质大米', isAvailable: true },
  ];

  const savedDishes: Dish[] = [];
  for (const dish of dishes) {
    const existing = await dishRepo.findOne({ where: { name: dish.name } });
    if (!existing) {
      const saved = await dishRepo.save(dishRepo.create(dish));
      savedDishes.push(saved);
      console.log(`Created dish: ${dish.name}`);
    } else {
      savedDishes.push(existing);
    }
  }

  // 6. Create subsidy accounts for all users
  const allUsers = await userRepo.find();
  for (const user of allUsers) {
    const existing = await accountRepo.findOne({ where: { userId: user.id } });
    if (!existing) {
      const allowanceMap: Record<string, number> = { admin: 500, canteen_admin: 400, employee: 300 };
      const allowance = allowanceMap[user.role] || 300;
      await accountRepo.save(accountRepo.create({
        userId: user.id,
        balance: allowance,
        monthlyAllowance: allowance,
      }));
      console.log(`Created subsidy account for: ${user.name} (balance: ${allowance})`);
    } else {
      // Update existing accounts with zero balance
      if (existing.balance === 0) {
        const allowanceMap: Record<string, number> = { admin: 500, canteen_admin: 400, employee: 300 };
        const allowance = allowanceMap[user.role] || 300;
        existing.balance = allowance;
        await accountRepo.save(existing);
        console.log(`Updated subsidy balance for: ${user.name} (balance: ${allowance})`);
      }
    }
  }

  // 7. Create sample daily menus for today (delete existing and recreate)
  const today = new Date().toISOString().split('T')[0];
  const mealTypes = ['breakfast', 'lunch', 'dinner'];

  // Delete existing daily menus for today
  await menuRepo.delete({ date: today });
  console.log(`Deleted existing daily menus for ${today}`);

  for (const mealType of mealTypes) {
    // Assign some dishes to each meal
    let dishIndices: number[];
    if (mealType === 'breakfast') {
      dishIndices = [9]; // 米饭 (as a simple breakfast placeholder)
    } else if (mealType === 'lunch') {
      dishIndices = [0, 1, 2, 4, 5, 7, 9]; // 荤菜 + 素菜 + 汤 + 主食
    } else {
      dishIndices = [3, 6, 8, 9]; // 排骨 + 白菜 + 紫菜汤 + 米饭
    }

    for (const idx of dishIndices) {
      if (savedDishes[idx]) {
        await menuRepo.save(menuRepo.create({
          date: today,
          mealType,
          dishId: savedDishes[idx].id,
          maxOrders: 50,
          currentOrders: 0,
          isAvailable: true,
        }));
      }
    }
    console.log(`Created daily menus for ${mealType} on ${today}`);
  }

  console.log('\nSeeding completed successfully!');
  console.log('\nDefault credentials:');
  console.log('  Admin: admin / admin123');
  console.log('  Canteen Admin: canteen / canteen123');
  console.log('  Employees: employee1~5 / 123456');

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
