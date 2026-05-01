# fiyatTahminiSwap

Ethereum Sepolia testnet üzerinde çalışan, yapay zeka destekli fiyat tahmin sisteminden gelen sinyallere göre otomatik token swap işlemi gerçekleştiren bir Web3 uygulaması.

---

## Genel Bakış

Bu proje iki bileşenden oluşan bir sistemin **yürütme katmanıdır**:

```
[fiyatTahmini] ──── HTTP POST ────> [fiyatTahminiSwap]
  (Tahmin Motoru)                     (İşlem Motoru)
  Claude AI + CoinGecko               Express API + Smart Contract
```

- **[fiyatTahmini](../../fiyatTahmini/)** — ETH/USD fiyat yönünü (UP/DOWN) tahmin eden Python tabanlı AI sistemi. Claude API, RSI, MACD ve Fear & Greed Index kullanır. Tahmin sonucunu `localhost:3002/api/swap` adresine POST eder.
- **fiyatTahminiSwap** *(bu repo)* — Gelen sinyali alıp Sepolia testnet üzerinde TokenA → TokenB swap işlemini otomatik olarak gerçekleştirir.

---

## Sistem Mimarisi

```
fiyatTahmini (Python)
│
│  1. CoinGecko'dan 365 günlük ETH/USD verisi çeker
│  2. RSI(14), MACD(12,26,9), Fear&Greed hesaplar
│  3. Claude AI'ye gönderir → UP / DOWN tahmini alır
│  4. Tahmin kaydını Sepolia'daki PriceLogger kontratına yazar
│  5. HTTP POST atar:
│
└──> POST http://localhost:3002/api/swap
     { "sinyal": "UP", "miktar": 1 }
          │
          ▼
fiyatTahminiSwap (Node.js)
│
│  sinyal === "AL"?
│  ├── Hayır → İşlem yapılmaz, mesaj döner
│  └── Evet  →
│       1. tokenA.approve(swapKontrat, miktar) çağırır
│       2. swapKontrat.swapAtoB(miktar) çağırır
│       3. TX hash döner
```

> `"UP"` sinyali geldiğinde swap yapılır (ETH fiyatı yükselecek → token al). `"DOWN"` sinyalinde işlem yapılmaz.

---

## Akıllı Kontratlar

### SimpleSwap.sol

Token takası yapan ana kontrattır.

| Fonksiyon | Açıklama |
|---|---|
| `swapAtoB(uint256 miktar)` | Kullanıcının TokenA'sını alır, TokenB gönderir. Oran: `1 TST = oran TST2` |
| `likiditeEkle(uint256 miktarB)` | Kontrattaki TokenB rezervini artırır |
| `cek(address token, uint256 miktar)` | Sadece owner kullanabilir; kontrat bakiyesinden token çeker |

### MyToken.sol / MyToken2.sol

Test amaçlı ERC20 tokenları:
- **TST** (TokenA) — 1.000.000 adet, deploy eden hesaba mint edilir
- **TST2** (TokenB) — 1.000.000 adet, deploy eden hesaba mint edilir

---

## Kurulum

### Gereksinimler

- Node.js >= 18
- npm
- Sepolia testnet üzerinde ETH (gas için)
- Deploy edilmiş kontrat adresleri

### Bağımlılıkları Yükle

```bash
cd fiyatTahminiSwap
npm install
```

### Ortam Değişkenleri

`.env.local` dosyası oluştur:

```env
RPC_URL=https://sepolia.infura.io/v3/YOUR_API_KEY
PRIVATE_KEY=0xSENIN_PRIVATE_KEYIN
SWAP_KONTRAT_ADRESI=0x...
TOKEN_A_ADRESI=0x...
TOKEN_B_ADRESI=0x...
```

### Sunucuyu Başlat

```bash
node server.js
```

Sunucu `http://localhost:3002` adresinde dinlemeye başlar.

---

## API

### POST /api/swap

Tahmin sinyaline göre swap işlemi tetikler.

**İstek:**
```json
{
  "sinyal": "UP",
  "miktar": 100
}
```

**Parametreler:**
| Alan | Tip | Açıklama |
|---|---|---|
| `sinyal` | string | `"UP"` ise swap yapılır, `"DOWN"` gelirse işlem yapılmaz |
| `miktar` | number | TokenA miktarı (18 decimal olarak parse edilir) |

**Başarılı Yanıt:**
```json
{
  "mesaj": "Swap başarılı",
  "tx": "0xabc123..."
}
```

**Sinyal Geçersizse:**
```json
{
  "mesaj": "Swap yapılmadı, sinyal: DOWN"
}
```

---

## Kullanılan Teknolojiler

| Teknoloji | Versiyon | Amaç |
|---|---|---|
| Node.js | >= 18 | Backend runtime |
| Express.js | 5.x | HTTP API sunucusu |
| ethers.js | 6.x | Blockchain etkileşimi |
| Solidity | 0.8.19 | Akıllı kontratlar |
| OpenZeppelin | - | ERC20 standart implementasyonu |
| Sepolia Testnet | - | Test ağı |

---

## fiyatTahmini ile Entegrasyon

`fiyatTahmini` projesindeki `daily_run.py` her gün otomatik olarak çalışır ve tahmin sonucunu bu servise iletir:

```python
# fiyatTahmini/scripts/daily_run.py
def trigger_swap(direction: str):
    resp = requests.post(
        'http://localhost:3002/api/swap',
        json={"sinyal": direction, "miktar": 1},
        timeout=30
    )
```

Her iki servisin de aynı anda çalışıyor olması gerekir:

```bash
# Terminal 1 — Swap sunucusunu başlat
cd Web3_Projelerim/fiyatTahminiSwap
node server.js

# Terminal 2 — Günlük tahmin ve swap tetikleme
cd fiyatTahmini
python3 scripts/daily_run.py
```

Veya cron ile otomatikleştir:

```bash
# Her gün 23:30 UTC'de çalışır
30 23 * * * cd /home/KULLANICI/fiyatTahmini && python3 scripts/daily_run.py >> logs/daily.log 2>&1
```

---

## Proje Yapısı

```
fiyatTahminiSwap/
├── server.js          # Express API sunucusu (port 3002)
├── SimpleSwap.sol     # Ana swap akıllı kontratı
├── MyToken.sol        # Test TokenA (TST)
├── MyToken2.sol       # Test TokenB (TST2)
├── package.json
├── .env.local         # Ortam değişkenleri (git'e ekleme!)
└── README.md
```

---

## Lisans

MIT
