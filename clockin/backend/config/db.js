const dns = require('dns');
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Some networks can't resolve Atlas "mongodb+srv" addresses; DNS_SERVERS
    // (e.g. 8.8.8.8,1.1.1.1) makes the backend use other DNS servers.
    if (process.env.DNS_SERVERS) {
      dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

module.exports = connectDB;
