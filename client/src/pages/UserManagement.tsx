import React, { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Space, message, Typography, Card, Input, Select, Tag, Switch, Popconfirm, Modal, Form,
} from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import api from '../api';

const { Title } = Typography;

const roleOptions = [
  { value: 'admin', label: '管理员' },
  { value: 'canteen_admin', label: '食堂管理员' },
  { value: 'employee', label: '员工' },
];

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

interface UserRecord {
  id: number;
  username: string;
  name: string;
  employeeNo: string;
  role: string;
  department: string;
  phone?: string;
  isActive: boolean;
}

const UserManagement: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | undefined>();
  const [departmentFilter, setDepartmentFilter] = useState<string | undefined>();
  const [departments, setDepartments] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (searchText) params.search = searchText;
      if (roleFilter) params.role = roleFilter;

      const res = await api.get('/users', { params });
      const data = res.data;
      if (Array.isArray(data)) {
        setUsers(data);
        setPagination({ current: 1, pageSize: 10, total: data.length });
      } else {
        setUsers(data.data || data.items || []);
        setPagination({
          current: data.page || page,
          pageSize: limit,
          total: data.total || 0,
        });
      }

      // Extract unique departments
      const allUsers = (Array.isArray(data) ? data : data?.data || data?.items || []) as UserRecord[];
      const deptSet = new Set(allUsers.map((u) => u.department).filter(Boolean));
      setDepartments(Array.from(deptSet) as string[]);
    } catch {
      message.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  }, [searchText, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (modalOpen && editingUser) {
      setTimeout(() => {
        form.setFieldsValue({
          name: editingUser.name,
          employeeNo: editingUser.employeeNo,
          role: editingUser.role,
          department: editingUser.department,
          phone: editingUser.phone,
          password: '',
        });
      }, 0);
    }
  }, [modalOpen, editingUser, form]);

  const openAddModal = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (user: UserRecord) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editingUser) {
        const updateData: any = { ...values };
        if (!updateData.password) delete updateData.password;
        await api.put(`/users/${editingUser.id}`, updateData);
        message.success('更新成功');
      } else {
        await api.post('/users', values);
        message.success('创建成功');
      }
      setModalOpen(false);
      fetchUsers(pagination.current, pagination.pageSize);
    } catch (error: any) {
      if (error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error.errorFields) {
        // form validation error
      } else {
        message.error('操作失败');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: UserRecord) => {
    try {
      await api.put(`/users/${user.id}`, { isActive: !user.isActive });
      message.success(user.isActive ? '已停用' : '已启用');
      fetchUsers(pagination.current, pagination.pageSize);
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/users/${id}`);
      message.success('删除成功');
      fetchUsers(pagination.current, pagination.pageSize);
    } catch {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<UserRecord> = [
    { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
    { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
    { title: '工号', dataIndex: 'employeeNo', key: 'employeeNo', width: 100 },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (v: string) => <Tag color={roleColors[v]}>{roleLabels[v] || v}</Tag>,
    },
    { title: '部门', dataIndex: 'department', key: 'department', width: 120 },
    { title: '电话', dataIndex: 'phone', key: 'phone', width: 130, render: (v: string) => v || '-' },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (v: boolean, record) => (
        <Switch
          checked={v}
          checkedChildren="启用"
          unCheckedChildren="停用"
          onChange={() => handleToggleActive(record)}
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button type="link" onClick={() => openEditModal(record)}>编辑</Button>
          <Popconfirm
            title="确认删除该用户？"
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>用户管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal}>新增用户</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="搜索姓名/工号"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: 200 }}
          />
          <Select
            placeholder="选择角色"
            allowClear
            style={{ width: 140 }}
            value={roleFilter}
            onChange={setRoleFilter}
          >
            {roleOptions.map((r) => (
              <Select.Option key={r.value} value={r.value}>{r.label}</Select.Option>
            ))}
          </Select>
          <Select
            placeholder="选择部门"
            allowClear
            style={{ width: 140 }}
            value={departmentFilter}
            onChange={setDepartmentFilter}
          >
            {departments.map((d) => (
              <Select.Option key={d} value={d}>{d}</Select.Option>
            ))}
          </Select>
        </Space>
      </Card>
      <Table
        columns={columns}
        dataSource={users}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => fetchUsers(page, pageSize),
        }}
      />
      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        destroyOnClose
        width={520}
      >
        <Form form={form} layout="vertical" preserve={false}>
          {!editingUser && (
            <Form.Item
              name="username"
              label="用户名"
              rules={[
                { required: true, message: '请输入用户名' },
                { min: 3, message: '用户名至少3个字符' },
              ]}
            >
              <Input placeholder="请输入用户名" />
            </Form.Item>
          )}
          <Form.Item
            name="password"
            label={editingUser ? '新密码（留空不修改）' : '密码'}
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }, { min: 6, message: '密码至少6个字符' }]}
          >
            <Input.Password placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} />
          </Form.Item>
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="请输入姓名" />
          </Form.Item>
          <Form.Item
            name="employeeNo"
            label="工号"
            rules={[{ required: true, message: '请输入工号' }]}
          >
            <Input placeholder="请输入工号" />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="请选择角色">
              {roleOptions.map((r) => (
                <Select.Option key={r.value} value={r.value}>{r.label}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="department"
            label="部门"
            rules={[{ required: true, message: '请输入部门' }]}
          >
            <Input placeholder="请输入部门" />
          </Form.Item>
          <Form.Item name="phone" label="电话">
            <Input placeholder="请输入电话号码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserManagement;
