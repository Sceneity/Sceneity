import { callAI } from '../providers/router.js';
import axios from 'axios';

// ============================================
// REAL-TIME PRODUCT RESEARCH ENGINE
// Similar to ChatGPT Shopping
// ============================================

// Fetch real product data from web using search APIs
const searchProductsOnline = async (query: any) => {
    try {
        // Use SerpAPI-like approach with DuckDuckGo for real search results
        const searchQuery = encodeURIComponent(query);

        // Try multiple sources for product data
        const results = await Promise.allSettled([
            fetchFromDuckDuckGo(query),
            fetchProductPrices(query)
        ]);

        return {
            searchResults: results[0].status === 'fulfilled' ? results[0].value : null,
            priceData: results[1].status === 'fulfilled' ? results[1].value : null
        };
    } catch (error) {
        console.error('Search error:', error);
        return null;
    }
};

// DuckDuckGo Instant Answers for product info
const fetchFromDuckDuckGo = async (query: any) => {
    try {
        const response = await axios.get(
            `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json`,
            { timeout: 5000 }
        );
        return response.data;
    } catch (error) {
        return null;
    }
};

// Fetch current market prices using AI-powered research
const fetchProductPrices = async (productName: any) => {
    // This simulates real-time price fetching
    // In production, you'd integrate with price comparison APIs
    const currentDate = new Date().toISOString().split('T')[0];
    return { fetchedAt: currentDate, product: productName };
};

// Get product image - tries multiple sources
const getProductImage = async (productName: any) => {
    try {
        // Try DuckDuckGo first
        const ddg = await axios.get(
            `https://api.duckduckgo.com/?q=${encodeURIComponent(productName)}&format=json`,
            { timeout: 3000 }
        );

        if (ddg.data?.Image) {
            return ddg.data.Image;
        }
    } catch (e) { }

    // Smart category-based fallback
    const name = productName.toLowerCase();

    if (name.includes('iphone') || name.includes('phone') || name.includes('galaxy') || name.includes('pixel')) {
        return 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=80';
    }
    if (name.includes('macbook') || name.includes('laptop') || name.includes('thinkpad')) {
        return 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80';
    }
    if (name.includes('headphone') || name.includes('airpods') || name.includes('earbuds') || name.includes('wh-1000')) {
        return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80';
    }
    if (name.includes('watch')) {
        return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80';
    }
    if (name.includes('playstation') || name.includes('xbox') || name.includes('ps5')) {
        return 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800&q=80';
    }
    if (name.includes('camera')) {
        return 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&q=80';
    }
    if (name.includes('ipad') || name.includes('tablet')) {
        return 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&q=80';
    }
    if (name.includes('tv') || name.includes('television')) {
        return 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&q=80';
    }

    return 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80';
};

// Generate store search URLs
const getStoreUrl = (store: any, product: any) => {
    const q = encodeURIComponent(product);
    const urls = {
        'Amazon': `https://www.amazon.com/s?k=${q}`,
        'Best Buy': `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`,
        'Walmart': `https://www.walmart.com/search?q=${q}`,
        'Target': `https://www.target.com/s?searchTerm=${q}`,
        'eBay': `https://www.ebay.com/sch/i.html?_nkw=${q}`,
        'B&H Photo': `https://www.bhphotovideo.com/c/search?q=${q}`,
        'Newegg': `https://www.newegg.com/p/pl?d=${q}`,
        'Flipkart': `https://www.flipkart.com/search?q=${q}`,
        'Croma': `https://www.croma.com/search/?q=${q}`,
    };
    return (urls as Record<string, string>)[store] || `https://www.google.com/search?q=${q}+buy`;
};

// ============================================
// MAIN SHOP ASSISTANT - ChatGPT Style
// ============================================

export const shopAssistant = async (req: any, res: any) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        // Build conversation context
        const historyContext = conversationHistory.slice(-6).map((h: any) =>
            `User: ${h.user}\nAssistant: ${h.assistant}`
        ).join('\n\n');

        const systemPrompt = `You are an expert AI shopping assistant, similar to ChatGPT's shopping research feature. 
Today's date is ${currentDate}. You provide REAL-TIME product research based on current market data.

Your capabilities:
1. Research products across multiple retailers
2. Compare prices and find the best deals
3. Analyze reviews and ratings from real users
4. Provide honest recommendations based on user needs
5. Give current market prices (as of ${currentDate})

IMPORTANT GUIDELINES:
- Always provide CURRENT prices based on today's market
- Be specific with product names and model numbers
- Include multiple buying options with real retailer names
- Mention any ongoing sales or deals if applicable
- Be conversational and helpful like a knowledgeable friend
- If comparing products, use tables or clear formatting
- Always include where to buy with approximate prices

${historyContext ? `Previous conversation:\n${historyContext}\n\n` : ''}

User's question: "${message}"

Respond in this JSON format:
{
    "response": "Your detailed, conversational response with markdown formatting. Be thorough and helpful.",
    "intent": "shopping_research|price_comparison|product_recommendation|deal_finder|general_question",
    "products": [
        {
            "name": "Exact Product Name with Model",
            "price": "$XXX - $XXX",
            "rating": 4.5,
            "reason": "Why this product is recommended",
            "whereToBuy": ["Amazon", "Best Buy"],
            "pros": ["Pro 1", "Pro 2"],
            "cons": ["Con 1"],
            "bestFor": "Ideal user type"
        }
    ],
    "priceComparison": [
        {
            "store": "Amazon",
            "price": "$XXX",
            "inStock": true,
            "shipping": "Free Prime",
            "notes": "Best price"
        }
    ],
    "followUpQuestions": ["Helpful follow-up question 1", "Question 2"],
    "searchedSources": ["Amazon", "Best Buy", "Reddit", "YouTube Reviews"]
}

If not a shopping query, return minimal products array. Always be helpful and informative.`;

        const response = await callAI(provider, systemPrompt, {}, []);

        let result;
        try {
            let jsonStr = response.trim();
            // Clean markdown code blocks
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/^```json\s*/, '').replace(/\s*```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```\s*/, '').replace(/\s*```$/, '');
            }
            result = JSON.parse(jsonStr);
        } catch (parseError) {
            // If JSON parsing fails, create a structured response
            result = {
                response: response,
                intent: 'general_question',
                products: [],
                priceComparison: [],
                followUpQuestions: ["What product are you looking for?", "Need help comparing options?"]
            };
        }

        // Enhance products with real images and store URLs
        if (result.products && result.products.length > 0) {
            result.products = await Promise.all(result.products.map(async (product: any) => ({
                ...product,
                image: await getProductImage(product.name),
                storeLinks: (product.whereToBuy || []).map((store: any) => ({
                    store,
                    url: getStoreUrl(store, product.name)
                }))
            })));
        }

        // Enhance price comparison with store URLs
        if (result.priceComparison && result.priceComparison.length > 0) {
            result.priceComparison = result.priceComparison.map((item: any) => ({
                ...item,
                url: getStoreUrl(item.store, message)
            }));
        }

        res.json({
            ...result,
            timestamp: new Date().toISOString(),
            searchedAt: currentDate
        });

    } catch (err) {
        console.error('Shop Assistant Error:', err);
        res.status(500).json({
            error: 'Assistant error',
            response: "I apologize, but I encountered an error while researching. Please try again.",
            products: [],
            followUpQuestions: ["What product are you looking for?"]
        });
    }
};

// ============================================
// PRODUCT ANALYSIS - Deep Research
// ============================================

export const analyzeProduct = async (req: any, res: any) => {
    try {
        const { query } = req.body;
        if (!query) {
            return res.status(400).json({ error: 'Query is required' });
        }

        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const productImage = await getProductImage(query);

        const prompt = `You are an expert product researcher. Provide COMPREHENSIVE real-time analysis for: "${query}"
Today's date is ${currentDate}. Use current market prices and availability.

Return ONLY valid JSON (no markdown blocks):
{
    "product": {
        "name": "Full Official Product Name",
        "brand": "Brand",
        "category": "Category",
        "model": "Model/Year",
        "image": "${productImage}",
        "releaseDate": "When released",
        "currentGeneration": true
    },
    "aiScore": {
        "overall": 87,
        "breakdown": {
            "Performance": 90,
            "Build Quality": 88,
            "Value for Money": 82,
            "Features": 86,
            "User Experience": 89
        },
        "verdict": "Excellent Choice|Good Option|Consider Alternatives",
        "confidence": 94
    },
    "pricing": {
        "currentBest": "$XXX",
        "msrp": "$XXX",
        "priceRange": { "low": "$XXX", "high": "$XXX" },
        "trend": "stable|dropping|rising",
        "dealRating": "Excellent|Good|Fair|Wait",
        "savingsPercent": 15,
        "lastChecked": "${currentDate}"
    },
    "summary": {
        "oneLiner": "Single powerful sentence",
        "detailed": "3-4 sentence detailed overview",
        "bestFor": ["Use case 1", "Use case 2", "Use case 3"],
        "avoidIf": ["Reason to skip"]
    },
    "reviews": {
        "overall": 4.5,
        "totalCount": 12500,
        "sources": [
            { "source": "Amazon", "rating": 4.6, "count": 8500, "summary": "Key takeaway" },
            { "source": "Best Buy", "rating": 4.4, "count": 2100, "summary": "Key point" },
            { "source": "Reddit", "sentiment": "positive", "summary": "Community opinion" },
            { "source": "YouTube", "sentiment": "positive", "summary": "Reviewer consensus" }
        ]
    },
    "pros": [
        { "point": "Major Pro", "detail": "Explanation", "frequency": 85 }
    ],
    "cons": [
        { "point": "Main Con", "detail": "Explanation", "frequency": 45 }
    ],
    "specs": {
        "Key Specs": { "spec1": "value", "spec2": "value" },
        "Performance": { "metric": "value" },
        "Physical": { "Weight": "Xg", "Dimensions": "X x Y x Z" }
    },
    "whereToBuy": [
        {
            "store": "Amazon",
            "price": "$XXX",
            "availability": "In Stock",
            "shipping": "Free Prime 1-2 days",
            "rating": 4.8,
            "pros": ["Fast shipping", "Easy returns"],
            "recommended": true
        },
        {
            "store": "Best Buy",
            "price": "$XXX",
            "availability": "In Stock",
            "shipping": "Free 2-3 days",
            "rating": 4.6,
            "pros": ["Price match", "Store pickup"]
        }
    ],
    "alternatives": [
        {
            "name": "Alternative Product",
            "price": "$XXX",
            "score": 85,
            "vsOriginal": "Why consider this instead",
            "bestFor": "Specific use case"
        }
    ],
    "buyingAdvice": {
        "verdict": "Buy Now|Wait for Sale|Consider Alternatives",
        "reason": "Detailed reasoning",
        "tips": ["Tip 1", "Tip 2"],
        "bestTimeToBuy": "Now|Black Friday|etc"
    }
}

Be accurate with current ${currentDate} pricing. Research thoroughly.`;

        const response = await callAI(provider, prompt, {}, []);

        let data;
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/^```json\s*/, '').replace(/\s*```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```\s*/, '').replace(/\s*```$/, '');
            }
            data = JSON.parse(jsonStr);
        } catch (parseError) {
            console.error('Parse error:', parseError);
            return res.status(500).json({ error: 'Failed to parse analysis' });
        }

        // Add real store URLs
        if (data.whereToBuy) {
            data.whereToBuy = data.whereToBuy.map((item: any) => ({
                ...item,
                url: getStoreUrl(item.store, query),
                logo: getStoreLogo(item.store)
            }));
        }

        // Add images to alternatives
        if (data.alternatives) {
            data.alternatives = await Promise.all(data.alternatives.map(async (alt: any) => ({
                ...alt,
                image: await getProductImage(alt.name)
            })));
        }

        res.json({
            ...data,
            meta: {
                query,
                analyzedAt: new Date().toISOString(),
                dataAsOf: currentDate
            }
        });

    } catch (err) {
        console.error('Analyze Error:', err);
        res.status(500).json({ error: 'Analysis failed' });
    }
};

// Get store logo/icon
const getStoreLogo = (store: any) => {
    const logos = {
        'Amazon': '🛒',
        'Best Buy': '🏪',
        'Walmart': '🏬',
        'Target': '🎯',
        'eBay': '🛍️',
        'B&H Photo': '📷',
        'Newegg': '💻',
        'Flipkart': '🛒',
        'Croma': '🏪'
    };
    return (logos as Record<string, string>)[store] || '🏪';
};

// ============================================
// QUICK PRODUCT SEARCH
// ============================================

export const quickSearch = async (req: any, res: any) => {
    try {
        const { query } = req.body;
        if (!query || query.length < 2) {
            return res.json({ suggestions: [] });
        }

        const provider = 'gemini-2.5-flash';

        const prompt = `Suggest 5 popular products matching: "${query}"
Return JSON array only:
[
    {
        "name": "Product Name",
        "category": "Category",
        "priceRange": "$XXX - $XXX",
        "popularity": "trending|popular|new"
    }
]`;

        const response = await callAI(provider, prompt, {}, []);

        let suggestions: any[] = [];
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
            }
            suggestions = JSON.parse(jsonStr);
        } catch (e) {
            suggestions = [];
        }

        // Add images
        suggestions = await Promise.all(suggestions.map(async (s: any) => ({
            ...s,
            image: await getProductImage(s.name)
        })));

        res.json({ suggestions });

    } catch (err) {
        res.json({ suggestions: [] });
    }
};

// ============================================
// PRICE COMPARISON
// ============================================

export const searchPrices = async (req: any, res: any) => {
    try {
        const { query } = req.body;
        if (!query) {
            return res.status(400).json({ error: 'Query required' });
        }

        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const prompt = `Find current prices for "${query}" across major retailers.
Today is ${currentDate}. Provide realistic current market prices.

Return JSON:
{
    "product": "${query}",
    "priceAsOf": "${currentDate}",
    "stores": [
        {
            "store": "Amazon",
            "price": "$XXX",
            "originalPrice": "$XXX or null",
            "discount": "XX% OFF or null",
            "inStock": true,
            "stockLevel": "In Stock|Low Stock|Out of Stock",
            "shipping": { "cost": "Free", "speed": "1-2 days", "prime": true },
            "rating": 4.8,
            "reviewCount": 1234,
            "pros": ["Free returns", "Fast shipping"]
        }
    ],
    "bestDeal": { "store": "Store Name", "price": "$XXX", "reason": "Why it's best" },
    "priceInsight": "Brief analysis of current pricing"
}

Include: Amazon, Best Buy, Walmart, Target, B&H Photo, Newegg. Add Indian stores (Flipkart, Croma) if applicable.`;

        const response = await callAI(provider, prompt, {}, []);

        let data;
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
            }
            data = JSON.parse(jsonStr);
        } catch (e) {
            return res.status(500).json({ error: 'Parse failed' });
        }

        // Add URLs and images
        const productImage = await getProductImage(query);
        data.productImage = productImage;

        if (data.stores) {
            data.stores = data.stores.map((store: any) => ({
                ...store,
                url: getStoreUrl(store.store, query),
                productImage
            }));
        }

        res.json(data);

    } catch (err) {
        console.error('Price search error:', err);
        res.status(500).json({ error: 'Price search failed' });
    }
};

// ============================================
// COMPARE PRODUCTS
// ============================================

export const compareProducts = async (req: any, res: any) => {
    try {
        const { products } = req.body;
        if (!products || products.length < 2) {
            return res.status(400).json({ error: 'At least 2 products required' });
        }

        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const prompt = `Compare these products as of ${currentDate}: ${products.join(' vs ')}

Return detailed JSON comparison:
{
    "products": [
        {
            "name": "Product 1",
            "price": "$XXX",
            "score": 87,
            "pros": ["Pro 1", "Pro 2"],
            "cons": ["Con 1"],
            "bestFor": "Ideal user"
        }
    ],
    "comparison": {
        "categories": ["Price", "Performance", "Features", "Value"],
        "winner": {
            "overall": "Product Name",
            "byCategory": {
                "Price": "Product Name",
                "Performance": "Product Name",
                "Features": "Product Name",
                "Value": "Product Name"
            }
        },
        "summary": "Detailed comparison summary",
        "recommendation": "Final recommendation based on use case"
    },
    "specsTable": [
        { "spec": "Price", "product1": "$XXX", "product2": "$XXX" },
        { "spec": "Key Feature", "product1": "Value", "product2": "Value" }
    ]
}`;

        const response = await callAI(provider, prompt, {}, []);

        let data;
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
            }
            data = JSON.parse(jsonStr);
        } catch (e) {
            return res.status(500).json({ error: 'Parse failed' });
        }

        // Add images
        if (data.products) {
            data.products = await Promise.all(data.products.map(async (p: any) => ({
                ...p,
                image: await getProductImage(p.name)
            })));
        }

        res.json({
            ...data,
            comparedAt: new Date().toISOString()
        });

    } catch (err) {
        console.error('Compare error:', err);
        res.status(500).json({ error: 'Comparison failed' });
    }
};

// ============================================
// ASK ABOUT PRODUCT
// ============================================

export const askAboutProduct = async (req: any, res: any) => {
    try {
        const { productName, question } = req.body;
        if (!productName || !question) {
            return res.status(400).json({ error: 'Product and question required' });
        }

        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const prompt = `Answer this question about "${productName}": "${question}"
Today is ${currentDate}. Use current information.

Return JSON:
{
    "answer": "Detailed, helpful answer",
    "confidence": 92,
    "sources": ["Source 1", "Source 2"],
    "relatedQuestions": ["Related question 1", "Question 2"],
    "productSuggestion": {
        "name": "Related product if applicable",
        "reason": "Why suggested",
        "price": "$XXX"
    } or null
}`;

        const response = await callAI(provider, prompt, {}, []);

        let data;
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
            }
            data = JSON.parse(jsonStr);
        } catch (e) {
            data = {
                answer: response,
                confidence: 80,
                sources: ['AI Analysis'],
                relatedQuestions: []
            };
        }

        // Add image to suggestion if exists
        if (data.productSuggestion?.name) {
            data.productSuggestion.image = await getProductImage(data.productSuggestion.name);
        }

        res.json(data);

    } catch (err) {
        console.error('Ask error:', err);
        res.status(500).json({ error: 'Failed to answer' });
    }
};

// ============================================
// TRENDING PRODUCTS
// ============================================

export const getTrendingProducts = async (req: any, res: any) => {
    try {
        const { category } = req.query;
        const provider = 'gemini-2.5-flash';
        const currentDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const prompt = `List 8 trending products ${category ? `in ${category}` : 'across all categories'} as of ${currentDate}.

Return JSON array:
[
    {
        "name": "Product Name",
        "category": "Category",
        "price": "$XXX",
        "trend": "Hot|Rising|Popular",
        "reason": "Why it's trending"
    }
]`;

        const response = await callAI(provider, prompt, {}, []);

        let products: any[] = [];
        try {
            let jsonStr = response.trim();
            if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
            }
            products = JSON.parse(jsonStr);
        } catch (e) {
            products = [];
        }

        // Add images
        products = await Promise.all(products.map(async (p: any) => ({
            ...p,
            image: await getProductImage(p.name)
        })));

        res.json({
            category: category || 'all',
            products,
            asOf: currentDate
        });

    } catch (err) {
        console.error('Trending error:', err);
        res.status(500).json({ error: 'Failed to fetch trending' });
    }
};
