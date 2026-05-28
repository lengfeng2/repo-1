import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Tag, Space, Avatar, Dropdown } from 'antd';
import {
  HomeOutlined,
  MenuOutlined,
  ShoppingCartOutlined,
  WalletOutlined,
  StarOutlined,
  CloseCircleOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  CalendarOutlined,
  DollarOutlined,
  TeamOutlined,
  FileTextOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useAuth } from '../contexts/AuthContext';

const { Header, Sider, Content } = Layout;

const roleLabels: Record<string, string> = {
  admin: '管理员',
  canteen_admin: '食堂管理员',
  employee: '员工',
};

const roleColors: Record<string, string> = {
  admin: 'red',
  canteen_admin: 'orange',
  employee: 'blue',
};

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const allMenuItems: MenuProps['items'] = [
    { key: '/', icon: <HomeOutlined />, label: '首页看板' },
    { key: '/daily-menu', icon: <MenuOutlined />, label: '每日菜单' },
    { key: '/my-orders', icon: <ShoppingCartOutlined />, label: '我的订餐' },
    { key: '/subsidy', icon: <WalletOutlined />, label: '我的餐补' },
    { key: '/ratings', icon: <StarOutlined />, label: '菜品评价' },
  ];

  const employeeExtra: MenuProps['items'] = [
    { key: '/cancel', icon: <CloseCircleOutlined />, label: '退餐管理' },
  ];

  const canteenAdminExtra: MenuProps['items'] = [
    { key: '/dishes', icon: <AppstoreOutlined />, label: '菜品管理' },
    { key: '/canteen/prep', icon: <BarChartOutlined />, label: '备餐统计' },
    { key: '/daily-menu-manage', icon: <CalendarOutlined />, label: '每日菜单管理', disabled: true },
  ];

  const adminExtra: MenuProps['items'] = [
    { key: '/users', icon: <UserOutlined />, label: '用户管理' },
    { key: '/dishes', icon: <AppstoreOutlined />, label: '菜品管理' },
    { key: '/meal-config', icon: <SettingOutlined />, label: '餐次配置' },
    { key: '/canteen/prep', icon: <BarChartOutlined />, label: '备餐统计' },
    { key: '/settlement', icon: <DollarOutlined />, label: '月度结算' },
    { key: '/department-stats', icon: <TeamOutlined />, label: '部门统计' },
    { key: '/logs', icon: <FileTextOutlined />, label: '操作日志' },
  ];

  let menuItems: MenuProps['items'] = [...(allMenuItems || [])];

  if (user?.role === 'employee') {
    menuItems = [...menuItems, ...(employeeExtra || [])];
  } else if (user?.role === 'canteen_admin') {
    menuItems = [...menuItems, ...(canteenAdminExtra || [])];
  } else if (user?.role === 'admin') {
    menuItems = [...menuItems, ...(adminExtra || [])];
  }

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems: MenuProps['items'] = [
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout },
  ];

  const selectedKey = location.pathname === '/' ? '/' : location.pathname;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={220}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: collapsed ? 14 : 18,
          fontWeight: 'bold',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}>
          {collapsed ? '食堂' : '企业食堂订餐系统'}
        </div>
        <Menu
          theme="dark"
          selectedKeys={[selectedKey]}
          mode="inline"
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header style={{
          padding: '0 24px',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16 }}
          />
          <Space size="middle">
            <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1677ff' }} />
            <span>{user?.name}</span>
            <Tag color={roleColors[user?.role || 'employee']}>
              {roleLabels[user?.role || 'employee']}
            </Tag>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Button type="text" icon={<LogoutOutlined />}>
                退出
              </Button>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: 24, minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
