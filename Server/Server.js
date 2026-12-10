require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const compression = require("compression");

const Dbconfigration = require("./Src/Config/db.cofing");
const notfoundMiddleware = require("./Src/Middleware/notFound.middleware");
const errorHandlerMiddleware = require("./Src/Middleware/errorHandler.middleware");
const userRoutes = require("./Src/Routes/User.routes");
const monitorRoutes = require("./Src/Routes/Monitor.routes");
const incidentRoutes = require("./Src/Routes/Incident.routes");
const statusPageRoutes = require("./Src/Routes/StatusPage.routes");
const publicStatusRoutes = require("./Src/Routes/PublicStatus.routes");
const { startPingWorker } = require("./Src/Workers/ping.Worker");

const app = express();

// Middlewares
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());
app.use(cookieParser());

// Routes
app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.use("/api", userRoutes);
app.use("/api/monitors", monitorRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/status-pages", statusPageRoutes);
app.use("/api/public", publicStatusRoutes);

// Error handling
app.use(notfoundMiddleware);
app.use(errorHandlerMiddleware);

// Start server after database connection
const startServer = async () => {
  try {
    await Dbconfigration();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      startPingWorker();
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
