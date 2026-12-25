// Online Bookstore & Reader Zone - entry point when running on Node.
require('./src/env');
const path = require('node:path');
const config = require('./src/config');

config.PUBLIC_DIR = path.join(__dirname, 'public');
const app = require('./src/app');

app.listen(config.PORT, config.HOST, () => {
  console.log(`\n  Online Bookstore & Reader Zone is running at http://${config.HOST}:${config.PORT}\n`);
});
