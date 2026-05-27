import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Spin, message, Typography, Divider } from 'antd';
import {
  ShoppingCartOutlined,
  WalletOutlined,
  TeamOutlined,
  CoffeeOutlined,
  SunOutlined,
  MoonOutlined,
  AlertOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import dayjs from 'dayjs';

const { Title } = Typography;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

const mealIcons: Record<string, React.ReactNode> = {
  breakfast: <CoffeeOutlined />,
  lunch: <SunOutlined />,
  dinner: <MoonOutlined />,
};

const statusColors: Record<string, string> = {
  ordered: 'blue',
  cancelled: 'default',
};

const statusLabels: Record<string, string> = {
  ordered: '已订餐',
  cancelled: '已取消',
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [employeeData, setEmployeeData] = useState<any>({});
  const [canteenData, setCanteenData] = useState<any>({});
  const [adminData, setAdminData] = useState<any>({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (user?.role === 'employee') {
        const [menusRes, subsidyRes, ordersRes] = await Promise.allSettled([
          api.get('/daily-menus', { params: { date: dayjs().format('YYYY-MM-DD') } }),
          api.get('/subsidy/account'),
          api.get('/orders/my', { params: { page: 1, limit: 5 } }),
        ]);
        setEmployeeData({
          menus: menusRes.status === 'fulfilled' ? menusRes.value.data : [],
          subsidy: subsidyRes.status === 'fulfilled' ? subsidyRes.value.data : null,
          orders: ordersRes.status === 'fulfilled' ? (ordersRes.value.data?.items || ordersRes.value.data || []) : [],
        });
      } else if (user?.role === 'canteen_admin') {
        const [prepRes] = await Promise.allSettled([
          api.get('/canteen/prep-summary', { params: { date: dayjs().format('YYYY-MM-DD') } }),
        ]);
        setCanteenData({
          prepSummary: prepRes.status === 'fulfilled' ? prepRes.value.data : null,
        });
      } else if (user?.role === 'admin') {
        const [settlementRes] = await Promise.allSettled([
          api.get('/settlement/monthly', { params: { month: dayjs().format('YYYY-MM') } }),
        ]);
        setAdminData({
          settlements: settlementRes.status === 'fulfilled' ? (settlementRes.value.data || []) : [],
        });
      }
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (user?.role === 'employee') {
    const { menus = [], subsidy, orders = [] } = employeeData;
    const orderColumns = [
      { title: '日期', dataIndex: 'date', key: 'date', render: (v: string) => dayjs(v).format('YYYY-MM-DD') },
      { title: '餐次', dataIndex: 'mealType', key: 'mealType', render: (v: string) => mealTypeLabels[v] || v },
      {
        title: '菜品',
        dataIndex: 'items',
        key: 'items',
        render: (items: any[]) => items?.map((item: any) => `${item.dishName || item.dish?.name} x${item.quantity}`).join(', ') || '-',
      },
      { title: '总价', dataIndex: 'totalPrice', key: 'totalPrice', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
      {
        title: '状态',
        dataIndex: 'status',
        key: 'status',
        render: (v: string) => <Tag color={statusColors[v]}>{statusLabels[v] || v}</Tag>,
      },
    ];

    return (
      <div>
        <Title level={4}>首页看板</Title>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={8}>
            <Card>
              <Statistic
                title="餐补余额"
                value={subsidy?.balance ?? 0}
                precision={2}
                prefix={<><WalletOutlined /> ¥</>}
                valueStyle={{ color: (subsidy?.balance ?? 0) < 50 ? '#cf1322' : '#3f8600' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card>
              <Statistic
                title="月度餐补"
                value={subsidy?.monthlyAllowance ?? 0}
                precision={2}
                prefix="¥"
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card>
              <Statistic
                title="今日订单"
                value={orders?.filter((o: any) => dayjs(o.date).isSame(dayjs(), 'day'))?.length ?? 0}
                prefix={<ShoppingCartOutlined />}
              />
            </Card>
          </Col>
        </Row>
        <Divider orientation="left">今日菜单</Divider>
        <Row gutter={[16, 16]}>
          {['breakfast', 'lunch', 'dinner'].map((mealType) => {
            const mealItems = Array.isArray(menus) ? menus.filter((m: any) => m.mealType === mealType) : [];
            const dishes = mealItems.map((m: any) => m.dish || m).filter(Boolean);
            return (
              <Col xs={24} key={mealType}>
                <Card
                  title={<span>{mealIcons[mealType]} {mealTypeLabels[mealType]}</span>}
                  size="small"
                >
                  {dishes.length > 0 ? (
                    <Row gutter={[8, 8]}>
                      {dishes.map((d: any, idx: number) => (
                        <Col key={idx} xs={12} sm={8} md={6}>
                          <Card size="small" hoverable>
                            <div style={{ fontWeight: 500 }}>{d.name}</div>
                            <div style={{ color: '#999', fontSize: 12 }}>{d.category}</div>
                            <div style={{ color: '#f5222d' }}>¥{(d.price || 0).toFixed(2)}</div>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  ) : (
                    <div style={{ color: '#999', textAlign: 'center', padding: 16 }}>暂无菜单</div>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
        <Divider orientation="left">最近订单</Divider>
        <Table
          columns={orderColumns}
          dataSource={orders}
          rowKey="id"
          pagination={false}
          size="small"
          locale={{ emptyText: '暂无订单' }}
        />
      </div>
    );
  }

  if (user?.role === 'canteen_admin') {
    const prepData = canteenData.prepSummary;
    const summary = prepData?.summary || {};

    return (
      <div>
        <Title level={4}>备餐概览</Title>
        <Row gutter={[16, 16]}>
          {['breakfast', 'lunch', 'dinner'].map((mealType) => {
            const items = (summary as any)[mealType] || [];
            const totalQty = items.reduce((sum: number, item: any) => sum + (item.totalQuantity || 0), 0);
            return (
              <Col xs={24} md={8} key={mealType}>
                <Card title={<span>{mealIcons[mealType]} {mealTypeLabels[mealType]}</span>}>
                  <Statistic title="今日订餐总数" value={totalQty} suffix="份" />
                  <Divider style={{ margin: '12px 0' }} />
                  {items.length > 0 ? (
                    items.map((item: any, idx: number) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                        <span>{item.dishName || item.name}</span>
                        <span>{item.totalQuantity || 0}份</span>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: '#999' }}>暂无数据</div>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>
    );
  }

  // admin dashboard
  const { settlements = [] } = adminData;
  const settlementColumns = [
    { title: '月份', dataIndex: 'month', key: 'month' },
    { title: '部门', dataIndex: 'department', key: 'department' },
    { title: '总订单数', dataIndex: 'totalOrders', key: 'totalOrders' },
    { title: '总金额', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    { title: '总餐补', dataIndex: 'totalSubsidy', key: 'totalSubsidy', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (v: string) => {
        const map: Record<string, { color: string; label: string }> = {
          pending: { color: 'orange', label: '待审批' },
          approved: { color: 'blue', label: '已审批' },
          paid: { color: 'green', label: '已支付' },
        };
        const item = map[v] || { color: 'default', label: v };
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
  ];

  return (
    <div>
      <Title level={4}>管理看板</Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="本月结算数"
              value={settlements?.length ?? 0}
              prefix={<AlertOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="待审批"
              value={settlements?.filter((s: any) => s.status === 'pending')?.length ?? 0}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="已完成"
              value={settlements?.filter((s: any) => s.status === 'paid')?.length ?? 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
      </Row>
      <Divider orientation="left">本月结算概览</Divider>
      <Table
        columns={settlementColumns}
        dataSource={settlements}
        rowKey="id"
        pagination={{ pageSize: 5 }}
        size="small"
        locale={{ emptyText: '暂无结算数据' }}
      />
    </div>
  );
};

export default Dashboard;
