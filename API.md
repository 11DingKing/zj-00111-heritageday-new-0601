# 文化和自然遗产日活动管理系统 API 文档

## 系统概述

本系统用于管理文化和自然遗产日的全国活动申报、审核、查询和统计工作。

## 快速开始

### 1. 启动 MongoDB
确保本地 MongoDB 服务已启动，或配置远程连接。

### 2. 安装依赖
```bash
npm install
```

### 3. 初始化测试数据
```bash
npm run seed
```

### 4. 启动服务
```bash
npm start
# 或开发模式
npm run dev
```

服务将运行在 `http://localhost:3000`

---

## API 接口

### 一、主办单位管理

#### 1. 注册主办单位
```
POST /api/organizations
Content-Type: application/json

{
  "name": "单位名称",
  "type": "博物馆",
  "province": "北京市",
  "city": "北京市",
  "address": "详细地址",
  "contactPerson": "联系人",
  "contactPhone": "联系电话",
  "contactEmail": "邮箱"
}
```

#### 2. 获取主办单位列表
```
GET /api/organizations?province=北京市&type=博物馆&status=已通过&page=1&limit=20
```

#### 3. 获取单位详情
```
GET /api/organizations/:id
```

#### 4. 更新单位信息
```
PUT /api/organizations/:id
```

#### 5. 审核通过/驳回
```
POST /api/organizations/:id/approve
POST /api/organizations/:id/reject
```

#### 6. 获取所有省份列表
```
GET /api/organizations/provinces
```

---

### 二、活动管理

#### 1. 申报活动
```
POST /api/activities
Content-Type: application/json

{
  "name": "活动名称",
  "organizationId": "主办单位ID",
  "type": "展览",
  "format": "线下",
  "isWelfare": true,
  "startTime": "2024-06-08T09:00:00.000Z",
  "endTime": "2024-06-08T17:00:00.000Z",
  "location": "活动地点",
  "capacity": 200,
  "description": "活动描述"
}
```

活动类型(type)可选值：
- 展览、讲座、研学、普法、文创展示、互动体验、其他

举办形式(format)可选值：
- 线上、线下、线上线下结合

#### 2. 获取活动列表（支持多维度筛选）
```
GET /api/activities?province=北京市&type=展览&format=线下&isWelfare=true&status=已通过&currentStage=国家备案&page=1&limit=20
```

筛选参数：
- province: 按省份筛选
- type: 按活动类型筛选
- format: 按举办形式筛选
- isWelfare: 是否惠民服务 (true/false)
- status: 审核状态（待审核/已通过/退回补充/已驳回）
- currentStage: 当前审核阶段（单位自审/省级复审/国家备案）

#### 3. 获取已备案通过的活动（全国活动总库）
```
GET /api/activities/approved?province=陕西省&type=研学&isWelfare=true
```

#### 4. 获取活动详情
```
GET /api/activities/:id
```

#### 5. 更新活动信息
```
PUT /api/activities/:id
```

#### 6. 审核活动
```
POST /api/activities/:id/audit
Content-Type: application/json

{
  "stage": "单位自审",
  "action": "通过",
  "reason": "审核意见",
  "auditor": "审核人姓名"
}
```

审核阶段(stage)：
- 单位自审 → 省级复审 → 国家备案

审核动作(action)：
- 通过：进入下一阶段（或最终备案通过）
- 退回补充：需要补充材料
- 驳回：活动不予通过

---

### 三、统计分析

#### 1. 总体概览
```
GET /api/statistics/overview
```

返回数据：
- totalActivities: 活动总数
- approvedActivities: 已通过备案数
- welfareActivities: 惠民服务活动数
- welfarePercentage: 惠民服务占比
- totalOrganizations: 主办单位总数
- pendingActivities: 待审核活动数
- rejectedActivities: 已驳回活动数

#### 2. 按省份统计
```
GET /api/statistics/by-province
```

#### 3. 按活动类型统计
```
GET /api/statistics/by-type
```

#### 4. 按举办形式统计
```
GET /api/statistics/by-format
```

#### 5. 审核效率统计
```
GET /api/statistics/audit-efficiency
```

返回各阶段平均审核天数。

---

### 四、催报提醒

#### 1. 检查需催报的省份
```
GET /api/reminders/check-pending?daysThreshold=7
```

自动识别超过指定天数未报送活动的省份。

#### 2. 批量发送催报提醒
```
POST /api/reminders/batch-send
Content-Type: application/json

{
  "provinces": ["黑龙江省", "吉林省"],
  "message": "请加快活动申报进度"
}
```

#### 3. 创建单个提醒
```
POST /api/reminders
```

#### 4. 获取提醒列表
```
GET /api/reminders?province=陕西省&type=活动催报
```

#### 5. 确认收到提醒
```
POST /api/reminders/:id/confirm
```

---

### 五、活动督办管理

#### 1. 获取各省报送进度
```
GET /api/supervisions/province-progress?deadline=2024-06-08&expectedBase=5
```

按省份汇总每个省应报多少、已报多少、还差多少，并自动计算紧急程度。

返回数据：
- province: 省份
- orgCount: 该省主办单位数
- expectedCount: 应报数量（默认max(5, 单位数×2)）
- submittedCount: 已报数量
- approvedCount: 已通过备案数量
- pendingCount: 待审核数量
- remainingCount: 还差数量
- deadline: 截止日期
- urgencyLevel: 紧急程度（特急/紧急/一般）
- lastSubmitDate: 最后报送日期
- primaryContact: 主要对接人信息

紧急程度规则：
- 距离截止≤1天且未报齐 → 特急
- 距离截止≤3天且未报齐 → 紧急
- 距离截止≤7天且未报齐≥5个 → 紧急
- 其他 → 一般

#### 2. 自动生成督办清单
```
POST /api/supervisions/generate
Content-Type: application/json

{
  "deadline": "2024-06-08",
  "expectedBase": 5,
  "onlyPending": true
}
```

将临近截止还没报齐的省份自动排进督办清单。

#### 3. 获取督办清单列表
```
GET /api/supervisions?province=陕西省&urgencyLevel=特急&status=待督办&page=1&limit=20&sortBy=urgency&sortOrder=desc
```

筛选参数：
- province: 按省份筛选
- urgencyLevel: 按紧急程度筛选
- status: 按督办状态筛选（待督办/督办中/已完成/已关闭）
- sortBy: 排序字段（urgency/deadline/supervisionCount）
- sortOrder: 排序方向（asc/desc）

#### 4. 获取督办详情
```
GET /api/supervisions/:id
```

返回督办详情、相关活动列表、主办单位列表。

#### 5. 添加督办记录
```
POST /api/supervisions/:id/records
Content-Type: application/json

{
  "supervisor": "督办人姓名",
  "contactPerson": "对接人姓名",
  "contactPhone": "对接人电话",
  "contactEmail": "对接人邮箱",
  "organization": "对接单位",
  "supervisedAt": "2024-05-20T10:00:00.000Z",
  "method": "电话",
  "content": "督办内容",
  "response": "对方回应",
  "followUpDate": "2024-05-22T00:00:00.000Z",
  "followUpStatus": "待跟进",
  "resultStatus": "承诺补报",
  "sendReminder": true,
  "reminderMessage": "自定义催报消息"
}
```

督办方式(method)：电话、邮件、现场、视频会议、其他
督办结果(resultStatus)：承诺补报、已补报、无法补报、需协调、其他
跟进状态(followUpStatus)：待跟进、已跟进、无需跟进

督办记录添加后：
- 督办次数自动+1
- 最后督办时间自动更新
- 状态从"待督办"自动变为"督办中"
- 可选：同时发送催报提醒

#### 6. 更新督办信息
```
PUT /api/supervisions/:id
Content-Type: application/json

{
  "status": "已关闭",
  "notes": "备注信息",
  "deadline": "2024-06-10",
  "expectedCount": 10
}
```

#### 7. 刷新单条督办进度
```
POST /api/supervisions/:id/refresh
```

根据最新报送数据刷新督办进度和状态。

#### 8. 批量刷新所有督办进度
```
GET /api/supervisions/refresh-all
```

刷新所有进行中督办的进度。

#### 9. 获取督办记录列表
```
GET /api/supervisions/records?province=陕西省&supervisor=张三&resultStatus=承诺补报&page=1&limit=20
```

#### 10. 更新督办记录跟进状态
```
PUT /api/supervisions/records/:id/followup
Content-Type: application/json

{
  "followUpStatus": "已跟进"
}
```

#### 11. 删除督办记录
```
DELETE /api/supervisions/:id
```

同时删除关联的督办记录。

---

### 六、统计分析（新增督办维度）

#### 6. 督办总体概览
```
GET /api/statistics/supervision-overview
```

返回数据：
- totalSupervisions: 督办总数
- pendingSupervisions: 待督办+督办中数量
- completedSupervisions: 已完成数量
- urgentSupervisions: 特急+紧急数量
- totalRecords: 督办记录总数
- todayRecords: 今日督办次数
- totalExpected: 全国应报总数
- totalSubmitted: 全国已报总数
- totalRemaining: 全国还差总数
- totalSupervisionCount: 累计督办次数
- completionRate: 完成率(%)

#### 7. 按省份统计（含督办信息）
```
GET /api/statistics/by-province-supervision
```

在原有省份统计基础上，新增督办完成情况维度：
- expectedCount: 应报数量
- submittedCount: 已报数量
- remainingCount: 还差数量
- urgencyLevel: 紧急程度
- status: 督办状态
- supervisionCount: 督办次数
- lastSupervisedAt: 最后督办时间
- completionRate: 完成率(%)
- primaryContact: 主要对接人

#### 8. 督办趋势统计
```
GET /api/statistics/supervision-trend?days=7
```

返回最近N天的督办趋势：
- date: 日期
- records: 当日督办记录数
- completed: 当日完成督办数
- generated: 当日新生成督办数

---

## 督办联动机制

当省份提交或重新提交活动时，系统自动：
1. 刷新该省所有进行中督办的进度
2. 重新计算紧急程度
3. 如已完成报送，督办状态自动变为"已完成"

## 审核流程说明

```
活动申报
    ↓
单位自审 ──→ 通过 ──→ 省级复审 ──→ 通过 ──→ 国家备案 ──→ 通过（入库）
    ↓                   ↓                    ↓
 退回/驳回          退回/驳回            退回/驳回
```

## 项目结构

```
src/
├── app.js                 # 应用入口
├── config/
│   └── database.js        # 数据库配置
├── models/                # 数据模型
│   ├── Organization.js    # 主办单位
│   ├── Activity.js        # 活动
│   ├── AuditRecord.js     # 审核记录
│   ├── Reminder.js        # 催报提醒
│   ├── Supervision.js     # 督办清单（新增）
│   └── SupervisionRecord.js # 督办记录（新增）
├── controllers/           # 业务逻辑
│   ├── organizationController.js
│   ├── activityController.js
│   ├── statisticsController.js
│   ├── reminderController.js
│   └── supervisionController.js  # 督办控制器（新增）
├── routes/                # 路由
│   ├── organizations.js
│   ├── activities.js
│   ├── statistics.js
│   ├── reminders.js
│   └── supervisions.js    # 督办路由（新增）
└── scripts/
    └── seedData.js        # 测试数据脚本
```
