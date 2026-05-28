import React, { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Card, Row, Col, Statistic, Typography, Button, Modal, Form, InputNumber, Input, message, Space } from 'antd';
import { WalletOutlined, ReloadOutlined, DollarOutlined, UserOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

const { Title } = Typography;

const typeColors: Record<string, string> = {
  deduction: 'red',
  refund: 'green',
  recharge: 'blue',
  adjustment: 'orange',
};

const typeLabels: Record<string, string> = {
  deduction: '扣费',
  refund: '退款',
  recharge: '充值',
  adjustment: '调整',
};

interface Transaction {
  id: number;
  type: string;
  amount: number;
  description?: string;
  orderId?: number;
  createdAt: string;
}

interface SubsidyAccount {
  id: number;
  userId: number;
  user?: { name: string; username: string; department: string };
  balance: number;
  monthlyAllowance: number;
}

const SubsidyAccount: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [allAccounts, setAllAccounts] = useState<SubsidyAccount[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false);
  const [allowanceModalOpen, setAllowanceModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<SubsidyAccount | null>(null);
  const [rechargeForm] = Form.useForm();
  const [allowanceForm] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const fetchMyAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/subsidy/account');
      setAccountInfo(res.data);
    } catch {
      console.error('获取账户信息失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyTransactions = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const res = await api.get('/subsidy/transactions', { params: { page, limit } });
      const data = res.data;
      if (Array.isArray(data)) {
        setTransactions(data);
        setPagination({ current: 1, pageSize: 10, total: data.length });
      } else {
        setTransactions(data.data || data.items || []);
        setPagination({
          current: data.page || page,
          pageSize: limit,
          total: data.total || 0,
        });
      }
    } catch {
      console.error('获取交易记录失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/subsidy/accounts');
      const data = res.data;
      setAllAccounts(Array.isArray(data) ? data : data?.data || data?.items || []);
    } catch {
      console.error('获取账户列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'employee') {
      fetchMyAccount();
      fetchMyTransactions();
    } else {
      fetchAllAccounts();
    }
  }, [user, fetchMyAccount, fetchMyTransactions, fetchAllAccounts]);

  const handleRecharge = async () => {
    try {
      const values = await rechargeForm.validateFields();
      setSubmitting(true);
      await api.post('/subsidy/recharge', {
        userId: selectedAccount?.userId,
        amount: values.amount,
      });
      message.success('充值成功');
      setRechargeModalOpen(false);
      fetchAllAccounts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '充值失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetAllowance = async () => {
    try {
      const values = await allowanceForm.validateFields();
      setSubmitting(true);
      await api.post('/subsidy/monthly-allowance', {
        allowance: values.monthlyAllowance,
      });
      message.success('设置成功');
      setAllowanceModalOpen(false);
      fetchAllAccounts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '设置失败');
    } finally {
      setSubmitting(false);
    }
  };

  const transactionColumns: ColumnsType<Transaction> = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (v: string) => <Tag color={typeColors[v]}>{typeLabels[v] || v}</Tag>,
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (v: number, record) => {
        const isPositive = ['refund', 'recharge', 'adjustment'].includes(record.type);
        return (
          <span style={{ color: isPositive ? '#52c41a' : '#ff4d4f', fontWeight: 'bold' }}>
            {isPositive ? '+' : '-'}¥{Math.abs(v || 0).toFixed(2)}
          </span>
        );
      },
    },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: '关联订单', dataIndex: 'orderId', key: 'orderId', width: 100, render: (v: number) => v ? `#${v}` : '-' },
    { title: '时间', dataIndex: 'createdAt', key: 'createdAt', width: 160, render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm') },
  ];

  const accountColumns: ColumnsType<SubsidyAccount> = [
    { title: '用户名', key: 'username', render: (_, r) => r.user?.username || '-' },
    { title: '姓名', key: 'name', render: (_, r) => r.user?.name || '-' },
    { title: '部门', key: 'department', render: (_, r) => r.user?.department || '-' },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      render: (v: number) => (
        <span style={{ color: (v || 0) < 50 ? '#ff4d4f' : undefined, fontWeight: 'bold' }}>
          ¥{(v || 0).toFixed(2)}
        </span>
      ),
    },
    { title: '月度餐补', dataIndex: 'monthlyAllowance', key: 'monthlyAllowance', render: (v: number) => `¥${(v || 0).toFixed(2)}` },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<ReloadOutlined />}
            onClick={() => {
              setSelectedAccount(record);
              rechargeForm.resetFields();
              setRechargeModalOpen(true);
            }}
          >
            充值
          </Button>
          <Button
            type="link"
            icon={<DollarOutlined />}
            onClick={() => {
              setSelectedAccount(record);
              allowanceForm.setFieldsValue({ monthlyAllowance: record.monthlyAllowance });
              setAllowanceModalOpen(true);
            }}
          >
            设置餐补
          </Button>
        </Space>
      ),
    },
  ];

  if (user?.role === 'employee') {
    return (
      <div>
        <Title level={4}>我的餐补</Title>
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="当前余额"
                value={accountInfo?.balance ?? 0}
                precision={2}
                prefix={<><WalletOutlined /> ¥</>}
                valueStyle={{ color: (accountInfo?.balance ?? 0) < 50 ? '#cf1322' : '#3f8600' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="月度餐补"
                value={accountInfo?.monthlyAllowance ?? 0}
                precision={2}
                prefix={<><DollarOutlined /> ¥</>}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="账户状态"
                value="正常"
                valueStyle={{ color: '#3f8600' }}
                prefix={<UserOutlined />}
              />
            </Card>
          </Col>
        </Row>
        <Title level={5}>交易记录</Title>
        <Table
          columns={transactionColumns}
          dataSource={transactions}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => fetchMyTransactions(page, pageSize),
          }}
          locale={{ emptyText: '暂无交易记录' }}
        />
      </div>
    );
  }

  // Admin view
  return (
    <div>
      <Title level={4}>餐补账户管理</Title>
      <Table
        columns={accountColumns}
        dataSource={allAccounts}
        rowKey="id"
        loading={loading}
        pagination={{ showSizeChanger: true, showTotal: (total) => `共 ${total} 条记录` }}
        locale={{ emptyText: '暂无账户数据' }}
      />
      <Modal
        title="充值"
        open={rechargeModalOpen}
        onCancel={() => setRechargeModalOpen(false)}
        onOk={handleRecharge}
        confirmLoading={submitting}
      >
        <Form form={rechargeForm} layout="vertical">
          <Form.Item name="amount" label="充值金额" rules={[{ required: true, message: '请输入充值金额' }]}>
            <InputNumber min={0.01} precision={2} prefix="¥" style={{ width: '100%' }} placeholder="请输入充值金额" />
          </Form.Item>
          <Form.Item name="description" label="备注">
            <Input placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="设置月度餐补"
        open={allowanceModalOpen}
        onCancel={() => setAllowanceModalOpen(false)}
        onOk={handleSetAllowance}
        confirmLoading={submitting}
      >
        <Form form={allowanceForm} layout="vertical">
          <Form.Item name="monthlyAllowance" label="月度餐补金额" rules={[{ required: true, message: '请输入月度餐补金额' }]}>
            <InputNumber min={0} precision={2} prefix="¥" style={{ width: '100%' }} placeholder="请输入月度餐补金额" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SubsidyAccount;
