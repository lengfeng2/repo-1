import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { Order } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { Settlement } from '../../entities/settlement.entity';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { User } from '../../entities/user.entity';

@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Settlement)
    private settlementRepository: Repository<Settlement>,
    @InjectRepository(SubsidyAccount)
    private subsidyAccountRepository: Repository<SubsidyAccount>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async exportDailyReport(date: string, res: Response) {
    const orders = await this.orderRepository.find({
      where: { date, status: 'ordered' },
      relations: ['items', 'user'],
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Daily Report');

    sheet.columns = [
      { header: 'Meal Type', key: 'mealType', width: 15 },
      { header: 'Dish Name', key: 'dishName', width: 25 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Price', key: 'price', width: 12 },
      { header: 'Total', key: 'total', width: 12 },
    ];

    // Add title row
    sheet.spliceRows(1, 0, [`Daily Report - ${date}`]);
    sheet.mergeCells('A1:E1');
    sheet.getRow(1).font = { bold: true, size: 14 };
    sheet.getRow(1).alignment = { horizontal: 'center' };

    // Set actual headers at row 2
    sheet.getRow(2).values = ['Meal Type', 'Dish Name', 'Quantity', 'Price', 'Total'];
    sheet.getRow(2).font = { bold: true };

    // Group by meal type
    const mealGroups = {};
    for (const order of orders) {
      if (!mealGroups[order.mealType]) {
        mealGroups[order.mealType] = [];
      }
      mealGroups[order.mealType].push(...order.items);
    }

    let rowNum = 3;
    for (const [mealType, items] of Object.entries(mealGroups) as [string, any[]][]) {
      const dishMap = new Map<string, { quantity: number; price: number }>();
      for (const item of items) {
        const key = item.dishName;
        if (!dishMap.has(key)) {
          dishMap.set(key, { quantity: 0, price: item.price });
        }
        const entry = dishMap.get(key);
        entry.quantity += item.quantity;
      }

      for (const [dishName, data] of dishMap) {
        sheet.getRow(rowNum).values = [
          mealType,
          dishName,
          data.quantity,
          data.price,
          data.quantity * data.price,
        ];
        rowNum++;
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=daily-report-${date}.xlsx`);
    res.send(buffer);
  }

  async exportMonthlySettlement(month: string, res: Response) {
    const settlements = await this.settlementRepository.find({
      where: { month },
      order: { department: 'ASC' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Monthly Settlement');

    sheet.columns = [
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Total Orders', key: 'totalOrders', width: 15 },
      { header: 'Total Amount', key: 'totalAmount', width: 15 },
      { header: 'Total Subsidy', key: 'totalSubsidy', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
    ];

    sheet.spliceRows(1, 0, [`Monthly Settlement - ${month}`]);
    sheet.mergeCells('A1:E1');
    sheet.getRow(1).font = { bold: true, size: 14 };
    sheet.getRow(1).alignment = { horizontal: 'center' };

    sheet.getRow(2).values = ['Department', 'Total Orders', 'Total Amount', 'Total Subsidy', 'Status'];
    sheet.getRow(2).font = { bold: true };

    settlements.forEach((s, idx) => {
      sheet.getRow(idx + 3).values = [
        s.department,
        s.totalOrders,
        s.totalAmount,
        s.totalSubsidy,
        s.status,
      ];
    });

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=settlement-${month}.xlsx`);
    res.send(buffer);
  }

  async exportDepartmentStats(month: string, res: Response) {
    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    const accounts = await this.subsidyAccountRepository.find({
      relations: ['user'],
    });

    const orders = await this.orderRepository.createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .where('order.date >= :startDate', { startDate })
      .andWhere('order.date <= :endDate', { endDate })
      .andWhere('order.status = :status', { status: 'ordered' })
      .getMany();

    const deptMap = new Map<string, {
      department: string;
      employeeCount: number;
      orderCount: number;
      totalAmount: number;
      totalSubsidy: number;
    }>();

    for (const account of accounts) {
      if (!account.user) continue;
      const dept = account.user.department || '未分配';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          employeeCount: 0,
          orderCount: 0,
          totalAmount: 0,
          totalSubsidy: 0,
        });
      }
      deptMap.get(dept).employeeCount += 1;
    }

    for (const order of orders) {
      const dept = order.user?.department || '未分配';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          employeeCount: 0,
          orderCount: 0,
          totalAmount: 0,
          totalSubsidy: 0,
        });
      }
      const data = deptMap.get(dept);
      data.orderCount += 1;
      data.totalAmount += order.totalPrice;
      data.totalSubsidy += order.subsidyDeducted;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Department Stats');

    sheet.spliceRows(1, 0, [`Department Statistics - ${month}`]);
    sheet.mergeCells('A1:F1');
    sheet.getRow(1).font = { bold: true, size: 14 };
    sheet.getRow(1).alignment = { horizontal: 'center' };

    sheet.getRow(2).values = ['Department', 'Employee Count', 'Order Count', 'Total Amount', 'Total Subsidy', 'Avg per Order'];
    sheet.getRow(2).font = { bold: true };

    let rowNum = 3;
    for (const [__, data] of Array.from(deptMap.entries())) {
      sheet.getRow(rowNum).values = [
        data.department,
        data.employeeCount,
        data.orderCount,
        data.totalAmount,
        data.totalSubsidy,
        data.orderCount > 0 ? Math.round((data.totalAmount / data.orderCount) * 100) / 100 : 0,
      ];
      rowNum++;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=dept-stats-${month}.xlsx`);
    res.send(buffer);
  }
}
