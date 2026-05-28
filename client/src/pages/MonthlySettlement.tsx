import React, { useEffect, useState, useCallback } from 'react';
import {
  DatePicker, Table, Tag, Button, Space, message, Typography, Card, Popconfirm, Tooltip,
} from 'antd';
import {
  PlusOutlined, CheckOutlined, DollarOutlined, DownloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import api from '../api';

const { Title } = Typography;

const statusColors: Record<string, string> = {
  pending: 'orange',
  approved: 'blue',
  paid: 'green',
};

const statusLabels: Record<string, string> = {
  pending: '待审批',
  approved: '已审批',
  paid: '已支付',
};

interface Settlement {
  id: number;
  month: string;
  department: string;
  totalOrders: number;
  totalAmount: number;
  totalSubsidy: number;
  status: string;
}

const MonthlySettlement: React.FC = () => {
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [generating, setGenerating] = useState(false);

  const fetchSettlements = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const res = await api.get('/settlement/monthly', {
        params: { month: month.format('YYYY-MM') },
      });
      const data = res.data;
      if (Array.isArray(data)) {
        setSettlements(data);
        setPagination({ current: 1, pageSize: 10, total: data.length });
      } else {
        const items = data.data || data.items || [];
        setSettlements(items);
        setPagination({
          current: page,
          pageSize: limit,
          total: items.length,
        });
      }
    } catch {
      message.error('获取结算数据失败');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await api.post('/settlement/generate', null, {
        params: { month: month.format('YYYY-MM') },
      });
      message.success('结算生成成功');
      fetchSettlements();
    } catch (error: any) {
      message.error(error.response?.data?.message || '生成结算失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await api.put(`/settlement/${id}/approve`);
      message.success('审批通过');
      fetchSettlements(pagination.current, pagination.pageSize);
    } catch (error: any) {
      message.error(error.response?.data?.message || '审批失败');
    }
  };

  const handleMarkPaid = async (id: number) => {
    try {
      await api.put(`/settlement/${id}/pay`);
      message.success('已标记为已支付');
      fetchSettlements(pagination.current, pagination.pageSize);
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/export/monthly-settlement', {
        params: { month: month.format('YYYY-MM') },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `月度结算_${month.format('YYYY-MM')}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch {
      message.error('导出失败');
    }
  };

  const columns: ColumnsType<Settlement> = [
    { title: '月份', dataIndex: 'month', key: 'month', width: 100 },
    { title: '部门', dataIndex: 'department', key: 'department' },
    { title: '总订单数', dataIndex: 'totalOrders', key: 'totalOrders', width: 100 },
    { title: '总金额', dataIndex: 'totalAmount', key: 'totalAmount', width: 120, render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    { title: '总餐补', dataIndex: 'totalSubsidy', key: 'totalSubsidy', width: 120, render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v] || v}</Tag>,
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space>
          {record.status === 'pending' && (
            <Popconfirm title="确认审批通过？" onConfirm={() => handleApprove(record.id)} okText="确认" cancelText="取消">
              <Button type="link" icon={<CheckOutlined />}>审批</Button>
            </Popconfirm>
          )}
          {record.status === 'approved' && (
            <Popconfirm title="确认标记为已支付？" onConfirm={() => handleMarkPaid(record.id)} okText="确认" cancelText="取消">
              <Button type="link" icon={<DollarOutlined />} style={{ color: '#52c41a' }}>标记支付</Button>
            </Popconfirm>
          )}
          {record.status === 'paid' && (
            <Tag color="green">已完成</Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <Title level={4} style={{ margin: 0 }}>月度结算</Title>
        <Space>
          <DatePicker
            picker="month"
            value={month}
            onChange={(val) => val && setMonth(val)}
            allowClear={false}
            style={{ width: 160 }}
          />
          <Button type="primary" icon={<PlusOutlined />} loading={generating} onClick={handleGenerate}>
            生成结算
          </Button>
          <Tooltip title="导出当前月份结算数据">
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              导出
            </Button>
          </Tooltip>
        </Space>
      </div>
      <Card>
        <Table
          columns={columns}
          dataSource={settlements}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => fetchSettlements(page, pageSize),
          }}
          locale={{ emptyText: '暂无结算数据，请点击"生成结算"' }}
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
                  <Table.Summary.Cell index={1} />
                  <Table.Summary.Cell index={2}><strong>{totalOrders}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={3}><strong>¥{totalAmount.toFixed(2)}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={4}><strong>¥{totalSubsidy.toFixed(2)}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={5} />
                  <Table.Summary.Cell index={6} />
                </Table.Summary.Row>
              </Table.Summary>
            );
          }}
        />
      </Card>
    </div>
  );
};

export default MonthlySettlement;
