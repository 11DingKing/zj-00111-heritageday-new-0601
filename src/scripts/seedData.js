require("dotenv").config();
const mongoose = require("mongoose");
const Organization = require("../models/Organization");
const Activity = require("../models/Activity");
const AuditRecord = require("../models/AuditRecord");

const organizations = [
  {
    name: "北京市文物局",
    type: "文物部门",
    province: "北京市",
    city: "北京市",
    address: "北京市东城区府学胡同36号",
    contactPerson: "张三",
    contactPhone: "010-12345678",
    contactEmail: "beijing@wenwu.gov.cn",
    status: "已通过",
  },
  {
    name: "故宫博物院",
    type: "博物馆",
    province: "北京市",
    city: "北京市",
    address: "北京市东城区景山前街4号",
    contactPerson: "李四",
    contactPhone: "010-85007421",
    contactEmail: "contact@dpm.org.cn",
    status: "已通过",
  },
  {
    name: "中国国家博物馆",
    type: "博物馆",
    province: "北京市",
    city: "北京市",
    address: "北京市东城区东长安街16号",
    contactPerson: "王五",
    contactPhone: "010-65116400",
    contactEmail: "info@chnmuseum.cn",
    status: "已通过",
  },
  {
    name: "陕西省文物局",
    type: "文物部门",
    province: "陕西省",
    city: "西安市",
    address: "西安市雁塔区雁塔西路193号",
    contactPerson: "赵六",
    contactPhone: "029-85360100",
    contactEmail: "shaanxi@wenwu.gov.cn",
    status: "已通过",
  },
  {
    name: "陕西历史博物馆",
    type: "博物馆",
    province: "陕西省",
    city: "西安市",
    address: "西安市雁塔区小寨东路91号",
    contactPerson: "钱七",
    contactPhone: "029-85253806",
    contactEmail: "info@sxhm.com",
    status: "已通过",
  },
  {
    name: "秦始皇兵马俑博物馆",
    type: "博物馆",
    province: "陕西省",
    city: "西安市",
    address: "西安市临潼区秦陵北路",
    contactPerson: "孙八",
    contactPhone: "029-81399001",
    contactEmail: "info@bmy.com.cn",
    status: "已通过",
  },
  {
    name: "河南省文物局",
    type: "文物部门",
    province: "河南省",
    city: "郑州市",
    address: "郑州市金水区花园路144号",
    contactPerson: "周九",
    contactPhone: "0371-65907111",
    contactEmail: "henan@wenwu.gov.cn",
    status: "已通过",
  },
  {
    name: "河南博物院",
    type: "博物馆",
    province: "河南省",
    city: "郑州市",
    address: "郑州市金水区农业路8号",
    contactPerson: "吴十",
    contactPhone: "0371-63511237",
    contactEmail: "info@chnmus.net",
    status: "已通过",
  },
  {
    name: "洛阳博物馆",
    type: "博物馆",
    province: "河南省",
    city: "洛阳市",
    address: "洛阳市洛龙区聂泰路",
    contactPerson: "郑一",
    contactPhone: "0379-69901002",
    contactEmail: "info@lymuseum.com",
    status: "已通过",
  },
  {
    name: "四川省文物考古研究院",
    type: "考古所",
    province: "四川省",
    city: "成都市",
    address: "成都市青羊区人民南路四段5号",
    contactPerson: "王二",
    contactPhone: "028-85553977",
    contactEmail: "info@sckaogu.com",
    status: "已通过",
  },
  {
    name: "成都博物馆",
    type: "博物馆",
    province: "四川省",
    city: "成都市",
    address: "成都市青羊区小河街1号",
    contactPerson: "冯三",
    contactPhone: "028-62915593",
    contactEmail: "info@cdmuseum.com",
    status: "已通过",
  },
  {
    name: "江苏省文物局",
    type: "文物部门",
    province: "江苏省",
    city: "南京市",
    address: "南京市玄武区北京东路43号",
    contactPerson: "陈四",
    contactPhone: "025-83421567",
    contactEmail: "jiangsu@wenwu.gov.cn",
    status: "已通过",
  },
  {
    name: "南京博物院",
    type: "博物馆",
    province: "江苏省",
    city: "南京市",
    address: "南京市玄武区中山东路321号",
    contactPerson: "楚五",
    contactPhone: "025-84807923",
    contactEmail: "info@njmuseum.com",
    status: "已通过",
  },
  {
    name: "苏州博物馆",
    type: "博物馆",
    province: "江苏省",
    city: "苏州市",
    address: "苏州市姑苏区东北街204号",
    contactPerson: "魏六",
    contactPhone: "0512-67575666",
    contactEmail: "info@szmuseum.com",
    status: "待审核",
  },
];

const stateConfigs = [
  {
    currentStage: "单位自审",
    status: "待审核",
    records: [],
    count: 6,
  },
  {
    currentStage: "省级复审",
    status: "待审核",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
    ],
    count: 6,
  },
  {
    currentStage: "国家备案",
    status: "待审核",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "通过",
        reason: "审核通过",
        auditor: "省级审核员",
      },
    ],
    count: 6,
  },
  {
    currentStage: "国家备案",
    status: "已通过",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "通过",
        reason: "审核通过",
        auditor: "省级审核员",
      },
      {
        stage: "国家备案",
        action: "通过",
        reason: "审核通过",
        auditor: "国家审核员",
      },
    ],
    count: 8,
  },
  {
    currentStage: "单位自审",
    status: "退回补充",
    records: [
      {
        stage: "单位自审",
        action: "退回补充",
        reason: "请补充活动详细方案",
        auditor: "单位审核员",
      },
    ],
    count: 5,
  },
  {
    currentStage: "省级复审",
    status: "退回补充",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "退回补充",
        reason: "请补充安全保障措施",
        auditor: "省级审核员",
      },
    ],
    count: 4,
  },
  {
    currentStage: "单位自审",
    status: "已驳回",
    records: [
      {
        stage: "单位自审",
        action: "驳回",
        reason: "活动内容不符合申报要求",
        auditor: "单位审核员",
      },
    ],
    count: 5,
  },
  {
    currentStage: "省级复审",
    status: "已驳回",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "驳回",
        reason: "活动方案存在重大问题",
        auditor: "省级审核员",
      },
    ],
    count: 4,
  },
  {
    currentStage: "国家备案",
    status: "已驳回",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "通过",
        reason: "审核通过",
        auditor: "省级审核员",
      },
      {
        stage: "国家备案",
        action: "驳回",
        reason: "不符合国家备案标准",
        auditor: "国家审核员",
      },
    ],
    count: 3,
  },
  {
    currentStage: "省级复审",
    status: "待审核",
    records: [
      {
        stage: "单位自审",
        action: "通过",
        reason: "审核通过",
        auditor: "单位审核员",
      },
      {
        stage: "省级复审",
        action: "退回补充",
        reason: "请补充安全保障措施",
        auditor: "省级审核员",
      },
      {
        stage: "省级复审",
        action: "重新提交",
        reason: "已补充安全保障措施",
        auditor: "申报单位",
      },
    ],
    count: 2,
  },
  {
    currentStage: "单位自审",
    status: "待审核",
    records: [
      {
        stage: "单位自审",
        action: "驳回",
        reason: "活动内容不符合申报要求",
        auditor: "单位审核员",
      },
      {
        stage: "单位自审",
        action: "重新提交",
        reason: "已修改活动内容",
        auditor: "申报单位",
      },
    ],
    count: 1,
  },
];

const activityData = [
  { name: "百年紫禁城文物特展", type: "展览", isWelfare: true },
  { name: "文物保护公益讲座", type: "讲座", isWelfare: true },
  { name: "小小考古学家夏令营", type: "研学", isWelfare: true },
  { name: "文化遗产法律知识普及", type: "普法", isWelfare: true },
  { name: "故宫文创产品展示会", type: "文创展示", isWelfare: false },
  { name: "非遗技艺互动体验", type: "互动体验", isWelfare: true },
  { name: "丝路遗珍文物展", type: "展览", isWelfare: true },
  { name: "古代建筑艺术讲座", type: "讲座", isWelfare: false },
  { name: "博物馆之夜探秘活动", type: "研学", isWelfare: true },
  { name: "文物保护法宣传月", type: "普法", isWelfare: true },
  { name: "陕西历史文创节", type: "文创展示", isWelfare: true },
  { name: "传统陶艺制作体验", type: "互动体验", isWelfare: true },
  { name: "甲骨文发现纪念展", type: "展览", isWelfare: false },
  { name: "考古发现系列讲座", type: "讲座", isWelfare: true },
  { name: "文化遗产青少年研学营", type: "研学", isWelfare: true },
  { name: "文物安全知识竞赛", type: "普法", isWelfare: true },
  { name: "巴蜀文创设计大赛", type: "文创展示", isWelfare: false },
  { name: "古琴艺术体验雅集", type: "互动体验", isWelfare: true },
];

const formats = ["线上", "线下", "线上线下结合"];

function randomDate(start, end) {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime()),
  );
}

function buildStateConfigMap() {
  const map = [];
  for (const config of stateConfigs) {
    for (let i = 0; i < config.count; i++) {
      map.push({
        currentStage: config.currentStage,
        status: config.status,
        records: config.records,
      });
    }
  }
  return map;
}

async function createActivities(orgs) {
  const stateMap = buildStateConfigMap();
  const activities = [];

  for (let i = 0; i < stateMap.length; i++) {
    const org = orgs[i % orgs.length];
    const base = activityData[i % activityData.length];
    const format = formats[i % formats.length];
    const startTime = randomDate(new Date(2024, 5, 1), new Date(2024, 6, 15));
    const endTime = new Date(
      startTime.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000,
    );

    activities.push({
      name: base.name,
      organizationId: org._id,
      type: base.type,
      format: format,
      isWelfare: base.isWelfare,
      startTime: startTime,
      endTime: endTime,
      location: `${org.city}市${org.name}`,
      capacity: Math.floor(Math.random() * 500) + 50,
      description: `${base.name}活动，欢迎广大市民参与。`,
      currentStage: "单位自审",
      status: "待审核",
      submittedAt: randomDate(new Date(2024, 4, 1), new Date(2024, 5, 20)),
    });
  }

  return activities;
}

async function createAuditRecords(activities) {
  const stateMap = buildStateConfigMap();
  const allRecords = [];
  const activityUpdates = [];

  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    const config = stateMap[i];
    const recordIds = [];

    for (let j = 0; j < config.records.length; j++) {
      const r = config.records[j];
      const record = {
        activityId: activity._id,
        stage: r.stage,
        action: r.action,
        reason: r.reason,
        auditor: r.auditor,
        auditedAt: new Date(
          activity.submittedAt.getTime() +
            (j + 1) * 24 * 60 * 60 * 1000 +
            Math.random() * 12 * 60 * 60 * 1000,
        ),
      };
      allRecords.push(record);
    }

    activityUpdates.push({
      activityId: activity._id,
      currentStage: config.currentStage,
      status: config.status,
      recordCount: config.records.length,
    });
  }

  const insertedRecords = await AuditRecord.insertMany(allRecords);

  let recordIndex = 0;
  for (let i = 0; i < activities.length; i++) {
    const update = activityUpdates[i];
    const activity = activities[i];
    const recordIds = [];

    for (let j = 0; j < update.recordCount; j++) {
      recordIds.push(insertedRecords[recordIndex]._id);
      recordIndex++;
    }

    activity.currentStage = update.currentStage;
    activity.status = update.status;
    activity.auditRecords = recordIds;
    await activity.save();
  }
}

async function seed() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/heritageday",
    );

    console.log("清空现有数据...");
    await Organization.deleteMany({});
    await Activity.deleteMany({});
    await AuditRecord.deleteMany({});

    console.log("创建主办单位数据...");
    const createdOrgs = await Organization.insertMany(organizations);
    console.log(`创建了 ${createdOrgs.length} 个主办单位`);

    console.log("创建活动数据...");
    const activities = await createActivities(createdOrgs);
    const createdActivities = await Activity.insertMany(activities);
    console.log(`创建了 ${createdActivities.length} 个活动`);

    console.log("创建审核记录并更新活动状态...");
    const activityDocs = await Activity.find({});
    await createAuditRecords(activityDocs);
    console.log("审核流程模拟完成");

    const finalStats = await Activity.aggregate([
      {
        $group: {
          _id: { stage: "$currentStage", status: "$status" },
          count: { $sum: 1 },
        },
      },
    ]);
    console.log("\n活动状态统计:");
    finalStats.forEach((s) => {
      console.log(`  ${s._id.stage} - ${s._id.status}: ${s.count}`);
    });

    console.log("\n数据初始化完成！");
    process.exit(0);
  } catch (error) {
    console.error("数据初始化失败:", error);
    process.exit(1);
  }
}

seed();
