require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/database");

const organizationRoutes = require("./routes/organizations");
const activityRoutes = require("./routes/activities");
const statisticsRoutes = require("./routes/statistics");
const reminderRoutes = require("./routes/reminders");
const supervisionRoutes = require("./routes/supervisions");

const app = express();

connectDB();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    message: "文化和自然遗产日活动管理系统 API",
    version: "1.1.0",
    endpoints: {
      organizations: "/api/organizations",
      activities: "/api/activities",
      statistics: "/api/statistics",
      reminders: "/api/reminders",
      supervisions: "/api/supervisions",
    },
  });
});

app.use("/api/organizations", organizationRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/statistics", statisticsRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/supervisions", supervisionRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "接口不存在",
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "服务器内部错误",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
