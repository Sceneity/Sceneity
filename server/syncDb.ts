import schemaManager from './config/schemaManager.js';

async function init() {
  try {
    console.log('Initializing schemas...');
    const results = await schemaManager.initializeAll();
    console.log('Schema sync results:');
    results.forEach(res => {
      console.log(`- ${res.tableName}: ${res.success ? 'Success' : 'Failed - ' + res.error}`);
    });
    process.exit(0);
  } catch (error) {
    console.error('Failed to init schemas:', error);
    process.exit(1);
  }
}

init();
