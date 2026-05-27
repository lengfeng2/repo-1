import React, { useEffect, useState, useCallback } from 'react';
import { Table, DatePicker, Input, Select, Space, Typography, Card, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import api from '../api';

const { Title } = Typography;
const { RangePicker } = DatePicker;

const actionLabels: Record<string, { label: string; color: string }> = {
  create: { label: '创建', color: 'green' },
  update: { label: '更新', color: 'blue' },
  delete: { label: '删除', color: 'red' },
  login: { label: '登录', color: 'cyan' },
  logout: { label: '登出', color: 'default' },
  approve: { label: '审批', color: 'purple' },
  pay: { label: '支付', color: 'gold' },
  export: { label: '导出', color: 'orange' },
  recharge: { label: '充值', color: 'geekblue' },
  cancel: { label: '取消', color: 'volcano' },
};

const moduleLabels: Record<string, string> = {
  auth: '认证',
  user: '用户',
  dish: '菜品',
  order: '订单',
  subsidy: '餐补',
  settlement: '结算',
  menu: '菜单',
  config: '配置',
};

interface LogEntry {
  id: number;
  user?: { name: string; username: string };
  userId?: number;
  action: string;
  module: string;
  detail?: string;
  ip?: string;
  createdAt: string;
}

const OperationLogs: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [actionFilter, setActionFilter] = useState<string | undefined>();
  const [moduleFilter, setModuleFilter] = useState<string | undefined>();
  const [userSearch, setUserSearch] = useState('');

  const fetchLogs = useCallback(async (page = 1, limit = 20) => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (dateRange) {
        params.startDate = dateRange[0].format('YYYY-MM-DD');
        params.endDate = dateRange[1].format('YYYY-MM-DD');
      }
      if (actionFilter) params.action = actionFilter;
      if (moduleFilter) params.module = moduleFilter;
      if (userSearch) params.userId = userSearch;

      const res = await api.get('/logs', { params });
      const data = res.data;
      if (Array.isArray(data)) {
        setLogs(data);
        setPagination({ current: 1, pageSize: 20, total: data.length });
      } else {
        setLogs(data.data || data.items || []);
        setPagination({
          current: data.page || page,
          pageSize: limit,
          total: data.total || 0,
        });
      }
    } catch {
      console.error('获取操作日志失败');
    } finally {
      setLoading(false);
    }
  }, [dateRange, actionFilter, moduleFilter, userSearch]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns: ColumnsType<LogEntry> = [
    { title: '操作用户', key: 'userName', width: 120, render: (_, r) => r.user?.name || r.user?.username || '-' },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 100,
      render: (v: string) => {
        const info = actionLabels[v] || { label: v, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: 100,
      render: (v: string) => <Tag>{moduleLabels[v] || v}</Tag>,
    },
    { title: '详情', dataIndex: 'detail', key: 'detail', ellipsis: true },
    { title: 'IP地址', dataIndex: 'ip', key: 'ip', width: 140 },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss'),
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
      defaultSortOrder: 'descend',
    },
  ];

  return (
    <div>
      <Title level={4}>操作日志</Title>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <span>日期范围：</span>
          <RangePicker
            value={dateRange}
            onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
            allowClear
          />
          <span>操作类型：</span>
          <Select
            placeholder="全部"
            allowClear
            style={{ width: 120 }}
            value={actionFilter}
            onChange={setActionFilter}
          >
            {Object.entries(actionLabels).map(([key, { label }]) => (
              <Select.Option key={key} value={key}>{label}</Select.Option>
            ))}
          </Select>
          <span>模块：</span>
          <Select
            placeholder="全部"
            allowClear
            style={{ width: 120 }}
            value={moduleFilter}
            onChange={setModuleFilter}
          >
            {Object.entries(moduleLabels).map(([key, label]) => (
              <Select.Option key={key} value={key}>{label}</Select.Option>
            ))}
          </Select>
          <span>用户：</span>
          <Input
            placeholder="搜索用户"
            prefix={<SearchOutlined />}
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            allowClear
            style={{ width: 160 }}
          />
        </Space>
      </Card>
      <Table
        columns={columns}
        dataSource={logs}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => fetchLogs(page, pageSize),
        }}
        locale={{ emptyText: '暂无操作日志' }}
      />
    </div>
  );
};

export default OperationLogs;
