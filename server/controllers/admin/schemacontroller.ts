import schemaManager from '../../config/schemaManager.js';

/**
 * Get all registered schemas
 */
export const getAllSchemas = async (req: any, res: any) => {
    try {
        const schemas = schemaManager.getAllSchemas();
        res.json({ schemas });
    } catch (err) {
        console.error('Get all schemas error:', err);
        res.status(500).json({ error: 'Failed to fetch schemas' });
    }
};

/**
 * Get schema for a specific table
 */
export const getTableSchema = async (req: any, res: any) => {
    try {
        const { tableName } = req.params;
        const schema = schemaManager.getSchema(tableName);
        
        if (!schema) {
            return res.status(404).json({ error: `Schema not found for table: ${tableName}` });
        }

        // Get actual table structure from database
        const tableStructure = await schemaManager.getTableStructure(tableName);
        const tableExists = await schemaManager.tableExists(tableName);

        res.json({ 
            schema,
            tableStructure,
            tableExists
        });
    } catch (err) {
        console.error('Get table schema error:', err);
        res.status(500).json({ error: 'Failed to fetch table schema' });
    }
};

/**
 * Register a new schema
 */
export const registerSchema = async (req: any, res: any) => {
    try {
        const { tableName, schema } = req.body;

        if (!tableName || !schema) {
            return res.status(400).json({ error: 'Table name and schema are required' });
        }

        if (!schema.columns || !Array.isArray(schema.columns)) {
            return res.status(400).json({ error: 'Schema must contain columns array' });
        }

        schemaManager.registerSchema(tableName, schema);
        
        // Sync the table with the new schema
        const syncResult = await schemaManager.syncTable(tableName);

        res.json({ 
            message: `Schema registered for table: ${tableName}`,
            syncResult 
        });
    } catch (err) {
        console.error('Register schema error:', err);
        res.status(500).json({ error: 'Failed to register schema' });
    }
};

/**
 * Update existing schema
 */
export const updateSchema = async (req: any, res: any) => {
    try {
        const { tableName } = req.params;
        const { schema } = req.body;

        if (!schema) {
            return res.status(400).json({ error: 'Schema data is required' });
        }

        const existingSchema = schemaManager.getSchema(tableName);
        if (!existingSchema) {
            return res.status(404).json({ error: `Schema not found for table: ${tableName}` });
        }

        // Update schema with new version
        const updatedSchema = {
            ...schema,
            version: (existingSchema.version || 1) + 1,
            updatedAt: new Date().toISOString()
        };

        schemaManager.registerSchema(tableName, updatedSchema);
        
        // Sync the table with the updated schema
        const syncResult = await schemaManager.syncTable(tableName);

        res.json({ 
            message: `Schema updated for table: ${tableName}`,
            version: updatedSchema.version,
            syncResult 
        });
    } catch (err) {
        console.error('Update schema error:', err);
        res.status(500).json({ error: 'Failed to update schema' });
    }
};

/**
 * Sync table with schema
 */
export const syncTable = async (req: any, res: any) => {
    try {
        const { tableName } = req.params;
        const result = await schemaManager.syncTable(tableName);
        res.json(result);
    } catch (err) {
        console.error('Sync table error:', err);
        res.status(500).json({ error: 'Failed to sync table' });
    }
};

/**
 * Add column to table
 */
export const addColumn = async (req: any, res: any) => {
    try {
        const { tableName } = req.params;
        const { column } = req.body;

        if (!column || !column.name || !column.type) {
            return res.status(400).json({ error: 'Column name and type are required' });
        }

        const result = await schemaManager.addColumn(tableName, column);
        res.json(result);
    } catch (err) {
        console.error('Add column error:', err);
        res.status(500).json({ error: 'Failed to add column' });
    }
};

/**
 * Modify column in table
 */
export const modifyColumn = async (req: any, res: any) => {
    try {
        const { tableName, columnName } = req.params;
        const { newDefinition } = req.body;

        if (!newDefinition) {
            return res.status(400).json({ error: 'New definition is required' });
        }

        const result = await schemaManager.modifyColumn(tableName, columnName, newDefinition);
        res.json(result);
    } catch (err) {
        console.error('Modify column error:', err);
        res.status(500).json({ error: 'Failed to modify column' });
    }
};

/**
 * Drop column from table
 */
export const dropColumn = async (req: any, res: any) => {
    try {
        const { tableName, columnName } = req.params;
        const result = await schemaManager.dropColumn(tableName, columnName);
        res.json(result);
    } catch (err) {
        console.error('Drop column error:', err);
        res.status(500).json({ error: 'Failed to drop column' });
    }
};

/**
 * Validate data against schema
 */
export const validateData = async (req: any, res: any) => {
    try {
        const { tableName } = req.params;
        const { data } = req.body;

        if (!data) {
            return res.status(400).json({ error: 'Data is required' });
        }

        const validation = schemaManager.validateData(tableName, data);
        res.json(validation);
    } catch (err) {
        console.error('Validate data error:', err);
        res.status(500).json({ error: 'Failed to validate data' });
    }
};

/**
 * Initialize all schemas
 */
export const initializeAllSchemas = async (req: any, res: any) => {
    try {
        const results = await schemaManager.initializeAll();
        res.json({ 
            message: 'All schemas initialized',
            results 
        });
    } catch (err) {
        console.error('Initialize all schemas error:', err);
        res.status(500).json({ error: 'Failed to initialize schemas' });
    }
};

/**
 * Get table list from database
 */
export const getTableList = async (req: any, res: any) => {
    try {
        const pool = (await import('../../config/db.js')).default;
        const result = await pool.query(
            `SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public' 
             ORDER BY table_name`
        );
        res.json({ 
            tables: result.rows.map(row => row.table_name) 
        });
    } catch (err) {
        console.error('Get table list error:', err);
        res.status(500).json({ error: 'Failed to fetch table list' });
    }
};

export default {
    getAllSchemas,
    getTableSchema,
    registerSchema,
    updateSchema,
    syncTable,
    addColumn,
    modifyColumn,
    dropColumn,
    validateData,
    initializeAllSchemas,
    getTableList
};
