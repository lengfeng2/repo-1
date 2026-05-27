import React, { useState, useEffect } from 'react';
import { Modal, Form, Select, InputNumber, Button, message, Descriptions, Divider } from 'antd';
import { ShoppingCartOutlined } from '@ant-design/icons';
import api from '../api';
import dayjs from 'dayjs';

interface Dish {
  id: number;
  name: string;
  category: string;
  price: number;
  imageUrl?: string;
  description?: string;
  remainingCapacity?: number;
}

interface OrderModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  dish?: Dish;
  mealType?: string;
  date?: string;
}

const mealTypeLabels: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
};

const OrderModal: React.FC<OrderModalProps> = ({ open, onClose, onSuccess, dish, mealType, date }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (open && dish) {
      form.setFieldsValue({
        mealType: mealType || 'lunch',
        dishId: dish.id,
        quantity: 1,
      });
      setQuantity(1);
    }
  }, [open, dish, mealType, form]);

  const totalPrice = dish ? (dish.price * quantity).toFixed(2) : '0.00';

  const handleSubmit = async () => {
    try {
      setLoading(true);
      await api.post('/orders', {
        date: date || dayjs().format('YYYY-MM-DD'),
        mealType: form.getFieldValue('mealType'),
        items: [{ dishId: dish!.id, quantity }],
      });
      message.success('订餐成功！');
      onSuccess();
      onClose();
    } catch (error: any) {
      message.error(error.response?.data?.message || '订餐失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  if (!dish) return null;

  return (
    <Modal
      title={<span><ShoppingCartOutlined /> 确认订餐</span>}
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>取消</Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          确认订餐
        </Button>,
      ]}
      width={500}
    >
      <Form form={form} layout="vertical">
        <Form.Item label="餐次" name="mealType">
          <Select disabled>
            {Object.entries(mealTypeLabels).map(([key, label]) => (
              <Select.Option key={key} value={key}>{label}</Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item label="日期" name="date">
          <span>{date || dayjs().format('YYYY-MM-DD')}</span>
        </Form.Item>
      </Form>
      <Divider />
      <Descriptions title="菜品信息" column={1} bordered size="small">
        <Descriptions.Item label="菜品名称">{dish.name}</Descriptions.Item>
        <Descriptions.Item label="分类">{dish.category}</Descriptions.Item>
        <Descriptions.Item label="单价">¥{dish.price.toFixed(2)}</Descriptions.Item>
        {dish.remainingCapacity !== undefined && (
          <Descriptions.Item label="剩余份数">
            <span style={{ color: dish.remainingCapacity <= 5 ? '#ff4d4f' : undefined }}>
              {dish.remainingCapacity}
            </span>
          </Descriptions.Item>
        )}
      </Descriptions>
      <Divider />
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <span>数量：</span>
        <InputNumber
          min={1}
          max={dish.remainingCapacity || 99}
          value={quantity}
          onChange={(val) => setQuantity(val || 1)}
        />
      </div>
      <div style={{ fontSize: 18, fontWeight: 'bold', textAlign: 'right', color: '#1677ff' }}>
        合计：¥{totalPrice}
      </div>
    </Modal>
  );
};

export default OrderModal;
