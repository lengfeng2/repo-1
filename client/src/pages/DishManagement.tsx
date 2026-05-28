import React, { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Space, message, Typography, Card, Input, Select, Tag, Switch, Popconfirm, Modal, Form, InputNumber,
} from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import api from '../api';

const { Title } = Typography;

const categoryOptions = ['荤菜', '素菜', '汤类', '主食'];

interface Dish {
  id: number;
  name: string;
  category: string;
  price: number;
  description?: string;
  imageUrl?: string;
  isAvailable: boolean;
}

const DishManagement: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const fetchDishes = useCallback(async (page = 1, limit = 10) => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (searchText) params.search = searchText;
      if (categoryFilter) params.category = categoryFilter;
      const res = await api.get('/dishes', { params });
      const data = res.data;
      if (Array.isArray(data)) {
        setDishes(data);
        setPagination({ current: 1, pageSize: 10, total: data.length });
      } else {
        setDishes(data.data || data.items || []);
        setPagination({
          current: data.page || page,
          pageSize: limit,
          total: data.total || 0,
        });
      }
    } catch {
      message.error('获取菜品列表失败');
    } finally {
      setLoading(false);
    }
  }, [searchText, categoryFilter]);

  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  useEffect(() => {
    if (modalOpen && editingDish) {
      setTimeout(() => {
        form.setFieldsValue({
          name: editingDish.name,
          category: editingDish.category,
          price: editingDish.price,
          description: editingDish.description,
          imageUrl: editingDish.imageUrl,
        });
      }, 0);
    }
  }, [modalOpen, editingDish, form]);

  const openAddModal = () => {
    setEditingDish(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (dish: Dish) => {
    setEditingDish(dish);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editingDish) {
        await api.put(`/dishes/${editingDish.id}`, values);
        message.success('更新成功');
      } else {
        await api.post('/dishes', values);
        message.success('创建成功');
      }
      setModalOpen(false);
      fetchDishes(pagination.current, pagination.pageSize);
    } catch (error: any) {
      if (error.response?.data?.message) {
        message.error(error.response.data.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (dish: Dish) => {
    try {
      await api.put(`/dishes/${dish.id}`, { isAvailable: !dish.isAvailable });
      message.success(dish.isAvailable ? '已下架' : '已上架');
      fetchDishes(pagination.current, pagination.pageSize);
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/dishes/${id}`);
      message.success('删除成功');
      fetchDishes(pagination.current, pagination.pageSize);
    } catch {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<Dish> = [
    { title: '菜品名称', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (v: string) => {
        const colorMap: Record<string, string> = { '荤菜': 'red', '素菜': 'green', '汤类': 'blue', '主食': 'gold' };
        return <Tag color={colorMap[v] || 'default'}>{v}</Tag>;
      },
    },
    { title: '价格', dataIndex: 'price', key: 'price', width: 100, render: (v: number) => `¥${(v || 0).toFixed(2)}`, sorter: (a, b) => a.price - b.price },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'isAvailable',
      key: 'isAvailable',
      width: 100,
      render: (v: boolean, record) => (
        <Switch
          checked={v}
          checkedChildren="上架"
          unCheckedChildren="下架"
          onChange={() => handleToggleAvailability(record)}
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
          <Popconfirm title="确认删除该菜品？" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>菜品管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal}>新增菜品</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="搜索菜品名称"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: 200 }}
          />
          <Select
            placeholder="选择分类"
            allowClear
            style={{ width: 140 }}
            value={categoryFilter}
            onChange={setCategoryFilter}
          >
            {categoryOptions.map((c) => (
              <Select.Option key={c} value={c}>{c}</Select.Option>
            ))}
          </Select>
        </Space>
      </Card>
      <Table
        columns={columns}
        dataSource={dishes}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => fetchDishes(page, pageSize),
        }}
      />
      <Modal
        title={editingDish ? '编辑菜品' : '新增菜品'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="name" label="菜品名称" rules={[{ required: true, message: '请输入菜品名称' }]}>
            <Input placeholder="请输入菜品名称" />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
            <Select placeholder="请选择分类">
              {categoryOptions.map((c) => (
                <Select.Option key={c} value={c}>{c}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true, message: '请输入价格' }]}>
            <InputNumber min={0} precision={2} prefix="¥" style={{ width: '100%' }} placeholder="请输入价格" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入菜品描述" />
          </Form.Item>
          <Form.Item name="imageUrl" label="图片URL">
            <Input placeholder="请输入图片URL" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DishManagement;
