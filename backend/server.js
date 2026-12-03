import express from "express";
import cors from "cors";
import "dotenv/config";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import prisma from "./prismaClient.js";

import userRouter from "./routes/userRoute.js";
import productRouter from "./routes/productRoute.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";
import wishlistRouter from "./routes/wishlistRoute.js";
import contentRouter from "./routes/contentRoute.js";
import customizerRouter from "./routes/customizerRoute.js";
import chatRouter from "./routes/chatRoute.js";
import categoryRouter from "./routes/categoryRoute.js";
import couponRouter from "./routes/couponRoute.js";
import reviewRouter from "./routes/reviewRoute.js";
import messageRouter from "./routes/messageRoute.js";
import blogRouter from "./routes/blogRoute.js";
import notificationRouter from "./routes/notificationRoute.js"; // NEW


// ── Required settings ─────────────────────────────────────────────

for (const name of ["JWT_SECRET", "DATABASE_URL"]) {
  if (!process.env[name]) {
    console.error(`❌ Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

// Customer login tokens expire after 7 days unless you set JWT_EXPIRES_IN
process.env.JWT_EXPIRES_IN ||= "7d";


const app = express();

app.set("trust proxy", 1);

const PORT = process.env.PORT || 5000;


// ── Security ──────────────────────────────────────────────────────

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);


// ── Rate Limit ────────────────────────────────────────────────────

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
  skip: (req) => req.path.startsWith("/uploads"),
});


const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: "Too many login attempts, please try again later.",
  },
});


const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: {
    success: false,
    message: "Too many admin requests, please try again later.",
  },
});


const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: "You're sending messages too fast. Please wait a bit and try again.",
  },
});



// ── CORS ──────────────────────────────────────────────────────────

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",

  // Netlify frontend
  "https://yuna.netlify.app",
  "https://marqato.netlify.app",

  // Vercel frontend
  "https://e-commerce-web-app-nine-puce.vercel.app",

  process.env.CLIENT_URL,
].filter(Boolean);


app.use(
  cors({
    origin: (origin, callback) => {

      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("Blocked CORS origin:", origin);

      return callback(null, false);
    },

    credentials: true,
  })
);



// ── Body Parser ───────────────────────────────────────────────────

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);



// ── Static Files ──────────────────────────────────────────────────

app.use(
  "/uploads",
  express.static("uploads")
);



// ── Routes ────────────────────────────────────────────────────────

// Strict limit only on login / register / admin login / contact form
app.use(
  [
    "/api/user/login",
    "/api/user/register",
    "/api/user/admin",
    "/api/user/contact",
    "/api/user/forgot-password",
    "/api/user/reset-password",
  ],
  authLimiter
);

app.use(
  "/api/user",
  limiter,
  userRouter
);


app.use(
  "/api/product",
  limiter,
  productRouter
);


app.use(
  "/api/cart",
  limiter,
  cartRouter
);


app.use(
  "/api/order",
  limiter,
  orderRouter
);


app.use(
  "/api/wishlist",
  limiter,
  wishlistRouter
);


app.use(
  "/api/content",
  limiter,
  contentRouter
);


app.use(
  "/api/customizer",
  limiter,
  customizerRouter
);


app.use(
  "/api/chat",
  chatLimiter,
  chatRouter
);


app.use("/api/category", limiter, categoryRouter);
app.use("/api/coupon", limiter, couponRouter);
app.use("/api/review", limiter, reviewRouter);
app.use("/api/message", adminLimiter, messageRouter);
app.use("/api/blog", limiter, blogRouter);
app.use("/api/notification", limiter, notificationRouter); // NEW



// ── Test API ──────────────────────────────────────────────────────

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Yuna API running",
  });
});



// ── Not found (API) ───────────────────────────────────────────────

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Not found",
  });
});



// ── Error Handler ────────────────────────────────────────────────

app.use((err, req, res, next) => {

  console.error("Request error:", req.method, req.originalUrl, "\n", err.stack || err);

  // Multer / Cloudinary upload problems: tell the admin what really went wrong.
  let message = err.message || "Internal server error";
  let status = 500;

  if (err.code === "LIMIT_FILE_SIZE") {
    status = 413;
    message = "File too large. Images/videos must be under 100MB.";
  } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
    status = 400;
    message = "Unexpected upload field. Use image1-4 and video only.";
  } else if (err.http_code) {
    // Cloudinary SDK error
    status = err.http_code >= 400 && err.http_code < 600 ? err.http_code : 500;
    message = "Image upload failed (Cloudinary): " + (err.message || "unknown error");
  }

  res.status(status).json({
    success: false,
    message,
  });

});



// ── Start Server ─────────────────────────────────────────────────

app.listen(
  PORT,
  "0.0.0.0",
  async () => {

    console.log(
      `🚀 Yuna server running on port ${PORT}`
    );


    try {

      await prisma.$connect();

      console.log(
        "✅ PostgreSQL connected — database ready"
      );

    } catch (err) {

      console.error(
        "❌ Database connection failed:",
        err.message
      );

    }

  }
);