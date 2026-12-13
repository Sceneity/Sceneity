import pool from './db.js';

/**
 * Dynamic Database Schema Manager
 * Handles dynamic table creation, schema validation, and migrations
 */
class SchemaManager {
  schemas: any;
  cachedTableInfo: any;
  constructor() {
    this.schemas = new Map();
    this.cachedTableInfo = new Map();
  }

  /**
   * Register a schema definition for a table
   */
  registerSchema(tableName: any, schema: any) {
    this.schemas.set(tableName, {
      ...schema,
      version: schema.version || 1,
      createdAt: new Date().toISOString()
    });
    console.log(`✅ Schema registered for table: ${tableName}`);
  }

  /**
   * Get schema definition for a table
   */
  getSchema(tableName: any) {
    return this.schemas.get(tableName);
  }

  /**
   * Check if table exists in database
   */
  async tableExists(tableName: any) {
    try {
      const result = await pool.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [tableName]
      );
      return result.rows[0].exists;
    } catch (error) {
      console.error(`Error checking table existence for ${tableName}:`, error);
      return false;
    }
  }

  /**
   * Get current table structure from database
   */
  async getTableStructure(tableName: any) {
    if (this.cachedTableInfo.has(tableName)) {
      return this.cachedTableInfo.get(tableName);
    }

    try {
      const result = await pool.query(
        `SELECT column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
         WHERE table_name = $1
         ORDER BY ordinal_position`,
        [tableName]
      );

      const structure = result.rows.map(row => ({
        name: row.column_name,
        type: row.data_type,
        nullable: row.is_nullable === 'YES',
        default: row.column_default
      }));

      this.cachedTableInfo.set(tableName, structure);
      return structure;
    } catch (error) {
      console.error(`Error getting table structure for ${tableName}:`, error);
      return [];
    }
  }

  /**
   * Create table based on schema definition
   */
  async createTable(tableName: any, schema: any) {
    try {
      const { columns, indexes = [], constraints = [] } = schema;

      // Build column definitions
      const columnDefs = columns.map((col: any) => {
        let def = `${col.name} ${col.type}`;
        if (col.constraints) {
          if (col.constraints.primaryKey) def += ' PRIMARY KEY';
          if (col.constraints.notNull && !col.constraints.primaryKey) def += ' NOT NULL';
          if (col.constraints.unique) def += ' UNIQUE';
          if (col.constraints.defaultValue !== undefined) def += ` DEFAULT ${col.constraints.defaultValue}`;
        }
        return def;
      }).join(', ');

      // Build constraint definitions
      const constraintDefs = constraints.map((constraint: any) => {
        if (constraint.type === 'foreign_key') {
          return `FOREIGN KEY (${constraint.columns}) REFERENCES ${constraint.references}(${constraint.referencedColumns})`;
        }
        if (constraint.type === 'check') {
          return `CHECK (${constraint.expression})`;
        }
        return '';
      }).filter(Boolean).join(', ');

      const createSQL = `CREATE TABLE IF NOT EXISTS ${tableName} (
        ${columnDefs}${constraintDefs ? ', ' + constraintDefs : ''}
      )`;

      await pool.query(createSQL);
      console.log(`✅ Table created: ${tableName}`);

      // Create indexes
      for (const index of indexes) {
        await this.createIndex(tableName, index);
      }

      // Clear cache
      this.cachedTableInfo.delete(tableName);

      return { success: true, message: `Table ${tableName} created successfully` };
    } catch (error: any) {
      console.error(`Error creating table ${tableName}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create index on table
   */
  async createIndex(tableName: any, index: any) {
    try {
      const indexName = index.name || `idx_${tableName}_${index.columns.join('_')}`;
      const indexSQL = `CREATE ${index.unique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS ${indexName} ON ${tableName} (${index.columns.join(', ')})`;
      await pool.query(indexSQL);
      console.log(`✅ Index created: ${indexName}`);
    } catch (error) {
      console.error(`Error creating index on ${tableName}:`, error);
    }
  }

  /**
   * Add column to existing table
   */
  async addColumn(tableName: any, column: any) {
    try {
      let columnDef = `${column.name} ${column.type}`;
      if (column.constraints) {
        if (column.constraints.notNull) columnDef += ' NOT NULL';
        if (column.constraints.unique) columnDef += ' UNIQUE';
        if (column.constraints.defaultValue !== undefined) columnDef += ` DEFAULT ${column.constraints.defaultValue}`;
      }

      await pool.query(`ALTER TABLE ${tableName} ADD COLUMN IF NOT EXISTS ${columnDef}`);
      console.log(`✅ Column added to ${tableName}: ${column.name}`);

      // Clear cache
      this.cachedTableInfo.delete(tableName);

      return { success: true, message: `Column ${column.name} added to ${tableName}` };
    } catch (error: any) {
      console.error(`Error adding column to ${tableName}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Modify column in table
   */
  async modifyColumn(tableName: any, columnName: any, newDefinition: any) {
    try {
      let alterDef = `TYPE ${newDefinition.type}`;
      if (newDefinition.constraints) {
        if (newDefinition.constraints.notNull) alterDef += ', SET NOT NULL';
        if (newDefinition.constraints.nullable) alterDef += ', DROP NOT NULL';
        if (newDefinition.constraints.defaultValue !== undefined) {
          alterDef += `, SET DEFAULT ${newDefinition.constraints.defaultValue}`;
        }
      }

      await pool.query(`ALTER TABLE ${tableName} ALTER COLUMN ${columnName} ${alterDef}`);
      console.log(`✅ Column modified in ${tableName}: ${columnName}`);

      // Clear cache
      this.cachedTableInfo.delete(tableName);

      return { success: true, message: `Column ${columnName} modified in ${tableName}` };
    } catch (error: any) {
      console.error(`Error modifying column in ${tableName}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Drop column from table
   */
  async dropColumn(tableName: any, columnName: any) {
    try {
      await pool.query(`ALTER TABLE ${tableName} DROP COLUMN IF EXISTS ${columnName}`);
      console.log(`✅ Column dropped from ${tableName}: ${columnName}`);

      // Clear cache
      this.cachedTableInfo.delete(tableName);

      return { success: true, message: `Column ${columnName} dropped from ${tableName}` };
    } catch (error: any) {
      console.error(`Error dropping column from ${tableName}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Validate data against schema
   */
  validateData(tableName: any, data: any) {
    const schema = this.getSchema(tableName);
    if (!schema) {
      return { valid: false, error: `Schema not found for table: ${tableName}` };
    }

    const errors: any[] = [];

    for (const column of schema.columns) {
      const value = data[column.name];

      // Check required fields
      if (column.constraints?.notNull && (value === undefined || value === null)) {
        errors.push(`Field '${column.name}' is required`);
        continue;
      }

      // Type validation
      if (value !== undefined && value !== null) {
        if (column.type === 'INTEGER' && !Number.isInteger(Number(value))) {
          errors.push(`Field '${column.name}' must be an integer`);
        }
        if (column.type === 'BOOLEAN' && typeof value !== 'boolean') {
          errors.push(`Field '${column.name}' must be a boolean`);
        }
        if (column.type === 'JSONB' && typeof value === 'string') {
          try {
            JSON.parse(value);
          } catch (e) {
            errors.push(`Field '${column.name}' must be valid JSON`);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Sync table with schema (create or update)
   */
  async syncTable(tableName: any) {
    const schema = this.getSchema(tableName);
    if (!schema) {
      return { success: false, error: `Schema not found for table: ${tableName}` };
    }

    const tableExists = await this.tableExists(tableName);

    if (!tableExists) {
      return await this.createTable(tableName, schema);
    }

    // Compare existing structure with schema and update
    const existingStructure = await this.getTableStructure(tableName);
    const schemaColumns = schema.columns;

    // Add missing columns
    for (const schemaCol of schemaColumns) {
      const exists = existingStructure.some((col: any) => col.name === schemaCol.name);
      if (!exists) {
        const result = await this.addColumn(tableName, schemaCol);
        if (!result.success) return result;
      }
    }

    return { success: true, message: `Table ${tableName} synced with schema` };
  }

  /**
   * Initialize all registered schemas
   */
  async initializeAll() {
    const results: any[] = [];
    for (const [tableName, schema] of this.schemas.entries()) {
      const result = await this.syncTable(tableName);
      results.push({ tableName, ...result });
    }
    return results;
  }

  /**
   * Get all registered schemas
   */
  getAllSchemas() {
    return Array.from(this.schemas.entries()).map(([name, schema]: any) => ({
      name,
      ...schema
    }));
  }

  /**
   * Clear schema cache
   */
  clearCache() {
    this.cachedTableInfo.clear();
  }
}

// Export singleton instance
const schemaManager = new SchemaManager();

// Register default schemas
schemaManager.registerSchema('users', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'email', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'password_hash', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'role', type: 'VARCHAR(50)', constraints: { defaultValue: "'user'", notNull: true } },
    { name: 'subscription_tier', type: 'VARCHAR(50)', constraints: { defaultValue: "'free'", notNull: true } },
    { name: 'credits', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'email_verified', type: 'BOOLEAN', constraints: { defaultValue: 'false', notNull: true } },
    { name: 'last_login', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'daily_credits_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'daily_images_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'daily_messages_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'total_credits_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'total_actions', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'free_images_remaining', type: 'INTEGER', constraints: { defaultValue: '1', notNull: true } },
    { name: 'free_images_reset_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'monthly_images_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'subscription_started_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'subscription_expires_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'subscription_provider', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'last_credit_reset', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'next_credit_reset_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'deleted_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['email'], unique: true },
    { columns: ['subscription_tier'] },
    { columns: ['created_at'] },
    { columns: ['deleted_at'] }
  ]
});
schemaManager.registerSchema('email_otps', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'email', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'otp_hash', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'expires_at', type: 'TIMESTAMP', constraints: { notNull: true } },
    { name: 'used', type: 'BOOLEAN', constraints: { defaultValue: 'false', notNull: true } },
    { name: 'attempts', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['email'] },
    { columns: ['expires_at'] }
  ]
});

schemaManager.registerSchema('user_auth_providers', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'provider_user_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['provider', 'provider_user_id'], unique: true }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('usage_logs', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'model', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'credits_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'tokens_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'service', type: 'VARCHAR(80)', constraints: { nullable: true } },
    { name: 'credit_transaction_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['type'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('chats', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'title', type: 'VARCHAR(500)', constraints: { nullable: true } },
    { name: 'model', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'project_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { name: 'idx_chats_user_updated', columns: ['user_id', 'updated_at DESC'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('payments', {
  version: 3,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'customer_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'subscription_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'amount', type: 'DECIMAL(10,2)', constraints: { notNull: true } },
    { name: 'tax_amount', type: 'DECIMAL(10,2)', constraints: { defaultValue: '0' } },
    { name: 'discount_amount', type: 'DECIMAL(10,2)', constraints: { defaultValue: '0' } },
    { name: 'total_amount', type: 'DECIMAL(10,2)', constraints: { nullable: true } },
    { name: 'currency', type: 'VARCHAR(10)', constraints: { defaultValue: "'USD'", notNull: true } },
    { name: 'payment_type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'pending'", notNull: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'provider_order_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'provider_payment_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'provider_subscription_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'razorpay_order_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'paid_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'idempotency_key', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'invoice_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'auto_renew', type: 'BOOLEAN', constraints: { defaultValue: 'false', notNull: true } },
    { name: 'metadata', type: 'JSONB', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['status'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['subscription_id'], references: 'subscriptions', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['customer_id'], references: 'customers', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('subscriptions', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'customer_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'paypal_subscription_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'paypal_customer_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'razorpay_subscription_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'razorpay_customer_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'plan', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'billing_period', type: 'VARCHAR(20)', constraints: { defaultValue: "'monthly'", notNull: true } },
    { name: 'currency', type: 'VARCHAR(10)', constraints: { nullable: true } },
    { name: 'plan_credits', type: 'BIGINT', constraints: { defaultValue: '0', notNull: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'pending'", notNull: true } },
    { name: 'start_date', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'next_billing_date', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'cancel_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'cancelled_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'cancel_at_period_end', type: 'BOOLEAN', constraints: { defaultValue: 'false', notNull: true } },
    { name: 'trial_start', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'trial_end', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'current_period_start', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'current_period_end', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'provider_plan_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['provider'] },
    { columns: ['paypal_subscription_id'] },
    { columns: ['razorpay_subscription_id'] },
    { columns: ['status'] },
    { columns: ['next_billing_date'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['customer_id'], references: 'customers', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('billing_plans', {
  version: 1,
  columns: [
    { name: 'plan_key', type: 'VARCHAR(100)', constraints: { primaryKey: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'provider_plan_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ]
});

schemaManager.registerSchema('video_render_jobs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'pending'", notNull: true } },
    { name: 'metadata', type: 'JSONB', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['status'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('ai_model_configs', {
  version: 1,
  columns: [
    { name: 'model_id', type: 'VARCHAR(255)', constraints: { primaryKey: true } },
    { name: 'is_active', type: 'BOOLEAN', constraints: { defaultValue: 'true', notNull: true } },
    { name: 'config', type: 'JSONB', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['is_active'] }
  ]
});

schemaManager.registerSchema('guest_usage', {
  version: 1,
  columns: [
    { name: 'guest_id', type: 'VARCHAR(255)', constraints: { primaryKey: true } },
    { name: 'date', type: 'DATE', constraints: { defaultValue: 'CURRENT_DATE', notNull: true } },
    { name: 'count', type: 'INTEGER', constraints: { defaultValue: '1', notNull: true } },
    { name: 'last_seen', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['date'] },
    { columns: ['last_seen'] }
  ]
});

schemaManager.registerSchema('ai_requests', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'model', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'tokens_input', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'tokens_output', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'provider_cost', type: 'DECIMAL(10,4)', constraints: { defaultValue: '0', notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['model'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'], nullable: true }
  ]
});

schemaManager.registerSchema('chat_messages', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'chat_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'role', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'content', type: 'TEXT', constraints: { notNull: true } },
    { name: 'model', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'tokens_used', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb", notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['chat_id'] },
    { name: 'idx_chat_messages_chat_created', columns: ['chat_id', 'created_at ASC', 'id ASC'] },
    { name: 'idx_chat_messages_user_chat', columns: ['user_id', 'chat_id'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['chat_id'], references: 'chats', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('image_generations', {
  version: 3,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'chat_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'message_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'prompt', type: 'TEXT', constraints: { notNull: true } },
    { name: 'image_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'style', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'width', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'height', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'negative_prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'generation_time_ms', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'reference_image_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'reference_type', type: 'VARCHAR(32)', constraints: { nullable: true } },
    { name: 'reference_source', type: 'VARCHAR(32)', constraints: { nullable: true } },
    { name: 'reference_strength', type: 'NUMERIC(4, 3)', constraints: { nullable: true } },
    { name: 'is_favorite', type: 'BOOLEAN', constraints: { defaultValue: 'false', notNull: true } },
    { name: 'cache_key', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { name: 'idx_image_generations_message', columns: ['message_id'], unique: true },
    { name: 'idx_image_generations_chat', columns: ['chat_id', 'created_at DESC'] },
    { name: 'idx_image_generations_user_reference_created', columns: ['user_id', 'reference_type', 'created_at DESC'] },
    { name: 'idx_image_generations_user_created', columns: ['user_id', 'created_at'] },
    { name: 'idx_image_generations_created_desc', columns: ['created_at DESC'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['chat_id'], references: 'chats', referencedColumns: ['id'], nullable: true },
    { type: 'foreign_key', columns: ['message_id'], references: 'chat_messages', referencedColumns: ['id'], nullable: true }
  ]
});


schemaManager.registerSchema('video_editor_projects', {
  version: 1,
  columns: [
    { name: 'id', type: 'VARCHAR(255)', constraints: { primaryKey: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true, defaultValue: "'Untitled video'" } },
    { name: 'duration', type: 'INTEGER', constraints: { notNull: true, defaultValue: '30' } },
    { name: 'project_data', type: 'JSONB', constraints: { notNull: true, defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' } }
  ]
});

schemaManager.registerSchema('video_editor_assets', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'project_id', type: 'VARCHAR(255)', constraints: { defaultValue: "'local-draft'" } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'url', type: 'VARCHAR(1000)', constraints: { notNull: true } },
    { name: 'asset_data', type: 'JSONB', constraints: { notNull: true, defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['project_id'] },
    { columns: ['type'] }
  ]
});

schemaManager.registerSchema('video_clip_fx', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'project_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'clip_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'fx_type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'intensity', type: 'INTEGER', constraints: { defaultValue: '100' } },
    { name: 'settings_json', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['project_id'] },
    { columns: ['clip_id'] }
  ]
});

schemaManager.registerSchema('audio_generations', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'chat_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'message_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'prompt', type: 'TEXT', constraints: { notNull: true } },
    { name: 'title', type: 'VARCHAR(500)', constraints: { nullable: true } },
    { name: 'genre', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'audio_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'cover_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'duration', type: 'VARCHAR(20)', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'lyrics', type: 'TEXT', constraints: { nullable: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'completed'", notNull: true } },
    { name: 'generation_time_ms', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'audio_type', type: 'VARCHAR(80)', constraints: { defaultValue: "'music'" } },
    { name: 'voice_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'settings', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'parent_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'download_count', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'last_downloaded_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { name: 'idx_audio_generations_message', columns: ['message_id'], unique: true },
    { name: 'idx_audio_generations_chat', columns: ['chat_id', 'created_at DESC'] },
    { name: 'idx_audio_generations_user_created', columns: ['user_id', 'created_at'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['chat_id'], references: 'chats', referencedColumns: ['id'], nullable: true },
    { type: 'foreign_key', columns: ['message_id'], references: 'chat_messages', referencedColumns: ['id'], nullable: true }
  ]
});

schemaManager.registerSchema('audio_downloads', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'audio_generation_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'download_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'file_name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'audio_type', type: 'VARCHAR(80)', constraints: { nullable: true } },
    { name: 'ip_address', type: 'VARCHAR(64)', constraints: { nullable: true } },
    { name: 'user_agent', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['audio_generation_id'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['audio_generation_id'], references: 'audio_generations', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('user_sessions', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'refresh_token', type: 'VARCHAR(512)', constraints: { notNull: true, unique: true } },
    { name: 'device_info', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'expires_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { notNull: true } },
    { name: 'revoked_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['refresh_token'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('user_tokens', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'token_hash', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'expires_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { notNull: true } },
    { name: 'used_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['token_hash'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('api_keys', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'key_hash', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'key_prefix', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'permissions', type: 'TEXT[]', constraints: { defaultValue: "'{}'::text[]" } },
    { name: 'rate_limit', type: 'INTEGER', constraints: { defaultValue: '60' } },
    { name: 'expires_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'last_used_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'enabled', type: 'BOOLEAN', constraints: { defaultValue: 'true' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['key_hash'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('projects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { defaultValue: "'image'" } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'deleted_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('editor_projects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { defaultValue: "'Untitled Project'" } },
    { name: 'layers', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'image_info', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('editor_snapshots', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'project_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'snapshot_data', type: 'JSONB', constraints: { notNull: true, defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['project_id'], references: 'editor_projects', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('video_projects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { defaultValue: "'Untitled Video Project'" } },
    { name: 'title', type: 'VARCHAR(255)', constraints: { defaultValue: "'Untitled Project'" } },
    { name: 'settings', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'width', type: 'INT', constraints: { defaultValue: '1920' } },
    { name: 'height', type: 'INT', constraints: { defaultValue: '1080' } },
    { name: 'fps', type: 'INT', constraints: { defaultValue: '30' } },
    { name: 'duration', type: 'NUMERIC(8, 2)', constraints: { defaultValue: '0' } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('message_embeddings', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'message_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'chat_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'content', type: 'TEXT', constraints: { notNull: true } },
    { name: 'embedding', type: 'vector(3072)', constraints: { notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['chat_id'] },
    { columns: ['user_id'] },
    { columns: ['message_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['message_id'], references: 'chat_messages', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['chat_id'], references: 'chats', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('media_assets', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'storage_key', type: 'TEXT', constraints: { notNull: true } },
    { name: 'original_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'cdn_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'mime_type', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'file_size', type: 'BIGINT', constraints: { nullable: true } },
    { name: 'checksum', type: 'VARCHAR(128)', constraints: { nullable: true, unique: true } },
    { name: 'width', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'height', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'duration', type: 'NUMERIC', constraints: { nullable: true } },
    { name: 'processing_status', type: 'VARCHAR(50)', constraints: { defaultValue: "'completed'" } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('editor_actions', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'action_type', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'original_image_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'result_image_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('image_upscales', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'original_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'result_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'scale', type: 'INTEGER', constraints: { notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('video_generations', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'chat_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'message_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'prompt', type: 'TEXT', constraints: { notNull: true } },
    { name: 'style', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'video_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'duration', type: 'NUMERIC', constraints: { nullable: true } },
    { name: 'width', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'height', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'completed'", notNull: true } },
    { name: 'job_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'negative_prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'quality', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'generation_time_ms', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'aspect_ratio', type: 'VARCHAR(20)', constraints: { nullable: true } },
    { name: 'include_audio', type: 'BOOLEAN', constraints: { defaultValue: 'false' } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'is_favorite', type: 'BOOLEAN', constraints: { defaultValue: 'false' } },
    { name: 'cache_key', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { name: 'idx_video_generations_message', columns: ['message_id'], unique: true },
    { name: 'idx_video_generations_chat', columns: ['chat_id', 'created_at DESC'] },
    { name: 'idx_video_generations_user_created', columns: ['user_id', 'created_at'] },
    { name: 'idx_video_generations_created_desc', columns: ['created_at DESC'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['chat_id'], references: 'chats', referencedColumns: ['id'], nullable: true },
    { type: 'foreign_key', columns: ['message_id'], references: 'chat_messages', referencedColumns: ['id'], nullable: true }
  ]
});

schemaManager.registerSchema('jobs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'type', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'pending'", notNull: true } },
    { name: 'payload', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'error', type: 'TEXT', constraints: { nullable: true } },
    { name: 'priority', type: 'SMALLINT', constraints: { defaultValue: '5' } },
    { name: 'worker_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'retry_after', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('usage', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'amount', type: 'NUMERIC', constraints: { defaultValue: '0' } },
    { name: 'text_tokens', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'image_count', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'video_count', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'date', type: 'DATE', constraints: { defaultValue: 'CURRENT_DATE' } },
    { name: 'chat_count', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'tokens_used', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'credits_used', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('credit_transactions', {
  version: 2,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'amount', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'reason', type: 'TEXT', constraints: { nullable: true } },
    { name: 'grant_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'payment_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'service', type: 'VARCHAR(80)', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb", notNull: true } },
    { name: 'idempotency_key', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { name: 'idx_credit_transactions_user_idempotency', columns: ['user_id', 'idempotency_key'], unique: true }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('credit_grants', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'payment_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'subscription_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'source', type: 'VARCHAR(40)', constraints: { notNull: true } },
    { name: 'service', type: 'VARCHAR(80)', constraints: { nullable: true } },
    { name: 'credits_granted', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'credits_remaining', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { defaultValue: "'active'", notNull: true } },
    { name: 'expires_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'idempotency_key', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb", notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['user_id', 'service'] },
    { columns: ['payment_id'] },
    { columns: ['status'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('credit_consumptions', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'grant_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'credit_transaction_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'amount', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'service', type: 'VARCHAR(80)', constraints: { nullable: true } },
    { name: 'reason', type: 'TEXT', constraints: { nullable: true } },
    { name: 'model', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb", notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['grant_id'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['grant_id'], references: 'credit_grants', referencedColumns: ['id'], nullable: true }
  ]
});

schemaManager.registerSchema('ai_jobs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'client_request_id', type: 'VARCHAR(255)' },
    { name: 'type', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { notNull: true, defaultValue: "'pending'" } },
    { name: 'estimated_cost', type: 'BIGINT', constraints: { notNull: true, defaultValue: '0' } },
    { name: 'actual_cost', type: 'BIGINT' },
    { name: 'reservation_transaction_id', type: 'UUID' },
    { name: 'provider', type: 'VARCHAR(100)' },
    { name: 'provider_job_id', type: 'VARCHAR(255)' },
    { name: 'record_id', type: 'UUID' },
    { name: 'input', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'output', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'error', type: 'JSONB' },
    { name: 'created_at', type: 'TIMESTAMPTZ', constraints: { notNull: true, defaultValue: 'NOW()' } },
    { name: 'started_at', type: 'TIMESTAMPTZ' },
    { name: 'completed_at', type: 'TIMESTAMPTZ' }
  ],
  indexes: [
    { columns: ['user_id', 'client_request_id'], unique: true, where: 'client_request_id IS NOT NULL' },
    { columns: ['user_id', 'status'] },
    { columns: ['created_at'], order: 'DESC' },
    { columns: ['reservation_transaction_id'], where: 'reservation_transaction_id IS NOT NULL' }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'check', name: 'ai_job_status', expression: "status IN ('pending', 'reserved', 'processing', 'completed', 'failed', 'cancelled')" }
  ]
});

schemaManager.registerSchema('billing_webhook_events', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'provider', type: 'VARCHAR(40)', constraints: { notNull: true } },
    { name: 'event_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'event_type', type: 'VARCHAR(120)', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { defaultValue: "'processing'", notNull: true } },
    { name: 'payload', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb", notNull: true } },
    { name: 'error', type: 'TEXT', constraints: { nullable: true } },
    { name: 'processed_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['provider', 'event_id'], unique: true },
    { columns: ['created_at'] }
  ]
});

schemaManager.registerSchema('banned_ips', {
  version: 1,
  columns: [
    { name: 'id', type: 'SERIAL', constraints: { primaryKey: true } },
    { name: 'ip', type: 'VARCHAR(45)', constraints: { notNull: true, unique: true } },
    { name: 'reason', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ]
});

schemaManager.registerSchema('realtime_events', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'project_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'event_type', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'payload', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['project_id'], references: 'projects', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('rate_limits', {
  version: 1,
  columns: [
    { name: 'key', type: 'TEXT', constraints: { primaryKey: true } },
    { name: 'requests', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'window_start', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'expires_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } }
  ]
});

schemaManager.registerSchema('api_usage', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'api_key_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'requests', type: 'INTEGER', constraints: { defaultValue: '0' } },
    { name: 'tokens_used', type: 'BIGINT', constraints: { defaultValue: '0' } },
    { name: 'date', type: 'DATE', constraints: { defaultValue: 'CURRENT_DATE' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['api_key_id'], references: 'api_keys', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('ai_model_routing', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'model_name', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'priority', type: 'INTEGER', constraints: { defaultValue: '1' } },
    { name: 'cost_per_input_token', type: 'NUMERIC(12,8)', constraints: { nullable: true } },
    { name: 'cost_per_output_token', type: 'NUMERIC(12,8)', constraints: { nullable: true } },
    { name: 'max_context', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'enabled', type: 'BOOLEAN', constraints: { defaultValue: 'true' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ]
});

schemaManager.registerSchema('plugins', {
  version: 1,
  columns: [
    { name: 'id', type: 'SERIAL', constraints: { primaryKey: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'description', type: 'TEXT', constraints: { nullable: true } },
    { name: 'category', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'is_enabled', type: 'BOOLEAN', constraints: { defaultValue: 'true' } },
    { name: 'config', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ]
});

schemaManager.registerSchema('provider_webhooks', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'provider', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'event_type', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'event_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'payload', type: 'JSONB', constraints: { nullable: true } },
    { name: 'processed', type: 'BOOLEAN', constraints: { defaultValue: 'false' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ]
});

schemaManager.registerSchema('feedback', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'message_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'rating', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'feedback_type', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'comment', type: 'TEXT', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('error_logs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'error_type', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'error_message', type: 'TEXT', constraints: { nullable: true } },
    { name: 'stack_trace', type: 'TEXT', constraints: { nullable: true } },
    { name: 'request_path', type: 'TEXT', constraints: { nullable: true } },
    { name: 'request_body', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('moderation_logs', {
  version: 1,
  columns: [
    { name: 'id', type: 'SERIAL', constraints: { primaryKey: true } },
    { name: 'action', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'ip', type: 'VARCHAR(45)', constraints: { nullable: true } },
    { name: 'user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'reason', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('admin_settings', {
  version: 1,
  columns: [
    { name: 'id', type: 'SERIAL', constraints: { primaryKey: true } },
    { name: 'key', type: 'VARCHAR(255)', constraints: { notNull: true, unique: true } },
    { name: 'value', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ]
});

schemaManager.registerSchema('audit_logs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'admin_user_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'action', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'target_type', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'target_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['admin_user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('help_requests', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'subject', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'message', type: 'TEXT', constraints: { notNull: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'open'" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('problem_reports', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'title', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'description', type: 'TEXT', constraints: { notNull: true } },
    { name: 'category', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'priority', type: 'VARCHAR(50)', constraints: { defaultValue: "'Medium'" } },
    { name: 'steps_to_reproduce', type: 'TEXT', constraints: { nullable: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'open'" } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('video_effects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'project_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'effect_type', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'start_time', type: 'REAL', constraints: { nullable: true } },
    { name: 'end_time', type: 'REAL', constraints: { nullable: true } },
    { name: 'settings_json', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'asset_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['project_id'] }
  ]
});

schemaManager.registerSchema('audio_effects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'project_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'clip_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'volume', type: 'REAL', constraints: { defaultValue: '1' } },
    { name: 'fade_in', type: 'REAL', constraints: { defaultValue: '0' } },
    { name: 'fade_out', type: 'REAL', constraints: { defaultValue: '0' } },
    { name: 'noise_reduction', type: 'BOOLEAN', constraints: { defaultValue: 'false' } },
    { name: 'voice_enhance', type: 'BOOLEAN', constraints: { defaultValue: 'false' } },
    { name: 'normalize_vol', type: 'BOOLEAN', constraints: { defaultValue: 'true' } },
    { name: 'eq', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'compressor', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['project_id'] },
    { columns: ['clip_id'] }
  ]
});

schemaManager.registerSchema('video_to_sfx_pipelines', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'project_id', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'video_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'video_duration', type: 'REAL', constraints: { defaultValue: '0' } },
    { name: 'scene_detections', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'selected_categories', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'generated_layers', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'completed'", notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['project_id'] },
    { columns: ['created_at'] }
  ]
});

schemaManager.registerSchema('custom_voices', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'voice_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'description', type: 'TEXT', constraints: { nullable: true } },
    { name: 'sample_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { defaultValue: "'elevenlabs'" } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ]
});

schemaManager.registerSchema('audio_projects', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'title', type: 'VARCHAR(255)', constraints: { defaultValue: "'Untitled Studio Project'" } },
    { name: 'tracks_json', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'audio_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'duration', type: 'NUMERIC', constraints: { defaultValue: '0' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ]
});

schemaManager.registerSchema('audio_dialogues', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'title', type: 'VARCHAR(255)', constraints: { defaultValue: "'Untitled Dialogue'" } },
    { name: 'script_json', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'audio_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'duration', type: 'NUMERIC', constraints: { defaultValue: '0' } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ]
});

schemaManager.registerSchema('audio_transcripts', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'audio_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'transcript_text', type: 'TEXT', constraints: { notNull: true } },
    { name: 'words_json', type: 'JSONB', constraints: { defaultValue: "'[]'::jsonb" } },
    { name: 'srt_text', type: 'TEXT', constraints: { nullable: true } },
    { name: 'vtt_text', type: 'TEXT', constraints: { nullable: true } },
    { name: 'language', type: 'VARCHAR(20)', constraints: { defaultValue: "'en'" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['audio_id'] }
  ]
});

schemaManager.registerSchema('audio_dubbing_jobs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'source_audio_url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'target_language', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'dubbed_audio_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'completed'" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ]
});

schemaManager.registerSchema('audio_pronunciations', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'word', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'alias', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ]
});

schemaManager.registerSchema('customers', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'gateway', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'gateway_customer_id', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'email', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'phone', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['gateway_customer_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('billing_addresses', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'customer_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'full_name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'company_name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'address_line_1', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'address_line_2', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'city', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'state', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'postal_code', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'country', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'tax_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'tax_id_type', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'is_default', type: 'BOOLEAN', constraints: { defaultValue: 'true', notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['customer_id'], references: 'customers', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('invoices', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'subscription_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'payment_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'invoice_number', type: 'VARCHAR(100)', constraints: { notNull: true, unique: true } },
    { name: 'subtotal', type: 'DECIMAL(10,2)', constraints: { notNull: true } },
    { name: 'discount', type: 'DECIMAL(10,2)', constraints: { defaultValue: '0', notNull: true } },
    { name: 'tax', type: 'DECIMAL(10,2)', constraints: { defaultValue: '0', notNull: true } },
    { name: 'total', type: 'DECIMAL(10,2)', constraints: { notNull: true } },
    { name: 'currency', type: 'VARCHAR(10)', constraints: { notNull: true } },
    { name: 'billing_name', type: 'VARCHAR(255)', constraints: { nullable: true } },
    { name: 'billing_address', type: 'JSONB', constraints: { nullable: true } },
    { name: 'tax_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'status', type: 'VARCHAR(50)', constraints: { defaultValue: "'issued'", notNull: true } },
    { name: 'issued_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'due_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'paid_at', type: 'TIMESTAMP', constraints: { nullable: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['invoice_number'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['payment_id'], references: 'payments', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('coupons', {
  version: 1,
  columns: [
    { name: 'code', type: 'VARCHAR(50)', constraints: { primaryKey: true } },
    { name: 'discount_type', type: 'VARCHAR(50)', constraints: { notNull: true } }, // 'percentage' or 'fixed'
    { name: 'discount_value', type: 'DECIMAL(10,2)', constraints: { notNull: true } },
    { name: 'currency', type: 'VARCHAR(10)', constraints: { nullable: true } },
    { name: 'duration', type: 'VARCHAR(50)', constraints: { defaultValue: "'once'", notNull: true } }, // 'once', 'repeating', 'forever'
    { name: 'max_redemptions', type: 'INTEGER', constraints: { nullable: true } },
    { name: 'redeemed_count', type: 'INTEGER', constraints: { defaultValue: '0', notNull: true } },
    { name: 'starts_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'expires_at', type: 'TIMESTAMP', constraints: { nullable: true } },
    { name: 'active', type: 'BOOLEAN', constraints: { defaultValue: 'true', notNull: true } }
  ],
  indexes: [
    { columns: ['active'] }
  ]
});

schemaManager.registerSchema('credit_buckets', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'subscription_id', type: 'UUID', constraints: { nullable: true } },
    { name: 'credits_granted', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'credits_used', type: 'BIGINT', constraints: { defaultValue: '0', notNull: true } },
    { name: 'credits_remaining', type: 'BIGINT', constraints: { notNull: true } },
    { name: 'period_start', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } },
    { name: 'period_end', type: 'TIMESTAMP', constraints: { notNull: true } },
    { name: 'source', type: 'VARCHAR(100)', constraints: { notNull: true } }, // 'subscription', 'addon', 'admin_grant'
    { name: 'created_at', type: 'TIMESTAMP', constraints: { defaultValue: 'NOW()', notNull: true } }
  ],
  indexes: [
    { columns: ['user_id'] },
    { columns: ['period_end'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('audio_favorites', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'audio_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id', 'audio_id'], unique: true },
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['audio_id'], references: 'audio_generations', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('audio_playlists', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(255)', constraints: { notNull: true } },
    { name: 'description', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

schemaManager.registerSchema('audio_playlist_songs', {
  version: 1,
  columns: [
    { name: 'id', type: 'UUID', constraints: { primaryKey: true, defaultValue: 'gen_random_uuid()' } },
    { name: 'playlist_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'audio_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'added_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['playlist_id', 'audio_id'], unique: true },
    { columns: ['playlist_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['playlist_id'], references: 'audio_playlists', referencedColumns: ['id'] },
    { type: 'foreign_key', columns: ['audio_id'], references: 'audio_generations', referencedColumns: ['id'] }
  ]
});

// ── Dynamic Provider Models ──
schemaManager.registerSchema('provider_models', {
  version: 1,
  columns: [
    { name: 'id', type: 'VARCHAR(100)', constraints: { primaryKey: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'modality', type: 'VARCHAR(30)', constraints: { notNull: true } },
    { name: 'name', type: 'VARCHAR(150)', constraints: { notNull: true } },
    { name: 'capability', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'quality', type: 'INT', constraints: { defaultValue: '3' } },
    { name: 'cost_factor', type: 'NUMERIC(6, 3)', constraints: { defaultValue: '1.0' } },
    { name: 'latency_ms', type: 'INT', constraints: { defaultValue: '1500' } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { defaultValue: "'active'" } },
    { name: 'context_window', type: 'INT', constraints: { nullable: true } },
    { name: 'max_duration', type: 'INT', constraints: { nullable: true } },
    { name: 'max_resolution', type: 'VARCHAR(30)', constraints: { nullable: true } },
    { name: 'supported_tasks', type: 'TEXT[]', constraints: { defaultValue: "ARRAY[]::TEXT[]" } },
    { name: 'fallback_models', type: 'TEXT[]', constraints: { defaultValue: "ARRAY[]::TEXT[]" } },
    { name: 'is_active', type: 'BOOLEAN', constraints: { defaultValue: 'true' } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['modality'] },
    { columns: ['capability'] },
    { columns: ['is_active'] }
  ]
});

// ── Provider Health ──
schemaManager.registerSchema('provider_health', {
  version: 1,
  columns: [
    { name: 'id', type: 'SERIAL', constraints: { primaryKey: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true, unique: true } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { defaultValue: "'healthy'" } },
    { name: 'latency_ms', type: 'INT', constraints: { defaultValue: '0' } },
    { name: 'error_rate', type: 'NUMERIC(5, 4)', constraints: { defaultValue: '0.0000' } },
    { name: 'success_count', type: 'BIGINT', constraints: { defaultValue: '0' } },
    { name: 'error_count', type: 'BIGINT', constraints: { defaultValue: '0' } },
    { name: 'consecutive_failures', type: 'INT', constraints: { defaultValue: '0' } },
    { name: 'last_checked_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'last_error', type: 'TEXT', constraints: { nullable: true } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['provider'] },
    { columns: ['status'] }
  ]
});

// ── Unified Creative Assets ──
schemaManager.registerSchema('assets', {
  version: 1,
  columns: [
    { name: 'id', type: 'VARCHAR(100)', constraints: { primaryKey: true } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'project_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'type', type: 'VARCHAR(30)', constraints: { notNull: true } },
    { name: 'source', type: 'VARCHAR(50)', constraints: { defaultValue: "'upload'" } },
    { name: 'model', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'storage_key', type: 'TEXT', constraints: { nullable: true } },
    { name: 'mime_type', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'file_size', type: 'BIGINT', constraints: { defaultValue: '0' } },
    { name: 'duration', type: 'NUMERIC(8, 2)', constraints: { nullable: true } },
    { name: 'width', type: 'INT', constraints: { nullable: true } },
    { name: 'height', type: 'INT', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['user_id', 'type'] },
    { columns: ['project_id'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

// ── Asset Versions (Non-Destructive) ──
schemaManager.registerSchema('asset_versions', {
  version: 1,
  columns: [
    { name: 'id', type: 'VARCHAR(100)', constraints: { primaryKey: true } },
    { name: 'asset_id', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'version_num', type: 'INT', constraints: { defaultValue: '1' } },
    { name: 'parent_version_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'type', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'mask_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'operation', type: 'VARCHAR(50)', constraints: { nullable: true } },
    { name: 'parameters', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'url', type: 'TEXT', constraints: { notNull: true } },
    { name: 'thumbnail_url', type: 'TEXT', constraints: { nullable: true } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } }
  ],
  indexes: [
    { columns: ['asset_id'] },
    { columns: ['parent_version_id'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['asset_id'], references: 'assets', referencedColumns: ['id'] }
  ]
});

// ── Generations ──
schemaManager.registerSchema('generations', {
  version: 1,
  columns: [
    { name: 'id', type: 'VARCHAR(100)', constraints: { primaryKey: true } },
    { name: 'user_id', type: 'UUID', constraints: { notNull: true } },
    { name: 'project_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'type', type: 'VARCHAR(30)', constraints: { notNull: true } },
    { name: 'task', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'provider', type: 'VARCHAR(50)', constraints: { notNull: true } },
    { name: 'model', type: 'VARCHAR(100)', constraints: { notNull: true } },
    { name: 'mode', type: 'VARCHAR(20)', constraints: { defaultValue: "'auto'" } },
    { name: 'status', type: 'VARCHAR(30)', constraints: { defaultValue: "'pending'" } },
    { name: 'prompt', type: 'TEXT', constraints: { nullable: true } },
    { name: 'input_asset_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'output_asset_id', type: 'VARCHAR(100)', constraints: { nullable: true } },
    { name: 'credits_reserved', type: 'INT', constraints: { defaultValue: '0' } },
    { name: 'credits_used', type: 'INT', constraints: { defaultValue: '0' } },
    { name: 'provider_cost', type: 'NUMERIC(10, 4)', constraints: { defaultValue: '0' } },
    { name: 'latency_ms', type: 'INT', constraints: { defaultValue: '0' } },
    { name: 'error_message', type: 'TEXT', constraints: { nullable: true } },
    { name: 'metadata', type: 'JSONB', constraints: { defaultValue: "'{}'::jsonb" } },
    { name: 'created_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { defaultValue: 'NOW()' } },
    { name: 'completed_at', type: 'TIMESTAMP WITH TIME ZONE', constraints: { nullable: true } }
  ],
  indexes: [
    { columns: ['user_id', 'type'] },
    { columns: ['status'] },
    { columns: ['created_at'] }
  ],
  constraints: [
    { type: 'foreign_key', columns: ['user_id'], references: 'users', referencedColumns: ['id'] }
  ]
});

export default schemaManager;






