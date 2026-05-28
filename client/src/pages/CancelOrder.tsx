import React, { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Button, message, Typography, Card, Popconfirm, Tooltip, Space } from 'antd';
import { CloseCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import api from '../api';

const { Title, Text } = Typography;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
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

const CancelOrder: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  const fetchOrders = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const res = await api.get('/orders/my', {
        params: { page, limit, status: 'ordered' },
      });
      const data = res.data;
      if (Array.isArray(data)) {
        setOrders(data.filter((o: Order) => o.status === 'ordered'));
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
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancel = async (orderId: number) => {
    try {
      await api.put(`/orders/${orderId}/cancel`);
      message.success('退餐成功');
      fetchOrders(pagination.current, pagination.pageSize);
    } catch (error: any) {
      message.error(error.response?.data?.message || '退餐失败');
    }
  };

  const getDeadlineInfo = (order: Order): { text: string; expired: boolean } => {
    if (!order.cancelDeadline) return { text: '无截止时间', expired: false };
    const [hours, minutes] = order.cancelDeadline.split(':').map(Number);
    const deadlineTime = dayjs(order.date).hour(hours).minute(minutes).second(0);
    const now = dayjs();
    if (now.isAfter(deadlineTime)) {
      return { text: '已过截止时间', expired: true };
    }
    const diff = deadlineTime.diff(now, 'minute');
    if (diff < 60) {
      return { text: `剩余 ${diff} 分钟`, expired: false };
    }
    const hoursLeft = Math.floor(diff / 60);
    const minsLeft = diff % 60;
    return { text: `剩余 ${hoursLeft}小时${minsLeft}分钟`, expired: false };
  };

  const columns: ColumnsType<Order> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD'),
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
      title: '退餐截止',
      key: 'deadline',
      width: 150,
      render: (_, record) => {
        const info = getDeadlineInfo(record);
        return (
          <Space>
            <ClockCircleOutlined style={{ color: info.expired ? '#ff4d4f' : '#52c41a' }} />
            <Text type={info.expired ? 'danger' : 'success'}>{info.text}</Text>
          </Space>
        );
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, record) => {
        const info = getDeadlineInfo(record);
        return (
          <Popconfirm
            title="确认退餐？"
            description="退餐后将退还相应餐补金额"
            onConfirm={() => handleCancel(record.id)}
            okText="确认退餐"
            cancelText="返回"
            disabled={info.expired}
          >
            <Tooltip title={info.expired ? '已过退餐截止时间' : ''}>
              <Button
                type="link"
                danger
                icon={<CloseCircleOutlined />}
                disabled={info.expired}
              >
                退餐
              </Button>
            </Tooltip>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <div>
      <Title level={4}>退餐管理</Title>
      <Card style={{ marginBottom: 16 }}>
        <Text type="secondary">
          以下为您当前有效的订餐记录。如需退餐，请在截止时间前操作。退餐后相应餐补将退回您的账户。
        </Text>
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
        locale={{ emptyText: '暂无可退订的订单' }}
      />
    </div>
  );
};

export default CancelOrder;
