import React, { useEffect, useState, useCallback } from 'react';
import { DatePicker, Tabs, Card, Row, Col, Button, Tag, Spin, Typography, Tooltip, Empty, message } from 'antd';
import { ShoppingCartOutlined, ClockCircleOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import OrderModal from '../components/OrderModal';

const { Title, Text } = Typography;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

const categoryColors: Record<string, string> = {
  '荤菜': 'red',
  '素菜': 'green',
  '汤类': 'blue',
  '主食': 'gold',
};

interface Dish {
  id: number;
  name: string;
  category: string;
  price: number;
  imageUrl?: string;
  description?: string;
}

interface DailyMenuItem {
  id: number;
  date: string;
  mealType: string;
  dishId: number;
  maxOrders: number;
  currentOrders: number;
  isAvailable: boolean;
  dish?: Dish;
}

interface MealConfig {
  mealType: string;
  orderDeadline: string;
}

const DailyMenu: React.FC = () => {
  const { user } = useAuth();
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [menus, setMenus] = useState<DailyMenuItem[]>([]);
  const [mealConfigs, setMealConfigs] = useState<MealConfig[]>([]);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<Dish | undefined>();
  const [selectedMealType, setSelectedMealType] = useState<string>('lunch');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [menusRes, configsRes] = await Promise.allSettled([
        api.get('/daily-menus', {
          params: { date: date.format('YYYY-MM-DD') },
        }),
        api.get('/meal-configs'),
      ]);
      const menusData = menusRes.status === 'fulfilled' ? menusRes.value.data : [];
      const configsData = configsRes.status === 'fulfilled' ? configsRes.value.data : [];
      setMenus(Array.isArray(menusData) ? menusData : []);
      setMealConfigs(Array.isArray(configsData) ? configsData : []);
    } catch {
      message.error('获取菜单失败');
      setMenus([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isPastDeadline = (deadline?: string): boolean => {
    if (!deadline) return false;
    const [hours, minutes] = deadline.split(':').map(Number);
    const deadlineTime = dayjs(date).hour(hours).minute(minutes).second(0);
    return dayjs().isAfter(deadlineTime);
  };

  const getDeadline = (mealType: string): string | undefined => {
    const config = mealConfigs.find((c) => c.mealType === mealType);
    return config?.orderDeadline;
  };

  const handleOrder = (dish: Dish, mealType: string) => {
    if (user?.role !== 'employee') {
      message.warning('仅员工可以订餐');
      return;
    }
    setSelectedDish(dish);
    setSelectedMealType(mealType);
    setOrderModalOpen(true);
  };

  const renderDishGrid = (mealType: string, items: DailyMenuItem[], deadline?: string) => {
    const pastDeadline = isPastDeadline(deadline);
    const isEmployee = user?.role === 'employee';
    const dishes = items.map((m) => m.dish).filter(Boolean) as Dish[];
    const remainingMap = new Map<number, number>();
    items.forEach((m) => {
      if (m.dish) {
        remainingMap.set(m.dish.id, (m.maxOrders || 0) - (m.currentOrders || 0));
      }
    });

    return (
      <div>
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <ClockCircleOutlined style={{ color: pastDeadline ? '#ff4d4f' : '#52c41a' }} />
          <Text type={pastDeadline ? 'danger' : 'success'}>
            {mealTypeLabels[mealType]}截止时间: {deadline || '未设置'}
            {pastDeadline && ' (已过截止时间)'}
          </Text>
        </div>
        {dishes.length === 0 ? (
          <Empty description="暂无菜品" />
        ) : (
          <Row gutter={[16, 16]}>
            {dishes.map((dish) => (
              <Col xs={24} sm={12} md={8} lg={6} key={dish.id}>
                <Card
                  hoverable
                  cover={
                    dish.imageUrl ? (
                      <img
                        alt={dish.name}
                        src={dish.imageUrl}
                        style={{ height: 160, objectFit: 'cover' }}
                        onError={(e: any) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div style={{
                        height: 120,
                        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#999',
                        fontSize: 24,
                      }}>
                        🍽️
                      </div>
                    )
                  }
                  actions={
                    isEmployee
                      ? [
                          pastDeadline ? (
                            <Tooltip title="已过订餐截止时间" key="order">
                              <Button type="primary" disabled icon={<ShoppingCartOutlined />}>
                                订餐
                              </Button>
                            </Tooltip>
                          ) : (
                            <Button
                              type="primary"
                              icon={<ShoppingCartOutlined />}
                              onClick={() => handleOrder(dish, mealType)}
                              key="order"
                            >
                              订餐
                            </Button>
                          ),
                        ]
                      : undefined
                  }
                >
                  <Card.Meta
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{dish.name}</span>
                        <Tag color={categoryColors[dish.category] || 'default'}>{dish.category}</Tag>
                      </div>
                    }
                    description={
                      <div>
                        <div style={{ color: '#f5222d', fontSize: 18, fontWeight: 'bold', marginBottom: 4 }}>
                          ¥{dish.price.toFixed(2)}
                        </div>
                        {dish.description && (
                          <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>{dish.description}</div>
                        )}
                        {remainingMap.has(dish.id) && (
                          <div style={{
                            color: (remainingMap.get(dish.id) || 0) <= 5 ? '#ff4d4f' : '#52c41a',
                            fontSize: 12,
                          }}>
                            剩余: {remainingMap.get(dish.id)} 份
                          </div>
                        )}
                      </div>
                    }
                  />
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>
    );
  };

  const tabItems = ['breakfast', 'lunch', 'dinner'].map((mealType) => {
    const menuItems = menus.filter((m) => m.mealType === mealType);
    const dishes = menuItems.map((m) => m.dish).filter(Boolean);
    return {
      key: mealType,
      label: (
        <span>
          {mealTypeLabels[mealType]}
          {dishes.length > 0 && <Tag color="blue" style={{ marginLeft: 8 }}>{dishes.length}</Tag>}
        </span>
      ),
      children: renderDishGrid(mealType, menuItems, getDeadline(mealType)),
    };
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>每日菜单</Title>
        <DatePicker
          value={date}
          onChange={(val) => val && setDate(val)}
          allowClear={false}
          style={{ width: 200 }}
        />
      </div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      ) : (
        <Tabs defaultActiveKey="lunch" items={tabItems} size="large" />
      )}
      <OrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        onSuccess={fetchData}
        dish={selectedDish}
        mealType={selectedMealType}
        date={date.format('YYYY-MM-DD')}
      />
    </div>
  );
};

export default DailyMenu;
