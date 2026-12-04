// server.js
import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/mongodb.js";
await connectDB();
app.listen(process.env.PORT || 5000, () => console.log("API running"));
