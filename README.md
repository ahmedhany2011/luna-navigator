# LUNA NAVIGATOR

أداة عربية لاختيار موقع هبوط عند القطب الجنوبي للقمر، مبنية على بيانات LOLA الحقيقية وهندسة الشمس والأرض من JPL Horizons.

## إطار العمل (مهم)

المناطق الثلاث المستخدمة هنا — حرف الوصل، قمّة قرب شاكليتون، وكتلة مالابير — مأخوذة من **قائمة ناسا للمناطق المرشّحة لمهمة Artemis III الصادرة في أغسطس 2022**. تُستخدم كتمرين لاختيار موقع هبوط عند القطب الجنوبي، وليست خطة لهبوط Artemis.

تحديث ناسا في أكتوبر 2024 قلّص القائمة إلى تسع مناطق، ولم يبقَ من هذه الثلاث إلا كتلة مالابير. ومهمة Artemis III نفسها صارت في 2027 اختبارًا لمعدّات الهبوط في مدار أرضي منخفض، والهبوط المأهول مستهدف في 2028.

التواريخ الـ48 في صفحة «تاريخ المهمة» سيناريوهات توضيحية لظروف القطب الجنوبي (يوم 1 و16 من كل شهر، 2027–2028)، وليست نوافذ هبوط لمهمة Artemis III. والميل والإضاءة والاتصال إشارة فرز أولي بين مناطق، وليست إقرارًا بأن الهبوط آمن.

## التشغيل

لا خطوة بناء ولا اتصال بأي خدمة خارجية (three.js مضمّنة في `vendor/`). الصفحة تحتاج سيرفرًا لأنها تحمّل JSON وملفات ثنائية:

    python3 -m http.server 8000

ثم افتح `http://localhost:8000/`. على GitHub Pages ارفع محتوى هذا المجلد كما هو.

## الملفات

- `index.html` — المقارنة، أوزان قابلة للتعديل، خريطة فضاء الأوزان، الحساسية.
- `mission.html` — 48 سيناريو تاريخي، الشمس والأرض مقابل خط الأفق، فحص الجاهزية.
- `surface.html` — المجسّم الأرضي ثلاثي الأبعاد (شبكة 40 م من نموذج 5 م، تضخيم رأسي ×3).
- `method.html` — المنهجية، المصادر، التحقق، الحدود.
- `site-01/07/23.html` — صفحة لكل منطقة.
- `data.json` — كل الأرقام المحسوبة مسبقًا.
- شبكات الارتفاع والميل الثنائية: `Site01/07/23_elev.bin` و`_slope.bin`، مع `meta.json`.
- `three.module.min.js` و`OrbitControls.js` — three.js r160 (MIT)، مضمّنة محليًا (الترخيص في `THREEJS-LICENSE.txt`).
- `build_dem.py`, `generate_sites.py` — سكربتات إعادة التوليد.

## English

A south-pole landing-site selection exercise built on NASA's **August 2022** Artemis III candidate regions (Peak near Shackleton, Connecting Ridge, Malapert Massif). It is not planning for an Artemis landing: NASA's October 2024 update cut the list to nine regions and kept only Malapert Massif of these three, and Artemis III is now a 2027 low-Earth-orbit lander test with the crewed landing targeted for 2028. The 48 dates are illustrative polar scenarios, not Artemis III launch windows, and the terrain, illumination and comms bands are screening signals, not a statement that landing is safe.
