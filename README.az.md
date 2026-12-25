# worstuser: istifadə bələdçisi

[English](README.md)

**Your UI looks great. Now meet your worst user.**
(Mənası: "Dizaynın əladır. İndi ən pis istifadəçinlə tanış ol.")

Saytını on çətin istifadəçi kimi açır, nəyin sındığını tapır, harada sındığını ölçür və səhifəndə artıq sınanmış CSS həlli verir. Hesab, API açarı və ödəniş lazım deyil. Heç yerə məlumat göndərmir.

## Nə lazımdır

- [Node.js](https://nodejs.org) 20 və ya yeni
- Chrome və ya Edge

## 1. Demoda sına

```bash
npx github:KamilZeynalov/worstuser demo --open
```

npm-də yayımlandıqdan sonra qısası: `npx worstuser demo --open`

Eyni saytın düzəldilmiş versiyası üçün sonuna `--fixed` əlavə et.

## 2. Öz saytını yoxla

Layihəni adi qaydada işə sal (`npm run dev`), sonra **ikinci** terminalda:

```bash
npx github:KamilZeynalov/worstuser localhost:3000 --open
```

Port fərqlidirsə, onu yaz (Vite adətən `localhost:5173`). Canlı saytın ünvanı da olar. Yalnız öz saytlarını yoxla.

Bütün saytı yoxlamaq üçün (ən çox 20 səhifə):

```bash
npx github:KamilZeynalov/worstuser localhost:3000 --crawl 20 --open
```

Nəticədə bir xəritə çıxır: sətirlər səhifələr, sütunlar ziyarətçilərdir. Səhifənin adına klikləyəndə tam hesabatı açılır.

Menyunun və ya pəncərənin içini yoxlamaq üçün: `--click "#menyu"`. Tez nəticə üçün: `--fast`.

## 3. Nəticəni oxu

| Status | Mənası |
|---|---|
| **left** | Getdi: səhifə onun üçün sınıb |
| **annoyed** | Narazıdır: işləyir, amma pis görünür |
| **stayed** | Qaldı: problem yoxdur |
| **skipped** | Yoxlanmadı: bu səhifədə ona aid heç nə yoxdur |

`worstuser-report` qovluğunda:

- `index.html`: hesabat. Şəklin üstündə sürüşdür, öz versiyanla müqayisə et.
- `patch.css`: sınanmış düzəlişlər. Alət hər birini səhifədə özü yoxlayıb: problem gedir, normal görünüş dəyişmir.
- `fixes.md`: AI üçün düzəliş siyahısı.
- `worstuser.gif`: paylaşmaq üçün.

**Sınma nöqtəsi** səhifənin nə qədər dözdüyünü göstərir: "Holds until text is at 150%" (Mənası: "yazı 150% olana qədər dözür"), "Holds down to 365 px" (Mənası: "365 px ekrana qədər dözür").

## 4. AI-yə düzəltdir

Hesabatdakı **Copy the fix list for your AI** düyməsini bas və Claude-a yapışdır. Və ya Claude Code-da bir dəfə quraşdır:

```
/plugin marketplace add KamilZeynalov/worstuser
/plugin install worstuser@worstuser
```

Sonra yaz: *"bu səhifəni worstuser ilə yoxla və sınanları düzəlt"*.

## 5. Yenidən yoxla

Yalnız gedənləri çağır, sonda hamını bir də:

```bash
npx github:KamilZeynalov/worstuser localhost:3000 --only klaus,rose
```

## Kim nəyi yoxlayır

| id | Kim | Nə |
|---|---|---|
| `klaus` | Klaus-Maximilian | uzun ad, alman sözləri |
| `fatima` | Fatimə | sağdan sola yazı |
| `aliaga` | Əliağa | ə, ğ, ı hərfləri |
| `rose` | Nana Rose | 200% böyük yazı |
| `pete` | Pocket Pete | 320 px telefon |
| `nora` | Nora | boş siyahılar |
| `dan` | Dial-up Dan | şəkillər yüklənmir |
| `max` | Moneybags Max | yeddirəqəmli rəqəmlər |
| `sam` | Subway Sam | internet kəsilir |
| `kim` | Keyboard Kim | siçansız, yalnız klaviatura |

## Tez-tez lazım olanlar

- **Girişli səhifə:** `--storage-state auth.json` (Playwright-da saxlanmış giriş). Bu faylı GitHub-a yükləmə, içində sənin girişin var.
- **Səhifə gec açılır:** `--wait-for ".product"` (bu element görünənə qədər gözləyir).
- **Bu qəsdən belədir:** `--ignore .hero`
- **"No browser found":** Chrome quraşdır və ya `npx playwright-core install chromium` işlət.
- **"could not finish":** sayt işləmir və ya port səhvdir.

"Hamı qaldı" yalnız bu on yoxlamanın keçdiyini göstərir, saytın tam qüsursuz olduğunu yox.
