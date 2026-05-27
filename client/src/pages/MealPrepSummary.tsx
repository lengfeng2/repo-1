import React, { useEffect, useState, useCallback } from 'react';
import { DatePicker, Card, Row, Col, Table, Typography, Tag, Progress, Spin, message } from 'antd';
import { CoffeeOutlined, SunOutlined, MoonOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import api from '../api';

const { Title, Text } = Typography;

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

const categoryColors: Record<string, string> = {
  '荤菜': 'red',
  '素菜': 'green',
  '汤类': 'blue',
  '主食': 'gold',
};

interface PrepItem {
  dishId: number;
  dishName: string;
  totalQuantity: number;
  category?: string;
}

interface PrepSummary {
  mealType: string;
  items: PrepItem[];
  total: number;
}

const MealPrepSummary: React.FC = () => {
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [summaries, setSummaries] = useState<PrepSummary[]>([]);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/canteen/prep-summary', {
        params: { date: date.format('YYYY-MM-DD') },
      });
      const data = res.data;
      // Backend returns { date, summary: { breakfast: [...], lunch: [...], dinner: [...] } }
      const summary = data?.summary || {};
      const summaries: PrepSummary[] = ['breakfast', 'lunch', 'dinner'].map((mealType) => {
        const items = summary[mealType] || [];
        return {
          mealType,
          items,
          total: items.reduce((sum: number, item: PrepItem) => sum + (item.totalQuantity || 0), 0),
        };
      });
      setSummaries(summaries);
    } catch {
      message.error('获取备餐统计失败');
      setSummaries([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const baseColumns: ColumnsType<PrepItem> = [
    { title: '菜品名称', dataIndex: 'dishName', key: 'dishName' },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (v: string) => <Tag color={categoryColors[v] || 'default'}>{v || '-'}</Tag>,
    },
    {
      title: '数量',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      width: 100,
      sorter: (a, b) => a.totalQuantity - b.totalQuantity,
    },
    {
      title: '占比',
      key: 'percentage',
      width: 200,
    },
  ];

  const maxQuantity = Math.max(
    ...summaries.flatMap((s) => s.items.map((i) => i.totalQuantity)),
    1
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>备餐统计</Title>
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
        <Row gutter={[16, 16]}>
          {['breakfast', 'lunch', 'dinner'].map((mealType) => {
            const data = summaries.find((s) => s.mealType === mealType);
            const items = data?.items || [];
            const total = items.reduce((sum, item) => sum + item.totalQuantity, 0);
            return (
              <Col xs={24} key={mealType}>
                <Card
                  title={
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{mealIcons[mealType]} {mealTypeLabels[mealType]}</span>
                      <Text type="secondary">合计: {total} 份</Text>
                    </div>
                  }
                >
                  {items.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#999', padding: 24 }}>暂无数据</div>
                  ) : (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        {items.map((item, idx) => (
                          <div key={idx} style={{ marginBottom: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <span>
                                <Tag color={categoryColors[item.category || ''] || 'default'}>{item.category || '-'}</Tag>
                                {item.dishName}
                              </span>
                              <span style={{ fontWeight: 'bold' }}>{item.totalQuantity} 份</span>
                            </div>
                            <Progress
                              percent={Math.round((item.totalQuantity / maxQuantity) * 100)}
                              size="small"
                              strokeColor={mealType === 'breakfast' ? '#faad14' : mealType === 'lunch' ? '#1677ff' : '#722ed1'}
                            />
                          </div>
                        ))}
                      </div>
                      <Table
                        columns={baseColumns.map((col) => {
                          if (col.key === 'percentage') {
                            return {
                              ...col,
                              render: (_: any, record: PrepItem) => {
                                const pct = total > 0 ? Math.round((record.totalQuantity / total) * 100) : 0;
                                return <Progress percent={pct} size="small" />;
                              },
                            };
                          }
                          return col;
                        })}
                        dataSource={items}
                        rowKey="dishId"
                        pagination={false}
                        size="small"
                      />
                    </>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
};

export default MealPrepSummary;
