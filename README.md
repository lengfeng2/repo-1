# 企业食堂订餐与餐补结算系统

基于 React + TypeScript + Vite + Ant Design（前端）和 Node.js + NestJS + SQLite（后端）的全栈企业食堂管理系统。

## 功能概览

| 模块 | 功能 |
|------|------|
| 登录认证 | JWT 认证，角色权限控制（管理员/食堂管理员/员工） |
| 员工管理 | 用户 CRUD、角色分配、部门管理 |
| 餐次配置 | 早餐/午餐/晚餐截止时间、餐补金额配置 |
| 菜品管理 | 菜品 CRUD、分类管理（荤菜/素菜/汤类/主食） |
| 每日菜单 | 按日期和餐次配置菜品、设置供应上限 |
| 员工订餐 | 选择菜品下单、截止时间控制、自动扣费 |
| 退餐管理 | 退餐申请、截止时间控制、自动退款 |
| 餐补账户 | 余额查询、充值、月度补贴发放 |
| 扣费流水 | 扣费/退款/充值/调整记录 |
| 备餐统计 | 每日各餐次菜品订餐数量统计 |
| 菜品评价 | 评分（1-5星）和评论 |
| 部门统计 | 按部门汇总用餐数据 |
| 月度结算 | 生成/审批/支付结算单 |
| 报表导出 | Excel 导出（日报/月结/部门统计） |
| 操作日志 | 全局操作审计日志 |

## 项目结构

```
cafeteria-system/
├── server/                    # NestJS 后端
│   ├── src/
│   │   ├── main.ts           # 入口文件
│   │   ├── app.module.ts     # 根模块
│   │   ├── seed.ts           # 种子数据脚本
│   │   ├── entities/         # TypeORM 实体（11个）
│   │   ├── modules/          # 业务模块（12个）
│   │   │   ├── auth/         # 认证模块
│   │   │   ├── users/        # 用户管理
│   │   │   ├── dishes/       # 菜品管理
│   │   │   ├── daily-menu/   # 每日菜单
│   │   │   ├── orders/       # 订餐/退餐
│   │   │   ├── subsidy/      # 餐补账户
│   │   │   ├── meal-config/  # 餐次配置
│   │   │   ├── ratings/      # 菜品评价
│   │   │   ├── canteen/      # 备餐统计
│   │   │   ├── settlement/   # 月度结算
│   │   │   ├── logs/         # 操作日志
│   │   │   └── export/       # 报表导出
│   │   ├── common/           # 公共组件（守卫/装饰器/拦截器）
│   │   └── config/           # 配置
│   └── package.json
├── client/                    # React 前端
│   ├── src/
│   │   ├── pages/            # 14个页面组件
│   │   ├── components/       # 公共组件
│   │   ├── contexts/         # AuthContext
│   │   ├── api/              # Axios 封装
│   │   ├── router/           # 路由配置
│   │   └── layouts/          # 布局组件
│   └── package.json
├── docker-compose.yml         # Docker 编排
├── Dockerfile.server          # 后端 Docker 镜像
├── Dockerfile.client          # 前端 Docker 镜像
├── nginx.conf                 # Nginx 配置
└── package.json               # 根脚本
```

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 1. 安装依赖

```bash
# 安装所有依赖
npm run install:all

# 或分别安装
cd server && npm install
cd ../client && npm install
cd ..
```

### 2. 初始化数据库和种子数据

```bash
# 运行种子脚本（创建默认数据）
npm run seed
```

种子数据包含：
- **3 个餐次配置**：早餐（截止08:30，补贴¥10）、午餐（截止10:30，补贴¥15）、晚餐（截止17:30，补贴¥12）
- **7 个用户**：

| 用户名 | 密码 | 角色 | 姓名 | 部门 |
|--------|------|------|------|------|
| admin | admin123 | 管理员 | 系统管理员 | 管理部 |
| canteen | canteen123 | 食堂管理员 | 食堂管理员 | 后勤部 |
| employee1 | 123456 | 员工 | 员工1 | 技术部 |
| employee2 | 123456 | 员工 | 员工2 | 市场部 |
| employee3 | 123456 | 员工 | 员工3 | 财务部 |
| employee4 | 123456 | 员工 | 员工4 | 人事部 |
| employee5 | 123456 | 员工 | 员工5 | 行政部 |

- **10 个示例菜品**：红烧肉、宫保鸡丁、清蒸鲈鱼、糖醋排骨、麻婆豆腐、清炒时蔬、醋溜白菜、番茄蛋汤、紫菜蛋花汤、米饭
- **餐补账户**：管理员¥500/月、食堂管理员¥400/月、员工¥300/月
- **今日菜单**：当天早中晚三餐菜品

### 3. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 或分别启动
npm run dev:server   # 后端 http://localhost:3000
npm run dev:client   # 前端 http://localhost:5173
```

### 4. 访问系统

打开浏览器访问 `http://localhost:5173`，使用上述测试账号登录。

## Docker 部署

### 一键部署

```bash
docker-compose up -d
```

- 前端: `http://localhost`
- 后端 API: `http://localhost:3000/api`

### 单独构建

```bash
# 构建后端镜像
docker build -f Dockerfile.server -t cafeteria-server .

# 构建前端镜像
docker build -f Dockerfile.client -t cafeteria-client .

# 运行
docker run -d -p 3000:3000 -v db-data:/app/server/data cafeteria-server
docker run -d -p 80:80 cafeteria-client
```

### 生产部署

```bash
# 构建前端静态文件
cd client && npm run build

# 构建后端
cd server && npm run build

# 运行后端（含种子数据）
cd server && node dist/seed.js && node dist/main.js

# 前端 dist/ 目录用 Nginx 部署，参考 nginx.conf
```

## API 文档

### 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 登录（返回 JWT token） |
| GET | /api/auth/profile | 获取当前用户信息 |

### 用户管理（管理员）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/users | 用户列表（分页/搜索/角色过滤） |
| POST | /api/users | 创建用户 |
| PUT | /api/users/:id | 更新用户 |
| DELETE | /api/users/:id | 删除用户（软删除） |

### 菜品管理

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/dishes | 公开 | 菜品列表 |
| POST | /api/dishes | 管理员/食堂管理员 | 创建菜品 |
| PUT | /api/dishes/:id | 管理员/食堂管理员 | 更新菜品 |
| DELETE | /api/dishes/:id | 管理员/食堂管理员 | 删除菜品 |

### 每日菜单

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/daily-menus?date=&mealType= | 公开 | 查询菜单 |
| POST | /api/daily-menus | 管理员/食堂管理员 | 添加菜品到菜单 |
| PUT | /api/daily-menus/:id | 管理员/食堂管理员 | 更新菜单项 |
| DELETE | /api/daily-menus/:id | 管理员/食堂管理员 | 移除菜单项 |

### 订餐

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | /api/orders | 员工 | 下单（自动扣费） |
| PUT | /api/orders/:id/cancel | 员工 | 退餐（自动退款） |
| GET | /api/orders/my | 员工 | 我的订单 |
| GET | /api/orders | 管理员/食堂管理员 | 所有订单 |

### 餐补

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/subsidy/account | 员工 | 我的账户 |
| GET | /api/subsidy/accounts | 管理员 | 所有账户 |
| POST | /api/subsidy/recharge | 管理员 | 充值 |
| POST | /api/subsidy/monthly-allowance | 管理员 | 发放月度补贴 |
| GET | /api/subsidy/transactions | 员工/管理员 | 交易流水 |
| GET | /api/subsidy/departments | 管理员 | 部门汇总 |

### 餐次配置

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/meal-configs | 公开 | 获取配置 |
| PUT | /api/meal-configs/:id | 管理员 | 更新配置 |

### 其他

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | /api/ratings | 员工 | 评价菜品 |
| GET | /api/ratings/dish/:id | 公开 | 菜品评分 |
| GET | /api/canteen/prep-summary?date= | 食堂管理员/管理员 | 备餐统计 |
| GET | /api/canteen/meal-stats | 食堂管理员/管理员 | 用餐统计 |
| GET | /api/settlement/monthly?month= | 管理员 | 月度结算 |
| POST | /api/settlement/generate | 管理员 | 生成结算 |
| PUT | /api/settlement/:id/approve | 管理员 | 审批结算 |
| PUT | /api/settlement/:id/pay | 管理员 | 标记支付 |
| GET | /api/logs | 管理员 | 操作日志 |
| GET | /api/export/daily-report?date= | 管理员 | 导出日报 |
| GET | /api/export/monthly-settlement?month= | 管理员 | 导出月结 |
| GET | /api/export/department-stats?month= | 管理员 | 导出部门统计 |

## 核心业务逻辑

### 订餐流程

1. 员工选择日期、餐次、菜品
2. 系统检查当前时间是否超过该餐次的 `orderDeadline`
3. 检查菜品每日供应上限
4. 计算总价，检查餐补余额是否充足
5. 创建订单（状态: ordered）
6. 从餐补账户扣费，生成扣费流水
7. 更新每日菜单已订数量

### 退餐流程

1. 员工选择要退的订单
2. 系统检查订单状态为 ordered
3. 检查当前时间是否超过 `cancelDeadline`
4. 更新订单状态为 cancelled
5. 退回餐补金额，生成退款流水
6. 减少每日菜单已订数量

### 月度结算流程

1. 管理员选择月份，点击"生成结算"
2. 系统按部门汇总该月所有订单
3. 生成结算单（状态: pending）
4. 管理员审批（状态: approved）
5. 管理员标记支付（状态: paid）

## 角色权限矩阵

| 功能 | 管理员 | 食堂管理员 | 员工 |
|------|:------:|:----------:|:----:|
| 用户管理 | ✅ | ❌ | ❌ |
| 菜品管理 | ✅ | ✅ | ❌ |
| 每日菜单管理 | ✅ | ✅ | ❌ |
| 餐次配置 | ✅ | ❌ | ❌ |
| 订餐 | ❌ | ❌ | ✅ |
| 退餐 | ❌ | ❌ | ✅ |
| 备餐统计 | ✅ | ✅ | ❌ |
| 月度结算 | ✅ | ❌ | ❌ |
| 部门统计 | ✅ | ❌ | ❌ |
| 操作日志 | ✅ | ❌ | ❌ |
| 报表导出 | ✅ | ❌ | ❌ |
| 充值/发补贴 | ✅ | ❌ | ❌ |
| 菜品评价 | ❌ | ❌ | ✅ |
| 查看自己的餐补 | ✅ | ✅ | ✅ |

## 技术栈

### 后端
- **框架**: NestJS 10
- **ORM**: TypeORM 0.3
- **数据库**: SQLite (sql.js)
- **认证**: JWT (@nestjs/jwt + passport-jwt)
- **验证**: class-validator + class-transformer
- **导出**: exceljs
- **密码**: bcryptjs

### 前端
- **框架**: React 18
- **语言**: TypeScript
- **构建**: Vite 5
- **UI库**: Ant Design 5
- **路由**: React Router v6
- **HTTP**: Axios
- **日期**: dayjs

## 注意事项

1. **截止时间控制**: 订餐和退餐都有严格的截止时间控制，超过截止时间操作将被拒绝
2. **余额不足**: 订餐时餐补余额不足将无法下单
3. **供应上限**: 每个菜品在每餐有最大供应数量限制
4. **数据持久化**: SQLite 数据库文件存储在 `server/data/cafeteria.db`
5. **首次运行**: 必须先执行 `npm run seed` 初始化数据
