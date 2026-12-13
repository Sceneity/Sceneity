import express from 'express';
import schemaController from '../../controllers/admin/schemacontroller.js';
import { authMiddleware, requireAdmin } from '../../middlewares/authMiddleware.js';

const router = express.Router();

// All schema routes require admin authentication
router.use(authMiddleware, requireAdmin);

// Get all registered schemas
router.get('/', schemaController.getAllSchemas);

// Get table list from database
router.get('/tables', schemaController.getTableList);

// Get schema for specific table
router.get('/:tableName', schemaController.getTableSchema);

// Register new schema
router.post('/', schemaController.registerSchema);

// Update existing schema
router.put('/:tableName', schemaController.updateSchema);

// Sync table with schema
router.post('/:tableName/sync', schemaController.syncTable);

// Add column to table
router.post('/:tableName/columns', schemaController.addColumn);

// Modify column in table
router.put('/:tableName/columns/:columnName', schemaController.modifyColumn);

// Drop column from table
router.delete('/:tableName/columns/:columnName', schemaController.dropColumn);

// Validate data against schema
router.post('/:tableName/validate', schemaController.validateData);

// Initialize all schemas
router.post('/initialize/all', schemaController.initializeAllSchemas);

export default router;
