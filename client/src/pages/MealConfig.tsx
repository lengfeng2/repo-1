import React, { useEffect, useState, useCallback } from 'react';
import { Table, Button, Space, message, Typography, InputNumber, Switch, Modal, Tag } from 'antd';
import { SaveOutlined, EditOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import api from '../api';

const { Title } = Typography;

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

const mealTypeColors: Record<string, string> = {
  breakfast: 'gold',
  lunch: 'blue',
  dinner: 'purple',
};

interface MealConfigItem {
  id: number;
  mealType: string;
  orderDeadline: string;
  cancelDeadline: string;
  subsidyAmount: number;
  isActive: boolean;
}

const MealConfig: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [configs, setConfigs] = useState<MealConfigItem[]>([]);
  const [editingItem, setEditingItem] = useState<MealConfigItem | null>(null);
  const [editValues, setEditValues] = useState<Partial<MealConfigItem>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/meal-configs');
      const data = res.data;
      setConfigs(Array.isArray(data) ? data : data?.data || []);
    } catch {
      message.error('获取餐次配置失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const openEditModal = (record: MealConfigItem) => {
    setEditingItem(record);
    setEditValues({
      orderDeadline: record.orderDeadline,
      cancelDeadline: record.cancelDeadline,
      subsidyAmount: record.subsidyAmount,
      isActive: record.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingItem) return;
    setSubmitting(true);
    try {
      await api.put(`/meal-configs/${editingItem.id}`, editValues);
      message.success('保存成功');
      setModalOpen(false);
      fetchConfigs();
    } catch (error: any) {
      message.error(error.response?.data?.message || '保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (record: MealConfigItem) => {
    try {
      await api.put(`/meal-configs/${record.id}`, { isActive: !record.isActive });
      message.success(record.isActive ? '已停用' : '已启用');
      fetchConfigs();
    } catch {
      message.error('操作失败');
    }
  };

  const formatTimeDisplay = (time: string): string => {
    if (!time) return '-';
    return time;
  };

  const columns: ColumnsType<MealConfigItem> = [
    {
      title: '餐次',
      dataIndex: 'mealType',
      key: 'mealType',
      width: 120,
      render: (v: string) => <Tag color={mealTypeColors[v]}>{mealTypeLabels[v] || v}</Tag>,
    },
    {
      title: '订餐截止时间',
      dataIndex: 'orderDeadline',
      key: 'orderDeadline',
      width: 150,
      render: (v: string) => <span style={{ fontFamily: 'monospace', fontSize: 16 }}>{formatTimeDisplay(v)}</span>,
    },
    {
      title: '取消截止时间',
      dataIndex: 'cancelDeadline',
      key: 'cancelDeadline',
      width: 150,
      render: (v: string) => <span style={{ fontFamily: 'monospace', fontSize: 16 }}>{formatTimeDisplay(v)}</span>,
    },
    {
      title: '餐补金额',
      dataIndex: 'subsidyAmount',
      key: 'subsidyAmount',
      width: 120,
      render: (v: number) => <span style={{ color: '#1677ff', fontWeight: 'bold' }}>¥{(v || 0).toFixed(2)}</span>,
    },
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
      width: 100,
      render: (_, record) => (
        <Button type="link" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
          编辑
        </Button>
      ),
    },
  ];

  const parseTimeToMinutes = (time: string): [number, number] => {
    const parts = time.split(':').map(Number);
    return [parts[0] || 0, parts[1] || 0];
  };

  return (
    <div>
      <Title level={4}>餐次配置</Title>
      <Table
        columns={columns}
        dataSource={configs}
        rowKey="id"
        loading={loading}
        pagination={false}
        locale={{ emptyText: '暂无餐次配置' }}
      />
      <Modal
        title={`编辑${editingItem ? mealTypeLabels[editingItem.mealType] : ''}配置`}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={submitting}
        okText="保存"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>订餐截止时间</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <InputNumber
                min={0}
                max={23}
                value={parseTimeToMinutes(editValues.orderDeadline || '00:00')[0]}
                onChange={(val) => {
                  const [_, min] = parseTimeToMinutes(editValues.orderDeadline || '00:00');
                  setEditValues({ ...editValues, orderDeadline: `${String(val || 0).padStart(2, '0')}:${String(min).padStart(2, '0')}` });
                }}
                addonAfter="时"
                style={{ width: 100 }}
              />
              <InputNumber
                min={0}
                max={59}
                value={parseTimeToMinutes(editValues.orderDeadline || '00:00')[1]}
                onChange={(val) => {
                  const [hr, _] = parseTimeToMinutes(editValues.orderDeadline || '00:00');
                  setEditValues({ ...editValues, orderDeadline: `${String(hr).padStart(2, '0')}:${String(val || 0).padStart(2, '0')}` });
                }}
                addonAfter="分"
                style={{ width: 100 }}
              />
            </div>
          </div>
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>取消截止时间</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <InputNumber
                min={0}
                max={23}
                value={parseTimeToMinutes(editValues.cancelDeadline || '00:00')[0]}
                onChange={(val) => {
                  const [_, min] = parseTimeToMinutes(editValues.cancelDeadline || '00:00');
                  setEditValues({ ...editValues, cancelDeadline: `${String(val || 0).padStart(2, '0')}:${String(min).padStart(2, '0')}` });
                }}
                addonAfter="时"
                style={{ width: 100 }}
              />
              <InputNumber
                min={0}
                max={59}
                value={parseTimeToMinutes(editValues.cancelDeadline || '00:00')[1]}
                onChange={(val) => {
                  const [hr, _] = parseTimeToMinutes(editValues.cancelDeadline || '00:00');
                  setEditValues({ ...editValues, cancelDeadline: `${String(hr).padStart(2, '0')}:${String(val || 0).padStart(2, '0')}` });
                }}
                addonAfter="分"
                style={{ width: 100 }}
              />
            </div>
          </div>
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>餐补金额 (¥)</div>
            <InputNumber
              min={0}
              precision={2}
              value={editValues.subsidyAmount}
              onChange={(val) => setEditValues({ ...editValues, subsidyAmount: val || 0 })}
              prefix="¥"
              style={{ width: 200 }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MealConfig;
