// Vocabulary for the travelling personas. `dict` covers common interface labels with
// real translations; `pool` is filler used to reach a realistic length for everything else.
// The result is meant to be the right SIZE and SCRIPT, not a good translation.
const table = `
home|Startseite|الرئيسية|Ana səhifə|Inicio
about|Über uns|من نحن|Haqqımızda|Acerca de
about us|Über unser Unternehmen|من نحن|Haqqımızda|Sobre nosotros
contact|Kontaktaufnahme|اتصل بنا|Əlaqə|Contacto
pricing|Preisübersicht|الأسعار|Qiymətlər|Precios
features|Funktionsübersicht|المميزات|İmkanlar|Características
products|Produktübersicht|المنتجات|Məhsullar|Productos
services|Dienstleistungen|الخدمات|Xidmətlər|Servicios
docs|Dokumentation|الوثائق|Sənədlər|Documentación
blog|Neuigkeiten|المدونة|Bloq|Blog
login|Anmelden|تسجيل الدخول|Daxil ol|Iniciar sesión
log in|Anmelden|تسجيل الدخول|Daxil ol|Iniciar sesión
sign in|Jetzt anmelden|تسجيل الدخول|Daxil ol|Iniciar sesión
sign up|Kostenlos registrieren|إنشاء حساب|Qeydiyyatdan keç|Registrarse
log out|Abmelden|تسجيل الخروج|Çıxış|Cerrar sesión
logout|Abmelden|تسجيل الخروج|Çıxış|Cerrar sesión
get started|Jetzt kostenlos loslegen|ابدأ الآن|İndi başla|Comenzar ahora
learn more|Weitere Informationen|اعرف المزيد|Ətraflı öyrən|Más información
read more|Vollständig weiterlesen|اقرأ المزيد|Ardını oxu|Seguir leyendo
save|Änderungen speichern|حفظ|Yadda saxla|Guardar
save changes|Änderungen übernehmen|حفظ التغييرات|Dəyişiklikləri yadda saxla|Guardar cambios
cancel|Abbrechen|إلغاء|Ləğv et|Cancelar
delete|Unwiderruflich löschen|حذف|Sil|Eliminar
edit|Bearbeiten|تعديل|Düzəliş et|Editar
add|Hinzufügen|إضافة|Əlavə et|Añadir
search|Durchsuchen|بحث|Axtarış|Buscar
send|Absenden|إرسال|Göndər|Enviar
submit|Formular absenden|إرسال|Göndər|Enviar formulario
settings|Einstellungen|الإعدادات|Parametrlər|Configuración
profile|Benutzerprofil|الملف الشخصي|Profil|Perfil
dashboard|Übersichtsseite|لوحة التحكم|İdarə paneli|Panel de control
overview|Gesamtübersicht|نظرة عامة|Ümumi baxış|Resumen general
reports|Auswertungsberichte|التقارير|Hesabatlar|Informes
export|Daten exportieren|تصدير|İxrac et|Exportar
invite|Mitglieder einladen|دعوة|Dəvət et|Invitar
download|Herunterladen|تنزيل|Yüklə|Descargar
upload|Hochladen|رفع ملف|Fayl yüklə|Subir archivo
buy now|Zahlungspflichtig bestellen|اشتر الآن|İndi al|Comprar ahora
add to cart|In den Einkaufswagen legen|أضف إلى السلة|Səbətə əlavə et|Añadir al carrito
checkout|Zur Kasse gehen|إتمام الشراء|Sifarişi tamamla|Finalizar compra
cart|Einkaufswagen|السلة|Səbət|Carrito
active|Eingeschaltet|نشط|Aktivdir|Activo
pending|Ausstehend|قيد الانتظار|Gözləmədədir|Pendiente
paid|Vollständig bezahlt|مدفوع|Ödənilib|Pagado
overdue|Zahlungsfrist überschritten|متأخر|Vaxtı keçib|Vencido
owner|Eigentümerin|المالك|Sahibi|Propietario
admin|Administratorin|مدير|İnzibatçı|Administrador
member|Mitglied|عضو|Üzv|Miembro
team|Mannschaft|الفريق|Komanda|Equipo
all|Sämtliche|الكل|Hamısı|Todos
new|Neuigkeit|جديد|Yeni|Nuevo
view all|Alle Einträge anzeigen|عرض الكل|Hamısına bax|Ver todo
next|Weiterblättern|التالي|Növbəti|Siguiente
back|Zurückkehren|رجوع|Geri qayıt|Volver
email|E-Mail-Adresse|البريد الإلكتروني|E-poçt ünvanı|Correo electrónico
password|Benutzerkennwort|كلمة المرور|Şifrə|Contraseña
revenue|Gesamtumsatzerlöse|الإيرادات|Ümumi gəlir|Ingresos totales
customers|Kundenübersicht|العملاء|Müştərilər|Clientes
orders|Bestellungen|الطلبات|Sifarişlər|Pedidos`.trim().split('\n').map((l) => l.split('|'));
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
// What a browser's page translator does: longer words, and every text wrapped in <font> tags.
export const spanish = {
  lang: 'es', wrap: true,
  dict: col(4),
  names: ['María Fernanda Gutiérrez Domínguez', 'José Ángel Fernández-Villaverde', 'Guadalupe Hernández Santamaría'],
  pool: 'y de la que con para una los este más todos sobre equipo proyecto servicio información configuración actualización notificaciones administración disponible rápidamente aplicación seguridad colaboración funcionamiento'.split(' '),
  factor: [[10, 1.7], [20, 1.45], [1e9, 1.25]],
};
