# 🎨 Rukimage AI - AI Görüntü Oluşturucu

Rukimage AI, metin açıklamalarından muhteşem görüntüler oluşturan yapay zeka destekli bir web uygulamasıdır. Pollinations AI API'sini kullanarak yüksek kaliteli görsel sanat eserleri üretir.

## ✨ Özellikler

- 🎯 **Metin-Açıklama Tabanlı Görüntü Oluşturma**: Doğal dil açıklamalarından görsel sanat eserleri
- 🚀 **Çoklu AI Modeli Desteği**: Flux, Flux Realism, Flux Anime, Flux 3D ve daha fazlası
- 🎨 **Gelişmiş Seçenekler**: Yüksek kalite, watermark kaldırma, özel seed değerleri
- 💾 **Görüntü Galerisi**: Oluşturulan görüntüleri kaydetme ve yönetme
- 📱 **Responsive Tasarım**: Tüm cihazlarda mükemmel görünüm
- 🌙 **Modern UI/UX**: Lacivert ve koyu ton tema ile şık arayüz
- ⚡ **Hızlı Üretim**: Optimize edilmiş API entegrasyonu

## 🛠️ Teknolojiler

- **Backend**: Node.js, Express.js
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **AI API**: Pollinations AI
- **Deployment**: Render.com
- **Styling**: Custom CSS with gradients and animations

## 🚀 Kurulum

### Gereksinimler
- Node.js (v16 veya üzeri)
- npm veya yarn

### Yerel Kurulum

1. Repository'yi klonlayın:
```bash
git clone https://github.com/seghobs/rukimage.git
cd rukimage
```

2. Bağımlılıkları yükleyin:
```bash
npm install
```

3. Uygulamayı başlatın:
```bash
npm run dev
```

4. Tarayıcınızda `http://localhost:3000` adresini açın

### Production Kurulum

```bash
npm start
```

## 🌐 Render.com Deployment

Bu proje Render.com'da otomatik olarak deploy edilebilir:

1. [Render.com](https://render.com)'a giriş yapın
2. "New Web Service" seçin
3. GitHub repository'nizi bağlayın
4. Otomatik olarak `render.yaml` konfigürasyonu kullanılacak

## 📖 API Kullanımı

### Görüntü Oluşturma
```bash
POST /api/generate-image
{
  "prompt": "Gün batımında dağların üzerinde uçan bir kartal",
  "model": "flux-realism",
  "highQuality": true,
  "removeWatermark": true
}
```

### Desteklenen Modeller
- `flux` - Genel amaçlı
- `flux-realism` - Gerçekçi görüntüler
- `flux-anime` - Anime tarzı
- `flux-3d` - 3D render
- `flux-pro` - Profesyonel kalite
- `turbo` - Hızlı üretim

## 🎨 Özellikler Detayı

### Watermark Kaldırma
- Otomatik watermark ve logo temizleme
- Temiz, profesyonel görüntüler
- AI prompt optimizasyonu

### Gelişmiş Seçenekler
- Yüksek kalite modu
- Özel seed değerleri
- Görüntü kaydetme
- Toplu üretim

### Galeri Yönetimi
- Son 10 görüntüyü saklama
- LocalStorage entegrasyonu
- Görüntü önizleme ve indirme

## 🔧 Konfigürasyon

### Environment Variables
```env
NODE_ENV=production
PORT=10000
```

### Rate Limiting
- API: 100 istek/15 dakika
- Görüntü üretimi: 10 istek/dakika

## 📱 Responsive Tasarım

- Mobile-first yaklaşım
- Tüm ekran boyutlarında uyumlu
- Touch-friendly arayüz
- Modern CSS Grid ve Flexbox

## 🎯 Kullanım Örnekleri

### Basit Görüntü
```
Prompt: "Güneş batarken deniz kenarında yürüyen çift"
Model: flux
```

### Detaylı Görüntü
```
Prompt: "Cyberpunk şehirde neon ışıklar altında yağmur yağarken"
Model: flux-realism
High Quality: true
```

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/AmazingFeature`)
3. Commit yapın (`git commit -m 'Add some AmazingFeature'`)
4. Push yapın (`git push origin feature/AmazingFeature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için `LICENSE` dosyasına bakın.

## 🙏 Teşekkürler

- [Pollinations AI](https://pollinations.ai) - AI görüntü üretimi için
- [Font Awesome](https://fontawesome.com) - İkonlar için
- [Google Fonts](https://fonts.google.com) - Tipografi için

## 📞 İletişim

- **Website**: [rukimage.ai](https://rukimage.ai)
- **Email**: info@rukimage.ai
- **GitHub**: [@seghobs](https://github.com/seghobs)

---

⭐ Bu projeyi beğendiyseniz yıldız vermeyi unutmayın!
