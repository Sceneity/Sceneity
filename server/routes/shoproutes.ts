import express from 'express';
import {
    analyzeProduct,
    searchPrices,
    compareProducts,
    askAboutProduct,
    shopAssistant,
    quickSearch,
    getTrendingProducts
} from '../controllers/shopcontroller.js';

const router = express.Router();

// Flash.co-style comprehensive product analysis
router.post('/analyze', analyzeProduct);

// Quick price search
router.post('/prices', searchPrices);

// Compare multiple products
router.post('/compare', compareProducts);

// Ask AI about a product
router.post('/ask', askAboutProduct);

// Shop Assistant - ChatGPT-like shopping research
router.post('/assistant', shopAssistant);

// Quick product search (for autocomplete/suggestions)
router.post('/search', quickSearch);

// Get trending products
router.get('/trending', getTrendingProducts);

export default router;

