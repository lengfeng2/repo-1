import React, { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Button, DatePicker, Select, Space, message, Typography, Card, Popconfirm, Tooltip } from 'antd';
import { CloseCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import api from '../api';

const { Title } = Typography;
const { RangePicker } = DatePicker;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

const statusColors: Record<string, string> = {
  ordered: 'blue',
  cancelled: 'default',
};

const statusLabels: Record<string, string> = {
  ordered: '已订餐',
  cancelled: '已取消',
};

interface Order {
  id: number;
  date: string;
  mealType: string;
  items: Array<{
    id: number;
    dishId: number;
    dishName?: string;
    dish?: { name: string };
    quantity: number;
    price: number;
  }>;
  totalPrice: number;
  status: string;
  cancelDeadline?: string;
  createdAt: string;
}

const MyOrders: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [mealTypeFilter, setMealTypeFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<string | undefined>();

  const fetchOrders = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (dateRange) {
        params.startDate = dateRange[0].format('YYYY-MM-DD');
        params.endDate = dateRange[1].format('YYYY-MM-DD');
      }
      if (mealTypeFilter) params.mealType = mealTypeFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/orders/my', { params });
      const data = res.data;
      if (Array.isArray(data)) {
        setOrders(data);
        setPagination({ current: 1, pageSize: 10, total: data.length });
      } else {
        setOrders(data.data || data.items || []);
        setPagination({
          current: data.page || page,
          pageSize: limit,
          total: data.total || 0,
        });
      }
    } catch {
      message.error('获取订单列表失败');
    } finally {
      setLoading(false);
    }
  }, [dateRange, mealTypeFilter, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancel = async (orderId: number) => {
    try {
      await api.put(`/orders/${orderId}/cancel`);
      message.success('取消订单成功');
      fetchOrders(pagination.current, pagination.pageSize);
    } catch (error: any) {
      message.error(error.response?.data?.message || '取消订单失败');
    }
  };

  const isPastCancelDeadline = (order: Order): boolean => {
    if (!order.cancelDeadline) return false;
    const [hours, minutes] = order.cancelDeadline.split(':').map(Number);
    const deadlineTime = dayjs(order.date).hour(hours).minute(minutes).second(0);
    return dayjs().isAfter(deadlineTime);
  };

  const columns: ColumnsType<Order> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD'),
      sorter: (a, b) => dayjs(a.date).unix() - dayjs(b.date).unix(),
    },
    {
      title: '餐次',
      dataIndex: 'mealType',
      key: 'mealType',
      width: 80,
      render: (v: string) => mealTypeLabels[v] || v,
    },
    {
      title: '菜品',
      dataIndex: 'items',
      key: 'items',
      render: (items: Order['items']) =>
        items?.map((item, idx) => (
          <Tag key={idx}>
            {item.dishName || item.dish?.name} x{item.quantity}
          </Tag>
        )) || '-',
    },
    {
      title: '总价',
      dataIndex: 'totalPrice',
      key: 'totalPrice',
      width: 100,
      render: (v: number) => `¥${(v || 0).toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v] || v}</Tag>,
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, record) => {
        if (record.status !== 'ordered') return null;
        const pastDeadline = isPastCancelDeadline(record);
        return (
          <Popconfirm
            title="确认取消该订单？"
            onConfirm={() => handleCancel(record.id)}
            okText="确认"
            cancelText="返回"
            disabled={pastDeadline}
          >
            <Tooltip title={pastDeadline ? '已过取消截止时间' : ''}>
              <Button
                type="link"
                danger
                icon={<CloseCircleOutlined />}
                disabled={pastDeadline}
              >
                取消订单
              </Button>
            </Tooltip>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <div>
      <Title level={4}>我的订餐</Title>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <span>日期范围：</span>
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
            allowClear
          />
          <span>餐次：</span>
          <Select
            placeholder="全部"
            allowClear
            style={{ width: 120 }}
            value={mealTypeFilter}
            onChange={setMealTypeFilter}
          >
            <Select.Option value="breakfast">早餐</Select.Option>
            <Select.Option value="lunch">午餐</Select.Option>
            <Select.Option value="dinner">晚餐</Select.Option>
          </Select>
          <span>状态：</span>
          <Select
            placeholder="全部"
            allowClear
            style={{ width: 120 }}
            value={statusFilter}
            onChange={setStatusFilter}
          >
            <Select.Option value="ordered">已订餐</Select.Option>
            <Select.Option value="cancelled">已取消</Select.Option>
          </Select>
        </Space>
      </Card>
      <Table
        columns={columns}
        dataSource={orders}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => fetchOrders(page, pageSize),
        }}
      />
    </div>
  );
};

export default MyOrders;
