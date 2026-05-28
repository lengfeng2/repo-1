import React, { useEffect, useState, useCallback } from 'react';
import { DatePicker, Table, Button, message, Typography, Card, Space, Tooltip } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import api from '../api';

const { Title } = Typography;

interface DailyBreakdown {
  date: string;
  totalOrders: number;
  totalAmount: number;
  totalSubsidy: number;
}

interface DepartmentStat {
  department: string;
  totalOrders: number;
  totalAmount: number;
  totalSubsidy: number;
  dailyBreakdown?: DailyBreakdown[];
}

const DepartmentStats: React.FC = () => {
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<DepartmentStat[]>([]);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/settlement/department-stats', {
        params: { month: month.format('YYYY-MM') },
      });
      const data = res.data;
      setStats(Array.isArray(data) ? data : data?.data || []);
    } catch {
      message.error('获取部门统计失败');
      setStats([]);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleExport = async () => {
    try {
      const res = await api.get('/export/department-stats', {
        params: { month: month.format('YYYY-MM') },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `部门统计_${month.format('YYYY-MM')}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch {
      message.error('导出失败');
    }
  };

  const dailyColumns: ColumnsType<DailyBreakdown> = [
    { title: '日期', dataIndex: 'date', key: 'date', render: (v: string) => dayjs(v).format('YYYY-MM-DD') },
    { title: '订单数', dataIndex: 'totalOrders', key: 'totalOrders' },
    { title: '总金额', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    { title: '总餐补', dataIndex: 'totalSubsidy', key: 'totalSubsidy', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
  ];

  const columns: ColumnsType<DepartmentStat> = [
    { title: '部门', dataIndex: 'department', key: 'department', sorter: (a, b) => a.department.localeCompare(b.department) },
    { title: '总订单数', dataIndex: 'totalOrders', key: 'totalOrders', sorter: (a, b) => a.totalOrders - b.totalOrders },
    { title: '总金额', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => `¥${(v || 0).toFixed(2)}`, sorter: (a, b) => a.totalAmount - b.totalAmount },
    { title: '总餐补', dataIndex: 'totalSubsidy', key: 'totalSubsidy', render: (v: number) => `¥${(v || 0).toFixed(2)}`, sorter: (a, b) => a.totalSubsidy - b.totalSubsidy },
    {
      title: '自付金额',
      key: 'selfPay',
      render: (_, record) => `¥${Math.max(0, (record.totalAmount || 0) - (record.totalSubsidy || 0)).toFixed(2)}`,
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>部门统计</Title>
        <Space>
          <DatePicker
            picker="month"
            value={month}
            onChange={(val) => val && setMonth(val)}
            allowClear={false}
            style={{ width: 160 }}
          />
          <Tooltip title="导出部门统计数据">
            <Button icon={<DownloadOutlined />} onClick={handleExport}>导出</Button>
          </Tooltip>
        </Space>
      </div>
      <Card>
        <Table
          columns={columns}
          dataSource={stats}
          rowKey="department"
          loading={loading}
          pagination={false}
          locale={{ emptyText: '暂无统计数据' }}
          expandable={{
            expandedRowRender: (record) => {
              const dailyData = record.dailyBreakdown || [];
              return (
                <div style={{ padding: '0 16px' }}>
                  <div style={{ marginBottom: 8, fontWeight: 'bold', color: '#666' }}>
                    {record.department} - 每日明细
                  </div>
                  <Table
                    columns={dailyColumns}
                    dataSource={dailyData}
                    rowKey="date"
                    pagination={false}
                    size="small"
                    locale={{ emptyText: '暂无每日明细' }}
                  />
                </div>
              );
            },
          }}
          summary={(pageData) => {
            let totalOrders = 0;
            let totalAmount = 0;
            let totalSubsidy = 0;
            pageData.forEach((item) => {
              totalOrders += item.totalOrders || 0;
              totalAmount += item.totalAmount || 0;
              totalSubsidy += item.totalSubsidy || 0;
            });
            return (
              <Table.Summary fixed>
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0}><strong>合计</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={1}><strong>{totalOrders}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={2}><strong>¥{totalAmount.toFixed(2)}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={3}><strong>¥{totalSubsidy.toFixed(2)}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={4}><strong>¥{Math.max(0, totalAmount - totalSubsidy).toFixed(2)}</strong></Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            );
          }}
        />
      </Card>
    </div>
  );
};

export default DepartmentStats;
