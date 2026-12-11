/**
 * Jest global setup — connects to test database before all tests.
 * Uses mongodb-memory-server if available, or a separate test MONGODB_URI.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

// Override to test DB
if (!process.env.MONGODB_URI_TEST) {
  // Use a dedicated test database name
  const base = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce';
  process.env.MONGODB_URI = base.replace(/\/([^/?]+)(\?|$)/, '/ecommerce_test$2');
} else {
  process.env.MONGODB_URI = process.env.MONGODB_URI_TEST;
}

process.env.JWT_SECRET = 'test_jwt_secret_do_not_use_in_production';
process.env.NODE_ENV = 'test';
