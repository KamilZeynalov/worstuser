// Vocabulary for the travelling personas. `dict` covers common interface labels with
// real translations; `pool` is filler used to reach a realistic length for everything else.
// The result is meant to be the right SIZE and SCRIPT, not a good translation.
const table = `
home|Startseite|الرئيسية|Ana səhifə
about|Über uns|من نحن|Haqqımızda
about us|Über unser Unternehmen|من نحن|Haqqımızda
contact|Kontaktaufnahme|اتصل بنا|Əlaqə
pricing|Preisübersicht|الأسعار|Qiymətlər
features|Funktionsübersicht|المميزات|İmkanlar
products|Produktübersicht|المنتجات|Məhsullar
services|Dienstleistungen|الخدمات|Xidmətlər
docs|Dokumentation|الوثائق|Sənədlər
blog|Neuigkeiten|المدونة|Bloq
login|Anmelden|تسجيل الدخول|Daxil ol
log in|Anmelden|تسجيل الدخول|Daxil ol
sign in|Jetzt anmelden|تسجيل الدخول|Daxil ol
sign up|Kostenlos registrieren|إنشاء حساب|Qeydiyyatdan keç
log out|Abmelden|تسجيل الخروج|Çıxış
logout|Abmelden|تسجيل الخروج|Çıxış
get started|Jetzt kostenlos loslegen|ابدأ الآن|İndi başla
learn more|Weitere Informationen|اعرف المزيد|Ətraflı öyrən
read more|Vollständig weiterlesen|اقرأ المزيد|Ardını oxu
save|Änderungen speichern|حفظ|Yadda saxla
save changes|Änderungen übernehmen|حفظ التغييرات|Dəyişiklikləri yadda saxla
cancel|Abbrechen|إلغاء|Ləğv et
delete|Unwiderruflich löschen|حذف|Sil
edit|Bearbeiten|تعديل|Düzəliş et
add|Hinzufügen|إضافة|Əlavə et
search|Durchsuchen|بحث|Axtarış
send|Absenden|إرسال|Göndər
submit|Formular absenden|إرسال|Göndər
settings|Einstellungen|الإعدادات|Parametrlər
profile|Benutzerprofil|الملف الشخصي|Profil
dashboard|Übersichtsseite|لوحة التحكم|İdarə paneli
overview|Gesamtübersicht|نظرة عامة|Ümumi baxış
reports|Auswertungsberichte|التقارير|Hesabatlar
export|Daten exportieren|تصدير|İxrac et
invite|Mitglieder einladen|دعوة|Dəvət et
download|Herunterladen|تنزيل|Yüklə
upload|Hochladen|رفع ملف|Fayl yüklə
buy now|Zahlungspflichtig bestellen|اشتر الآن|İndi al
add to cart|In den Einkaufswagen legen|أضف إلى السلة|Səbətə əlavə et
checkout|Zur Kasse gehen|إتمام الشراء|Sifarişi tamamla
cart|Einkaufswagen|السلة|Səbət
active|Eingeschaltet|نشط|Aktivdir
pending|Ausstehend|قيد الانتظار|Gözləmədədir
paid|Vollständig bezahlt|مدفوع|Ödənilib
overdue|Zahlungsfrist überschritten|متأخر|Vaxtı keçib
owner|Eigentümerin|المالك|Sahibi
admin|Administratorin|مدير|İnzibatçı
member|Mitglied|عضو|Üzv
team|Mannschaft|الفريق|Komanda
all|Sämtliche|الكل|Hamısı
new|Neuigkeit|جديد|Yeni
view all|Alle Einträge anzeigen|عرض الكل|Hamısına bax
next|Weiterblättern|التالي|Növbəti
back|Zurückkehren|رجوع|Geri qayıt
email|E-Mail-Adresse|البريد الإلكتروني|E-poçt ünvanı
password|Benutzerkennwort|كلمة المرور|Şifrə
revenue|Gesamtumsatzerlöse|الإيرادات|Ümumi gəlir
customers|Kundenübersicht|العملاء|Müştərilər
orders|Bestellungen|الطلبات|Sifarişlər`.trim().split('\n').map((l) => l.split('|'));
const col = (i) => Object.fromEntries(table.map((r) => [r[0], r[i]]));

export const german = {
  lang: 'de',
  dict: col(1),
  names: ['Klaus-Maximilian von Hohenstaufen-Württemberg', 'Friederike Schwarzenberger-Leutheusser', 'Karl-Theodor Freiherr zu Knyphausen-Lütetsburg'],
  pool: 'und die mit für auf das ein von wird sind über nicht jede neue zwischen gemeinsam verfügbar Übersicht Verwaltung Einstellungen Arbeitsablauf Zusammenarbeit Benachrichtigung Geschwindigkeit Benutzeroberfläche Datenschutzerklärung Veranstaltungskalender Zahlungsbestätigung Lieferantenverzeichnis Kundenzufriedenheit Aufgabenbereich Berechtigungen'.split(' '),
  // Expansion by source length: short labels grow the most.
  factor: [[10, 2.2], [20, 1.9], [30, 1.7], [50, 1.5], [70, 1.4], [1e9, 1.3]],
};
export const arabic = {
  lang: 'ar', dir: 'rtl',
  dict: col(2),
  names: ['فاطمة الزهراء عبد الرحمن', 'محمد عبد العزيز المنصوري', 'نور الهدى بنت إبراهيم'],
  pool: 'في من على إلى كل هذا مع عبر يمكن فريق العمل جديد سهل بيانات المشروع إدارة تقرير الخدمة المستخدم التطبيق الإعدادات المعلومات بسرعة الاستخدام المتابعة'.split(' '),
  factor: [[1e9, 1]],
};
export const azerbaijani = {
  lang: 'az',
  dict: col(3),
  names: ['Əliağa Şıxəliyev-Qədirbəyli', 'Gülçöhrə Ağabəyova', 'Məhəmmədəli Hüseynquluzadə'],
  pool: 'və ilə bu hər üçün daha yeni işçi asan sürətli məlumat komanda layihə göstərici tənzimləmə müştəri hesabat bildiriş istifadəçi əməkdaşlıq təhlükəsizlik dəyişiklik gözəl işıqlı cədvəl'.split(' '),
  factor: [[20, 1.3], [1e9, 1.15]],
};
