import React, { useEffect, useState, useCallback } from 'react';
import { Card, Button, Rate, Input, message, Typography, Tag, Tabs, Spin, Empty, Divider, Space } from 'antd';
import { StarOutlined, CheckCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

interface OrderItem {
  id: number;
  dishId: number;
  dishName?: string;
  dish?: { name: string };
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  date: string;
  mealType: string;
  items: OrderItem[];
  totalPrice: number;
  status: string;
  createdAt: string;
  rating?: {
    score: number;
    comment?: string;
    createdAt: string;
  };
}

interface RatingFormData {
  score: number;
  comment: string;
}

const Ratings: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [unratedOrders, setUnratedOrders] = useState<Order[]>([]);
  const [ratedOrders, setRatedOrders] = useState<Order[]>([]);
  const [ratingForms, setRatingForms] = useState<Record<number, RatingFormData>>({});
  const [submittingIds, setSubmittingIds] = useState<Set<number>>(new Set());

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [unratedRes, ratedRes] = await Promise.allSettled([
        api.get('/ratings/unrated'),
        api.get('/ratings/my-ratings'),
      ]);
      const unrated = unratedRes.status === 'fulfilled' ? unratedRes.value.data : [];
      const rated = ratedRes.status === 'fulfilled' ? ratedRes.value.data : [];
      setUnratedOrders(Array.isArray(unrated) ? unrated : unrated?.data || unrated?.items || []);
      setRatedOrders(Array.isArray(rated) ? rated : rated?.data || rated?.items || []);

      // Initialize rating forms
      const forms: Record<number, RatingFormData> = {};
      (Array.isArray(unrated) ? unrated : unrated?.data || unrated?.items || []).forEach((o: Order) => {
        forms[o.id] = { score: 5, comment: '' };
      });
      setRatingForms(forms);
    } catch {
      console.error('获取评价数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateRatingForm = (orderId: number, field: keyof RatingFormData, value: any) => {
    setRatingForms((prev) => ({
      ...prev,
      [orderId]: { ...prev[orderId], [field]: value },
    }));
  };

  const handleSubmitRating = async (orderId: number) => {
    const form = ratingForms[orderId];
    if (!form || !form.score) {
      message.warning('请选择评分');
      return;
    }
    setSubmittingIds((prev) => new Set(prev).add(orderId));
    try {
      await api.post('/ratings', {
        orderId: orderId,
        score: form.score,
        comment: form.comment,
      });
      message.success('评价提交成功');
      fetchOrders();
    } catch (error: any) {
      message.error(error.response?.data?.message || '提交评价失败');
    } finally {
      setSubmittingIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  const renderOrderCard = (order: Order, showRating: boolean) => {
    const form = ratingForms[order.id] || { score: 5, comment: '' };
    const isSubmitting = submittingIds.has(order.id);

    return (
      <Card
        key={order.id}
        style={{ marginBottom: 16 }}
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Space>
              <Tag color="blue">{dayjs(order.date).format('YYYY-MM-DD')}</Tag>
              <Tag>{mealTypeLabels[order.mealType] || order.mealType}</Tag>
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(order.createdAt).format('YYYY-MM-DD HH:mm')}
            </Text>
          </div>
        }
      >
        <div style={{ marginBottom: 12 }}>
          <Text strong>菜品：</Text>
          {order.items?.map((item, idx) => (
            <Tag key={idx} style={{ margin: '2px 4px' }}>
              {item.dishName || item.dish?.name} x{item.quantity}
            </Tag>
          ))}
          <span style={{ marginLeft: 12, color: '#f5222d', fontWeight: 'bold' }}>
            ¥{(order.totalPrice || 0).toFixed(2)}
          </span>
        </div>
        {showRating ? (
          <div>
            <Divider style={{ margin: '8px 0' }} />
            <div style={{ marginBottom: 12 }}>
              <Text strong>评分：</Text>
              <Rate
                value={form.score}
                onChange={(val) => updateRatingForm(order.id, 'score', val)}
                style={{ marginLeft: 8 }}
              />
              <Text type="secondary" style={{ marginLeft: 8 }}>{form.score} 星</Text>
            </div>
            <div style={{ marginBottom: 12 }}>
              <Text strong>评价：</Text>
              <TextArea
                rows={3}
                value={form.comment}
                onChange={(e) => updateRatingForm(order.id, 'comment', e.target.value)}
                placeholder="请输入您的评价（选填）"
                style={{ marginTop: 8 }}
                maxLength={500}
                showCount
              />
            </div>
            <Button
              type="primary"
              icon={<StarOutlined />}
              loading={isSubmitting}
              onClick={() => handleSubmitRating(order.id)}
            >
              提交评价
            </Button>
          </div>
        ) : (
          order.rating && (
            <div style={{ background: '#f6ffed', padding: 12, borderRadius: 6, border: '1px solid #b7eb8f' }}>
              <div style={{ marginBottom: 4 }}>
                <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />
                <Text strong>已评价</Text>
                <Rate disabled value={order.rating.score} style={{ marginLeft: 8 }} />
                <Text type="secondary" style={{ marginLeft: 8 }}>{order.rating.score} 星</Text>
              </div>
              {order.rating.comment && (
                <Paragraph style={{ margin: '8px 0 0', color: '#666' }}>
                  {order.rating.comment}
                </Paragraph>
              )}
              <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                {dayjs(order.rating.createdAt).format('YYYY-MM-DD HH:mm')}
              </div>
            </div>
          )
        )}
      </Card>
    );
  };

  const tabItems = [
    {
      key: 'unrated',
      label: (
        <span>
          待评价
          {unratedOrders.length > 0 && <Tag color="orange" style={{ marginLeft: 8 }}>{unratedOrders.length}</Tag>}
        </span>
      ),
      children: loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      ) : unratedOrders.length === 0 ? (
        <Empty description="暂无待评价的订单" />
      ) : (
        unratedOrders.map((order) => renderOrderCard(order, true))
      ),
    },
    {
      key: 'rated',
      label: (
        <span>
          已评价
          {ratedOrders.length > 0 && <Tag color="green" style={{ marginLeft: 8 }}>{ratedOrders.length}</Tag>}
        </span>
      ),
      children: loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      ) : ratedOrders.length === 0 ? (
        <Empty description="暂无已评价的订单" />
      ) : (
        ratedOrders.map((order) => renderOrderCard(order, false))
      ),
    },
  ];

  return (
    <div>
      <Title level={4}>菜品评价</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        您的评价将帮助我们改进菜品质量和服务水平
      </Text>
      <Tabs defaultActiveKey="unrated" items={tabItems} size="large" />
    </div>
  );
};

export default Ratings;
