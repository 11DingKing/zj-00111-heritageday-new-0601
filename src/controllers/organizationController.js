const Organization = require('../models/Organization');

exports.register = async (req, res) => {
  try {
    const organization = new Organization(req.body);
    await organization.save();
    res.status(201).json({
      success: true,
      data: organization,
      message: '主办单位注册成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.getAll = async (req, res) => {
  try {
    const { province, type, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    
    if (province) filter.province = province;
    if (type) filter.type = type;
    if (status) filter.status = status;

    const organizations = await Organization.find(filter)
      .sort({ registeredAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Organization.countDocuments(filter);

    res.json({
      success: true,
      data: organizations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getById = async (req, res) => {
  try {
    const organization = await Organization.findById(req.params.id);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: '主办单位不存在'
      });
    }
    res.json({
      success: true,
      data: organization
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.update = async (req, res) => {
  try {
    const organization = await Organization.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: '主办单位不存在'
      });
    }
    res.json({
      success: true,
      data: organization,
      message: '更新成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.approve = async (req, res) => {
  try {
    const organization = await Organization.findByIdAndUpdate(
      req.params.id,
      { status: '已通过' },
      { new: true }
    );
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: '主办单位不存在'
      });
    }
    res.json({
      success: true,
      data: organization,
      message: '审核通过'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.reject = async (req, res) => {
  try {
    const organization = await Organization.findByIdAndUpdate(
      req.params.id,
      { status: '已驳回' },
      { new: true }
    );
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: '主办单位不存在'
      });
    }
    res.json({
      success: true,
      data: organization,
      message: '已驳回'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getProvinces = async (req, res) => {
  try {
    const provinces = await Organization.distinct('province');
    res.json({
      success: true,
      data: provinces
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
