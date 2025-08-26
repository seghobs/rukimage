const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const compression = require('compression');
const dotenv = require('dotenv');

// Çevre değişkenlerini yükle
dotenv.config();

// Express uygulamasını oluştur
const app = express();
const PORT = process.env.PORT || 10000;

// Middleware'ler
app.use(helmet()); // Güvenlik başlıkları
app.use(cors()); // CORS desteği
app.use(compression()); // Gzip sıkıştırma
app.use(express.json()); // JSON parsing
app.use(express.urlencoded({ extended: true })); // URL encoded parsing
app.use(morgan('combined')); // İstek loglama

// Statik dosyalar için klasör
app.use('/images', express.static(path.join(__dirname, 'generated-images')));
app.use(express.static('public'));

// Görüntü proxy endpoint'i - CORS sorunlarını çözer
app.get('/api/proxy-image', async (req, res) => {
    try {
        const { url } = req.query;
        
        if (!url) {
            return res.status(400).json({ error: 'URL parametresi gerekli' });
        }
        
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        
        // Görüntü tipini belirle
        const contentType = response.headers['content-type'] || 'image/jpeg';
        
        res.set({
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': '*'
        });
        
        res.send(response.data);
        
    } catch (error) {
        console.error('Görüntü proxy hatası:', error.message);
        res.status(500).json({ error: 'Görüntü yüklenemedi' });
    }
});

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 100, // maksimum 100 istek
    message: 'Bu IP adresinden çok fazla istek geldi, lütfen daha sonra tekrar deneyin.'
});

const imageLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 dakika
    max: 10, // maksimum 10 görüntü
    message: 'Çok fazla görüntü oluşturma isteği. Lütfen bir dakika bekleyin.'
});

app.use('/api/', limiter);
app.use('/api/generate-image', imageLimiter);

// Rukimage AI Yapılandırması
const POLLINATIONS_BASE_URL = 'https://image.pollinations.ai/prompt';

// Desteklenen modeller
const SUPPORTED_MODELS = [
    'flux',
    'flux-realism',
    'flux-cablyai',
    'flux-anime',
    'flux-3d',
    'any-dark',
    'flux-pro',
    'turbo'
];

// Yardımcı fonksiyonlar
const sanitizePrompt = (prompt) => {
    return encodeURIComponent(prompt.trim());
};

const generateFileName = (prompt) => {
    const timestamp = Date.now();
    const hash = crypto.createHash('md5').update(prompt).digest('hex').substring(0, 8);
    return `image_${timestamp}_${hash}.jpg`;
};

// Klasör oluşturma
const ensureDirectoryExists = async (dirPath) => {
    try {
        await fs.access(dirPath);
    } catch {
        await fs.mkdir(dirPath, { recursive: true });
    }
};

// Ana sayfa - Web arayüzünü serve et
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API bilgileri için ayrı endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'Rukimage AI Image Generator API',
        version: '1.0.0',
        endpoints: {
            generateImage: 'POST /api/generate-image',
            generateImageWithParams: 'POST /api/generate-image-advanced',
            getModels: 'GET /api/models',
            health: 'GET /api/health',
            documentation: 'GET /api/docs'
        }
    });
});

// Sağlık kontrolü
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        memory: process.memoryUsage()
    });
});

// Desteklenen modelleri getir
app.get('/api/models', (req, res) => {
    res.json({
        models: SUPPORTED_MODELS,
        default: 'flux',
        description: {
            'flux': 'Genel amaçlı yüksek kaliteli model',
            'flux-realism': 'Gerçekçi görüntüler için',
            'flux-cablyai': 'Sanatsal stilde görüntüler',
            'flux-anime': 'Anime tarzı görüntüler',
            'flux-3d': '3D render tarzı görüntüler',
            'any-dark': 'Karanlık tema görüntüler',
            'flux-pro': 'Profesyonel kalite',
            'turbo': 'Hızlı üretim'
        }
    });
});

// Basit görüntü oluşturma
app.post('/api/generate-image', async (req, res) => {
    try {
        const { prompt, model = 'flux', save = false, highQuality = false } = req.body;

        if (!prompt) {
            return res.status(400).json({
                error: 'Prompt parametresi gereklidir',
                example: { prompt: 'A beautiful sunset over mountains' }
            });
        }

        // Model kontrolü
        if (!SUPPORTED_MODELS.includes(model)) {
            return res.status(400).json({
                error: `Geçersiz model. Desteklenen modeller: ${SUPPORTED_MODELS.join(', ')}`
            });
        }

        const sanitizedPrompt = sanitizePrompt(prompt);
        let imageUrl = `${POLLINATIONS_BASE_URL}/${sanitizedPrompt}`;
        
        // URL parametrelerini oluştur
        const params = new URLSearchParams();
        
        // Model parametresini ekle
        if (model !== 'flux') {
            params.append('model', model);
        }
        
        // Yüksek kalite parametresi
        if (highQuality) {
            params.append('enhance', 'true');
        }
        
        // Her seferinde farklı seed değeri ekle (rastgele görsel için)
        const randomSeed = Math.floor(Math.random() * 1000000);
        params.append('seed', randomSeed);
        
        // Parametreleri URL'e ekle
        if (params.toString()) {
            imageUrl += `?${params.toString()}`;
        }

        // Görüntüyü kontrol et ve base64'e çevir
        const response = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: 30000
        });

        // Görüntü verilerini base64'e çevir
        const base64Image = Buffer.from(response.data).toString('base64');
        
        // Görüntü tipini belirle
        const contentType = response.headers['content-type'] || 'image/jpeg';
        const imageDataUrl = `data:${contentType};base64,${base64Image}`;

        // Eğer kaydet seçeneği aktifse
        if (save) {
            const dirPath = path.join(__dirname, 'generated-images');
            await ensureDirectoryExists(dirPath);
            
            const fileName = generateFileName(prompt);
            const filePath = path.join(dirPath, fileName);
            
            await fs.writeFile(filePath, response.data);
            
            return res.json({
                success: true,
                prompt: prompt,
                model: model,
                imageUrl: imageUrl,
                image: base64Image,
                imageDataUrl: imageDataUrl,
                savedPath: `/images/${fileName}`,
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            prompt: prompt,
            model: model,
            imageUrl: imageUrl,
            image: base64Image,
            imageDataUrl: imageDataUrl,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Görüntü oluşturma hatası:', error.message);
        res.status(500).json({
            error: 'Görüntü oluşturulamadı',
            message: error.message
        });
    }
});

// Gelişmiş görüntü oluşturma (parametreli)
app.post('/api/generate-image-advanced', async (req, res) => {
    try {
        const {
            prompt,
            width = 1024,
            height = 1024,
            seed,
            model = 'flux',
            nologo = true,
            enhance = false,
            save = false
        } = req.body;

        if (!prompt) {
            return res.status(400).json({
                error: 'Prompt parametresi gereklidir',
                example: {
                    prompt: 'A futuristic city',
                    width: 1920,
                    height: 1080,
                    model: 'flux-realism'
                }
            });
        }

        // Model kontrolü
        if (!SUPPORTED_MODELS.includes(model)) {
            return res.status(400).json({
                error: `Geçersiz model. Desteklenen modeller: ${SUPPORTED_MODELS.join(', ')}`
            });
        }

        // Boyut sınırlamaları
        if (width > 3000 || height > 3000 || width < 256 || height < 256) {
            return res.status(400).json({
                error: 'Görüntü boyutları 256-3000 piksel arasında olmalıdır'
            });
        }

        const sanitizedPrompt = sanitizePrompt(prompt);
        
        // URL parametrelerini oluştur
        const params = new URLSearchParams();
        params.append('width', width);
        params.append('height', height);
        
        // Seed parametresi - eğer kullanıcı belirtmemişse rastgele oluştur
        if (seed) {
            params.append('seed', seed);
        } else {
            const randomSeed = Math.floor(Math.random() * 1000000);
            params.append('seed', randomSeed);
        }
        
        params.append('model', model);
        params.append('nologo', nologo);
        if (enhance) params.append('enhance', 'true');

        const imageUrl = `${POLLINATIONS_BASE_URL}/${sanitizedPrompt}?${params.toString()}`;

        // Görüntüyü indir
        const response = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: 60000 // 60 saniye timeout
        });

        // Kaydetme işlemi
        let savedPath = null;
        if (save) {
            const dirPath = path.join(__dirname, 'generated-images');
            await ensureDirectoryExists(dirPath);
            
            const fileName = generateFileName(prompt);
            const filePath = path.join(dirPath, fileName);
            
            await fs.writeFile(filePath, response.data);
            savedPath = `/images/${fileName}`;
        }

        res.json({
            success: true,
            prompt: prompt,
            imageUrl: imageUrl,
            parameters: {
                width,
                height,
                model,
                seed: seed || 'random',
                nologo,
                enhance
            },
            savedPath: savedPath,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Gelişmiş görüntü oluşturma hatası:', error.message);
        res.status(500).json({
            error: 'Görüntü oluşturulamadı',
            message: error.message
        });
    }
});

// Toplu görüntü oluşturma
app.post('/api/generate-batch', async (req, res) => {
    try {
        const { prompts, width = 1024, height = 1024, model = 'flux' } = req.body;

        if (!prompts || !Array.isArray(prompts) || prompts.length === 0) {
            return res.status(400).json({
                error: 'Prompts dizisi gereklidir',
                example: {
                    prompts: ['sunset', 'mountain', 'ocean'],
                    width: 1024,
                    height: 1024
                }
            });
        }

        if (prompts.length > 5) {
            return res.status(400).json({
                error: 'Bir seferde maksimum 5 görüntü oluşturulabilir'
            });
        }

        const results = [];
        
        for (const prompt of prompts) {
            const sanitizedPrompt = sanitizePrompt(prompt);
            const params = new URLSearchParams({
                width,
                height,
                model,
                nologo: true
            });
            
            const imageUrl = `${POLLINATIONS_BASE_URL}/${sanitizedPrompt}?${params.toString()}`;
            
            results.push({
                prompt: prompt,
                imageUrl: imageUrl,
                status: 'queued'
            });
        }

        res.json({
            success: true,
            count: results.length,
            images: results,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Toplu görüntü oluşturma hatası:', error.message);
        res.status(500).json({
            error: 'Toplu görüntü oluşturulamadı',
            message: error.message
        });
    }
});

// Görüntü varyasyonları oluştur
app.post('/api/generate-variations', async (req, res) => {
    try {
        const { prompt, count = 3, model = 'flux' } = req.body;

        if (!prompt) {
            return res.status(400).json({
                error: 'Prompt parametresi gereklidir'
            });
        }

        if (count > 5 || count < 1) {
            return res.status(400).json({
                error: 'Count değeri 1-5 arasında olmalıdır'
            });
        }

        const variations = [];
        const sanitizedPrompt = sanitizePrompt(prompt);

        for (let i = 0; i < count; i++) {
            // Her varyasyon için benzersiz seed oluştur
            const seed = Math.floor(Math.random() * 1000000) + i;
            const params = new URLSearchParams({
                seed,
                model,
                nologo: true
            });
            
            const imageUrl = `${POLLINATIONS_BASE_URL}/${sanitizedPrompt}?${params.toString()}`;
            
            variations.push({
                variation: i + 1,
                seed,
                imageUrl
            });
        }

        res.json({
            success: true,
            prompt,
            model,
            variations,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Varyasyon oluşturma hatası:', error.message);
        res.status(500).json({
            error: 'Varyasyonlar oluşturulamadı',
            message: error.message
        });
    }
});

// Prompt önerileri
app.get('/api/prompt-suggestions', (req, res) => {
    const suggestions = [
        {
            category: 'Manzara',
            prompts: [
                'Majestic mountain landscape at golden hour with dramatic clouds',
                'Serene lake reflection with autumn trees',
                'Northern lights over snowy mountains'
            ]
        },
        {
            category: 'Portre',
            prompts: [
                'Professional portrait with soft studio lighting',
                'Cyberpunk character with neon lights',
                'Medieval knight in shining armor'
            ]
        },
        {
            category: 'Sanat',
            prompts: [
                'Abstract colorful paint explosion',
                'Van Gogh style starry night city',
                'Minimalist geometric design'
            ]
        },
        {
            category: 'Fantezi',
            prompts: [
                'Dragon flying over magical castle',
                'Enchanted forest with glowing mushrooms',
                'Floating islands in the sky'
            ]
        }
    ];

    res.json({ suggestions });
});

// API dokümantasyonu
app.get('/api/docs', (req, res) => {
    const documentation = {
        title: 'Rukimage AI Image Generator API Documentation',
        version: '1.0.0',
        baseUrl: `http://localhost:${PORT}`,
        endpoints: [
            {
                method: 'POST',
                path: '/api/generate-image',
                description: 'Basit görüntü oluşturma',
                body: {
                    prompt: 'string (required)',
                    save: 'boolean (optional)'
                }
            },
            {
                method: 'POST',
                path: '/api/generate-image-advanced',
                description: 'Gelişmiş parametreli görüntü oluşturma',
                body: {
                    prompt: 'string (required)',
                    width: 'number (optional, 256-3000)',
                    height: 'number (optional, 256-3000)',
                    seed: 'number (optional)',
                    model: 'string (optional)',
                    nologo: 'boolean (optional)',
                    enhance: 'boolean (optional)',
                    save: 'boolean (optional)'
                }
            },
            {
                method: 'POST',
                path: '/api/generate-batch',
                description: 'Toplu görüntü oluşturma',
                body: {
                    prompts: 'array of strings (required, max 5)',
                    width: 'number (optional)',
                    height: 'number (optional)',
                    model: 'string (optional)'
                }
            },
            {
                method: 'POST',
                path: '/api/generate-variations',
                description: 'Bir prompttan farklı varyasyonlar oluştur',
                body: {
                    prompt: 'string (required)',
                    count: 'number (optional, 1-5)',
                    model: 'string (optional)'
                }
            },
            {
                method: 'GET',
                path: '/api/models',
                description: 'Desteklenen modelleri listele'
            },
            {
                method: 'GET',
                path: '/api/prompt-suggestions',
                description: 'Prompt önerileri getir'
            },
            {
                method: 'GET',
                path: '/api/health',
                description: 'Sunucu sağlık kontrolü'
            }
        ]
    };

    res.json(documentation);
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint bulunamadı',
        path: req.path,
        method: req.method
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error('Sunucu hatası:', err.stack);
    res.status(500).json({
        error: 'Sunucu hatası',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Bir hata oluştu'
    });
});

// Sunucuyu başlat
const startServer = async () => {
    try {
        // Gerekli klasörleri oluştur
        await ensureDirectoryExists(path.join(__dirname, 'generated-images'));
        await ensureDirectoryExists(path.join(__dirname, 'public'));

        app.listen(PORT, () => {
            console.log(`
╔══════════════════════════════════════════════╗
║   Rukimage AI Image Generator Server     ║
╠══════════════════════════════════════════════╣
║   🚀 Server başlatıldı                       ║
║   🌐 Port: ${PORT}                              ║
║   📍 URL: http://localhost:${PORT}              ║
║   📚 Docs: http://localhost:${PORT}/api/docs    ║
║   ❤️  Health: http://localhost:${PORT}/api/health║
╚══════════════════════════════════════════════╝
            `);
        });
    } catch (error) {
        console.error('Sunucu başlatma hatası:', error);
        process.exit(1);
    }
};

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM sinyali alındı, sunucu kapatılıyor...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\nSunucu kapatılıyor...');
    process.exit(0);
});

// Sunucuyu başlat
startServer();