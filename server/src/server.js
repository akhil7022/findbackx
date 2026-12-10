import { createApp, setMongoConnected } from './app.js';
import { connectDB } from './db/connect.js';
import { config } from './config/env.js';

const app = createApp();
const PORT = config.PORT;

const start = async () => {
  try {
    await connectDB(config.MONGODB_URI);
    setMongoConnected(true);
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();