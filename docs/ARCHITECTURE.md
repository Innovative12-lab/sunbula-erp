# سنبلة ERP — الوثيقة المعمارية التقنية (الإصدار 0.1 – للمراجعة)

> الحالة: مسودة بانتظار اعتماد المالك قبل بدء المرحلة الأولى.

---

## 1. القرار التقني

| الطبقة | الاختيار | السبب |
|---|---|---|
| الخادم | **PHP 8.3 + Laravel 11** | يطابق البنية المرجعية (public_html / private)، يعمل على الاستضافة المشتركة وVPS، ويدعم Argon2id وCSRF وPrepared Statements وQueues وPolicies بشكل افتراضي |
| قاعدة البيانات | **MySQL 8.0 / MariaDB 10.11** (InnoDB) | المعاملات (Transactions)، أقفال الصفوف `SELECT … FOR UPDATE`، المفاتيح الخارجية |
| الواجهة | Blade + **Livewire 3** + Alpine.js + Tailwind (RTL) | واجهة تفاعلية دون SPA منفصلة، كود أقل، منطق الأعمال يبقى على الخادم |
| الرسوم البيانية | Chart.js | خفيف ويدعم RTL |
| الخرائط | Leaflet + OpenStreetMap | مجاني، دون مفاتيح API في JS؛ روابط "الاتجاهات" تفتح Google/Apple Maps |
| PDF | mPDF | أفضل دعم للعربية والتشكيل والاتجاه RTL |
| Excel | Laravel-Excel (PhpSpreadsheet) | فلاتر، مجاميع، تنسيق الأعمدة |
| الصلاحيات | spatie/laravel-permission + Policies خاصة بنطاق الفرع | أدوار + صلاحيات دقيقة + عزل الفروع |
| السجل الرقابي | جدول `audit_logs` غير قابل للتعديل (Append-only) + Observers | |
| الباركود/QR | picqer/php-barcode-generator + bacon/qr-code | |
| الاختبارات | Pest / PHPUnit | |
| المهام الخلفية | Laravel Queue + Scheduler (cron) | التنبيهات، الحصص، النسخ الاحتياطي |

**الإنجليزية مستقبلاً:** كل النصوص عبر ملفات `lang/ar` منذ البداية، والتخطيط يستخدم خصائص منطقية (`ms-`/`me-`) ليعمل في الاتجاهين.

---

## 2. هيكل الملفات (مكيّف مع Laravel)

```text
project-root/
├── public_html/              ← الجذر الوحيد المكشوف للويب (DocumentRoot)
│   ├── index.php             ← يحمّل ../private/bootstrap
│   ├── .htaccess
│   └── assets/ (css, js, images, icons, fonts — مبنية)
├── private/                  ← خارج الويب بالكامل
│   ├── .env
│   ├── app/
│   │   ├── Domain/           ← منطق الأعمال مقسماً حسب المجال
│   │   │   ├── Inventory/   (Services: StockLedger, UnitConverter, StockCount)
│   │   │   ├── Production/  (RecipeService, BatchService)
│   │   │   ├── Mill/        (MillingService)
│   │   │   ├── Requests/    (RequestWorkflow – State machine)
│   │   │   ├── Distribution/(DeliveryService, ProofService)
│   │   │   ├── Farm/
│   │   │   ├── Quotas/      (QuotaEvaluator)
│   │   │   └── Reporting/
│   │   ├── Http/Controllers, Http/Middleware, Http/Requests (Validators)
│   │   ├── Livewire/         ← مكونات الواجهة
│   │   ├── Models/
│   │   ├── Policies/
│   │   └── Support/          ← Helpers, Money, Quantity
│   ├── config/
│   ├── database/migrations, seeders
│   ├── resources/views, lang/ar, lang/en
│   ├── routes/
│   ├── storage/logs, exports, cache, uploads (المرفقات خاصة وتُقدَّم عبر Controller بعد التحقق)
│   ├── tests/
│   └── vendor/
└── backups/                  ← نسخ احتياطية مشفرة
```

ملاحظة: المرفقات (صور التسليم، الفواتير) **لا** توضع في `public_html/uploads`، بل في `private/storage` وتُعرض عبر رابط محمي بالصلاحية.

---

## 3. المبادئ الجوهرية للتصميم

1. **دفتر حركات (Ledger) هو مصدر الحقيقة.** كل تغيير في المخزون = سطر في `inventory_transactions`. جدول `inventory_balances` مجرد ملخص (cache) يُحدَّث داخل نفس المعاملة، ويمكن إعادة بنائه في أي لحظة من الحركات، مع أمر فحص ليلي يتحقق من التطابق.
2. **وثيقة ← اعتماد ← حركة.** المستخدم ينشئ وثيقة (صرف، استلام، إنتاج، هدر، جرد…) بحالة `draft`، وعند الاعتماد فقط تُنشأ الحركات المخزنية داخل `DB::transaction` مع قفل الأرصدة.
3. **لا حذف للتاريخ.** العمليات المعتمدة تُعكس بحركة عكسية (`reversal_of_id`)، ولا تُحذف.
4. **الكمية تُخزَّن مرتين:** بالوحدة الأصلية (`qty`, `unit_id`) وبالوحدة الأساسية للصنف (`base_qty`) مع معامل التحويل المستخدم لحظة العملية (`conversion_factor`) — فلا يغيّر تعديلُ وزن الشوال لاحقاً السجلاتِ القديمة.
5. **لقطة (Snapshot) للبيانات المتغيرة:** التكلفة، إصدار الوصفة، والسعر تُحفظ في سطر العملية.
6. **عزل الفروع:** كل جدول تشغيلي يحمل `branch_id` أو `warehouse_id`؛ Global Scope يقيّد الاستعلامات بالفروع المسموحة للمستخدم، وPolicy تتحقق في كل عملية كتابة.
7. **أرقام مرجعية فريدة:** جدول `document_sequences` (بادئة + سنة + رقم) يُولَّد بقفل صف، مثل `REQ-2026-000123`.
8. **الكميات الدقيقة:** `DECIMAL(18,4)` للكميات و`DECIMAL(18,4)` للتكلفة؛ لا `FLOAT` أبداً.

---

## 4. تصميم قاعدة البيانات (الجداول الرئيسية والعلاقات)

### 4.1 الهوية والصلاحيات
- `users` (id, name, email, username, password[argon2id], phone, locale, timezone, status, last_login_at, failed_attempts, locked_until)
- `roles`, `permissions`, `role_permissions`, `user_roles` (spatie)
- `user_scopes` (user_id, scope_type[branch|warehouse|farm|mill|bakery|all], scope_id) ← ما الذي يحق للمستخدم رؤيته
- `audit_logs` (id, user_id, action, auditable_type, auditable_id, old_values JSON, new_values JSON, ip, user_agent, created_at) — دون `updated_at`، دون صلاحية تعديل/حذف

### 4.2 الهيكل التنظيمي
- `countries`, `currencies`, `exchange_rates`
- `branches` (code, name, type[shop|bakery|mill|production|farm_outlet|hq], country_id, city, address, manager_user_id, phone, email, status, currency_id, timezone)
- `branch_locations` (branch_id, lat DECIMAL(10,7), lng DECIMAL(10,7), map_label)
- `warehouses` (code, name, type[main|mill|bakery|branch|farm], branch_id NULL, farm_id NULL, allow_negative bool)

### 4.3 الأصناف والوحدات
- `product_categories` (parent_id, name)
- `units` (code, name, dimension[mass|volume|count], is_base, factor_to_dimension_base) ← غ/كغ/طن/لتر/مل/حبة
- `products` (sku, name, category_id, type[raw|semi|finished|packaging|agri_input], base_unit_id, min_stock, max_stock, default_supplier_id, standard_cost, shelf_life_days, track_batches bool, status)
- `product_units` (product_id, unit_id, factor_to_base) ← "شوال = 50 كغ لهذا الصنف"، "كرتونة = 24 حبة"
- `product_branch_availability` (product_id, branch_id)
- `barcodes` (barcodeable_type, barcodeable_id, code, format)

### 4.4 المخزون
- `inventory_transactions` (ref_no, warehouse_id, product_id, batch_id NULL, direction[in|out], type[receipt|issue|transfer_in|transfer_out|production_in|production_consume|waste|return|adjustment|reversal], qty, unit_id, conversion_factor, base_qty, unit_cost, source_type, source_id, reversal_of_id, posted_by, posted_at) — **فهارس:** (warehouse_id, product_id, posted_at), (source_type, source_id)
- `inventory_balances` (warehouse_id, product_id, batch_id, base_qty, avg_cost, updated_at) — UNIQUE(warehouse_id, product_id, batch_id)
- `stock_batches` (product_id, batch_no, production_date, expiry_date, source)
- `stock_counts`, `stock_count_items` (expected_qty, counted_qty, variance, reason)
- `stock_transfers`, `transfer_items` (requested / approved / shipped / received qty منفصلة)

### 4.5 المشتريات
- `suppliers`, `supplier_prices` (supplier_id, product_id, unit_id, price, currency_id, valid_from)
- `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`

### 4.6 الوصفات والإنتاج
- `recipes` (product_id, name, is_active)
- `recipe_versions` (recipe_id, version_no, output_qty, output_unit_id, prep_minutes, shelf_life_days, approved_by, effective_from, locked bool)
- `recipe_ingredients` (recipe_version_id, product_id, qty, unit_id, waste_pct)
- `production_batches` (ref_no, branch_id, warehouse_id, recipe_version_id, batch_no, planned_qty, produced_qty, molds_count, production_date, expiry_date, status, total_cost)
- `production_consumptions` (batch_id, product_id, theoretical_base_qty, actual_base_qty, variance) ← الفرق بين النظري والفعلي
- `production_outputs` (batch_id, product_id, qty, unit_id, is_byproduct) ← يستخدم أيضاً لنواتج الطحن (طحين، نخالة، فاقد)
- `sales` (branch_id, product_id, qty, unit_id, unit_price, date)
- `waste_records` (warehouse_id, product_id, batch_id, qty, unit_id, reason_code, notes)

### 4.7 المطحنة
- `mill_runs` (ref_no, mill_warehouse_id, input_product_id, input_base_qty, operating_cost, date) + `production_outputs` لنواتجها، والنظام يحسب نسبة الاستخلاص والفاقد.
- الوارد: `goods_receipts` مع حقول الشحنة (shipment_no, vehicle_no, bags_count, received_by).

### 4.8 الطلبات والتوزيع
- `stock_requests` (ref_no, branch_id, status, requested_by, source_warehouse_id, needed_by, on_hold bool)
- `stock_request_items` (product_id, unit_id, requested_qty, approved_qty, shipped_qty, received_qty)
- `approval_flows`, `approval_steps` (متعددة المستويات وقابلة للإعداد)
- `status_histories` (subject_type, subject_id, from, to, user_id, note, created_at) — سجل كامل لكل طلب
- `drivers` (user_id, license_no, phone, status), `vehicles` (plate_no, type, capacity), `vehicle_logs` (fuel, maintenance)
- `deliveries` (ref_no, request_id / transfer_id, driver_id, vehicle_id, source_warehouse_id, dest_branch_id, scheduled_at, status)
- `delivery_items` (product_id, unit_id, assigned_qty, picked_qty, delivered_qty, returned_qty)
- `delivery_confirmations` (delivery_id, stage[pickup|dropoff], at, lat, lng, person_name, signature_path, photo_path, user_id)
- `driver_locations` (driver_id, lat, lng, recorded_at) — فقط بموافقة السائق

### 4.9 المزرعة
- `farms` (name, country_id, city, lat, lng, area, area_unit, land_type, manager_user_id, status)
- `farm_plots` (farm_id, code, area)
- `crops` (plot_id, crop_product_id, season, planted_area, planting_date, expected_harvest_date, seed_qty, expected_yield, actual_yield, damaged_qty, stored_qty, status)
- `agricultural_activities` (crop_id, type, date, notes)
- `agricultural_resources` (activity_id/crop_id, resource_type[water|fertilizer|pesticide|seed|fuel|equipment_hours|labor|maintenance], product_id NULL, qty, unit_id, cost)

### 4.10 الحصص والتنبيهات والإعدادات
- `quotas` (branch_id, product_id, period[daily|weekly|monthly|seasonal|custom], qty, unit_id, starts_on, ends_on, warn_pct)
- `quota_usage` (quota_id, period_start, consumed_base_qty) — يُحدَّث من حركات الاستهلاك
- `quota_exceptions` (quota_id, extra_qty, reason, approved_by)
- `notifications` (Laravel), `attachments` (polymorphic), `system_settings` (key, value JSON)

---

## 5. تدفق البيانات (مختصر)

```text
مورد ──(أمر شراء/استلام)──► مستودع المطحنة ──(تشغيلة طحن)──► طحين + نخالة + فاقد
                                                        │
                    ┌────────────── تحويل/توزيع ◄────────┘
                    ▼
فرع ──(طلب مواد)──► الإدارة (موافقة كاملة/جزئية/رفض) ──► تجهيز من المستودع
   ▲                                                     │ (حركة transfer_out عند تأكيد السائق للاستلام)
   │                                                     ▼
   └──(حركة transfer_in عند تأكيد التسليم وتوقيع المستلم)── السائق
فرع ──(إنتاج دفعة حسب إصدار الوصفة)──► استهلاك نظري vs فعلي ──► منتج جاهز ──► مبيعات / هدر / مرتجع
مزرعة ──(حصاد)──► مستودع المزرعة ──(تحويل)──► المطحنة
كل استهلاك ──► QuotaEvaluator ──► تنبيهات (اقتراب/تجاوز/غير معتاد)
```

- البضاعة **في الطريق** تُسجَّل في مستودع افتراضي "قيد النقل" لكل رحلة، فلا تختفي بين الصرف والاستلام، والفروقات (نقص/تلف) تُسجَّل كوثيقة فرق تحتاج مراجعة.

---

## 6. مصفوفة الصلاحيات (ملخص)

| الدور | النطاق | أبرز الصلاحيات |
|---|---|---|
| المدير العام | الكل | كل شيء + الإعدادات + المستخدمين |
| مراقب النظام | الكل | مشاهدة + تقارير + السجل الرقابي، دون تعديل |
| المحاسب | الكل/محدد | التكاليف، الأسعار، التقارير المالية، التصدير |
| مدير الفرع | فرعه | المخزون، طلب مواد، تسجيل إنتاج/مبيعات/هدر، اعتماد عمليات فرعه، تقارير فرعه |
| موظف المخزون | مستودعاته | استلام، صرف (مسودة)، جرد |
| مسؤول المستودع | مستودعاته | اعتماد الاستلام/الصرف، تجهيز الطلبات |
| مسؤول الإنتاج / المخبز | قسمه | الدفعات، الاستهلاك، الهدر؛ تعديل الوصفة فقط إن مُنح |
| مسؤول المطحنة | المطحنة | الوارد، تشغيلات الطحن، الصادر |
| مسؤول المزرعة | مزارعه | المحاصيل، الموارد، الحصاد |
| مسؤول المشتريات | الكل | الموردون، أوامر الشراء، الأسعار |
| مسؤول التوزيع | الكل | إنشاء الرحلات، تعيين السائقين، المتابعة |
| السائق | مهامه فقط | عرض المهام، تأكيد الاستلام/التسليم، الإبلاغ عن فرق |

الصلاحيات الذرّية بصيغة `module.action` (مثل `inventory.view`, `inventory.post`, `requests.approve`, `reports.export`) وتُسند للأدوار من لوحة الإعدادات دون برمجة.

---

## 7. الأمان
Argon2id؛ CSRF (افتراضي)؛ Eloquent/Query Builder (Prepared Statements)؛ Form Requests لكل إدخال؛ تقييد محاولات الدخول (5 / 15 دقيقة) وقفل الحساب؛ جلسات `secure, httponly, samesite=lax` وتجديد المعرّف عند الدخول؛ HTTPS إجباري وHSTS؛ رفع الملفات: نوع MIME حقيقي + حجم أقصى + تخزين خاص؛ نسخ احتياطي يومي مشفر (spatie/laravel-backup) مع اختبار استعادة؛ رؤوس أمان (CSP, X-Frame-Options)؛ اختياري: مصادقة ثنائية للمدير العام.

---

## 8. خطة التنفيذ

| المرحلة | المخرجات | معيار القبول |
|---|---|---|
| 1. الأساس | Migrations الهوية والفروع والمستودعات، الدخول، الأدوار والصلاحيات، إدارة الفروع (مع الخريطة) والمستخدمين، السجل الرقابي، هيكل الواجهة RTL | اختبارات عزل الفروع ومنع الوصول لكل دور |
| 2. المخزون | الأصناف، الوحدات والتحويل، دفتر الحركات، الاستلام/الصرف/التحويل، الجرد والتسويات، سجل حركة الصنف | اختبارات دقة الأرصدة، التزامن، التحويل بين الوحدات، منع السالب |
| 3. المخبز والمطحنة والإنتاج | الوصفات وإصداراتها، الدفعات، النظري مقابل الفعلي، الهدر، تشغيلات الطحن ونواتجها | تطابق الاستهلاك مع الوصفة، حساب التكلفة |
| 4. الطلبات والتوزيع | سير عمل الطلب (10 حالات)، الموافقات متعددة المستويات، الرحلات، لوحة السائق، الاستلام والتسليم والتوقيع، الاستلام الجزئي، الحصص والتنبيهات | سيناريو كامل من الطلب حتى تحديث مخزون الفرع |
| 5. المزرعة | المزارع، القطع، المحاصيل، الموارد، الحصاد والتكلفة | تقرير تكلفة المحصول |
| 6. التقارير | لوحة المؤشرات، PDF، Excel، فلاتر الفترات والنطاق | الأرقام تطابق الحركات |
| 7. الاختبارات والحماية | اختبارات شاملة، اختبار نسخ احتياطي واستعادة، مراجعة أمنية | |

بعد كل مرحلة: تشغيل الاختبارات، تحديث هذه الوثيقة وملف `docs/CHANGELOG.md`.

---

## 9. متطلبات البيئة
- للتطوير المحلي: PHP 8.3، Composer، MySQL 8، Node 20 (لبناء الأصول فقط). **غير مثبتة حالياً على هذا الجهاز.**
- للإنتاج: استضافة تدعم PHP 8.3 وMySQL وcron، ويُفضَّل VPS (لتشغيل Queue Worker).

## 10. قرارات مطلوبة من المالك
1. اعتماد Laravel + MySQL (أو ذكر تقنية مفروضة).
2. نوع الاستضافة النهائية (مشتركة / VPS).
3. طريقة التقييم المحاسبي للمخزون: **متوسط التكلفة المرجّح** (مقترح) أم FIFO.
4. العملة الأساسية للتقارير المجمّعة (مقترح: الدينار الأردني مع تحويل بسعر يوم العملية).
